import { getDatabase } from "../config/db.js";

const VALID_SCOPES = new Set(["admin", "superadmin"]);
const VALID_SEPARATORS = new Set(["-", "_", "/"]);

const DEFAULT_CODES = {
  superadmin: {
    branch: { prefix: "BR", digits: 3 },
    customer: { prefix: "CUS", digits: 4 },
    material: { prefix: "MAT", digits: 3 },
    sale: { prefix: "SAL", digits: 4 },
  },
  admin: {
    vehicle: { prefix: "VH", digits: 3 },
    booking: { prefix: "BK", digits: 4 },
    customer: { prefix: "CUS", digits: 4 },
    category: { prefix: "CAT", digits: 3 },
    driver: { prefix: "DRV", digits: 3 },
    expense: { prefix: "EXP", digits: 4 },
    banner: { prefix: "BNR", digits: 3 },
    video: { prefix: "VID", digits: 3 },
    review: { prefix: "REV", digits: 4 },
  },
};

function codeSettingsError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizeScope(rawScope) {
  const scope = String(rawScope || "admin").trim().toLowerCase();
  if (!VALID_SCOPES.has(scope)) {
    throw codeSettingsError(400, "Invalid code settings scope.");
  }
  return scope;
}

function readUserId(user) {
  const userId = typeof user?.user_id === "string" ? user.user_id.trim() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    throw codeSettingsError(401, "Authenticated user UUID is invalid.");
  }
  return userId;
}

function deriveShopPrefix(user) {
  const source = String(user?.name || user?.username || "").trim();
  const userLetter = source.match(/[A-Za-z]/)?.[0]?.toUpperCase() || "M";
  return `${userLetter}M`;
}

function sanitizePrefix(value, fallback = "XX") {
  const cleaned = String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 12);
  return cleaned || fallback;
}

function sanitizeDigits(value, fallback = 3) {
  const digits = Number(value);
  if (!Number.isInteger(digits) || digits < 1 || digits > 8) {
    return fallback;
  }
  return digits;
}

function mergeCodes(scope, rawCodes) {
  const defaults = DEFAULT_CODES[scope];
  let parsed = rawCodes;
  if (typeof rawCodes === "string") {
    try {
      parsed = JSON.parse(rawCodes);
    } catch {
      parsed = {};
    }
  }
  const source = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  return Object.fromEntries(
    Object.entries(defaults).map(([key, defaultConfig]) => {
      const entry = source[key];
      return [
        key,
        {
          prefix: entry ? sanitizePrefix(entry.prefix, defaultConfig.prefix) : defaultConfig.prefix,
          digits: entry ? sanitizeDigits(entry.digits, defaultConfig.digits) : defaultConfig.digits,
        },
      ];
    }),
  );
}

function toResponse(row, scope, fallbackPrefix) {
  return {
    scope,
    shopPrefix: row?.shop_prefix || fallbackPrefix,
    separator: VALID_SEPARATORS.has(row?.code_separator) ? row.code_separator : "-",
    codes: mergeCodes(scope, row?.codes_json),
    updatedAt: row?.updated_at || null,
    createdAt: row?.created_at || null,
    createdBy: row?.created_by || null,
    updatedBy: row?.updated_by || null,
    createdByName: row?.created_by_name || null,
    updatedByName: row?.updated_by_name || null,
  };
}

async function fetchUserIdentity(userId) {
  const [rows] = await getDatabase().execute(
    "SELECT id, user_id, username, name FROM users WHERE user_id = ? LIMIT 1",
    [userId],
  );
  return rows[0] || null;
}

export async function initializeCodeSettingsSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS code_settings (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      scope VARCHAR(32) NOT NULL,
      owner_user_id BIGINT UNSIGNED NULL,
      shop_prefix VARCHAR(10) NOT NULL DEFAULT 'MM',
      code_separator VARCHAR(4) NOT NULL DEFAULT '-',
      codes_json TEXT NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_code_settings_scope (scope)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  for (const [columnName, definition] of [
    ["created_by", "BIGINT UNSIGNED NULL"],
    ["updated_by", "BIGINT UNSIGNED NULL"],
  ]) {
    const [rows] = await database.execute(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'code_settings' AND column_name = ?`,
      [columnName],
    );
    if (!rows.length) await database.query(`ALTER TABLE code_settings ADD COLUMN ${columnName} ${definition}`);
  }
}

export async function getCodeSettings(rawScope, user) {
  const scope = normalizeScope(rawScope);
  if (scope === "superadmin" && user.role !== "superadmin") {
    throw codeSettingsError(403, "Only Super Admins can view Super Admin code settings.");
  }

  const database = getDatabase();
  const [rows] = await database.execute(
    `SELECT cs.scope, cs.shop_prefix, cs.code_separator, cs.codes_json,
       cs.created_at, cs.updated_at, cs.created_by, cs.updated_by,
       cu.username AS created_by_name, uu.username AS updated_by_name
     FROM code_settings cs
     LEFT JOIN users cu ON cu.id = cs.created_by
     LEFT JOIN users uu ON uu.id = cs.updated_by
     WHERE cs.scope = ? LIMIT 1`,
    [scope],
  );
  const userId = readUserId(user);
  const identity = await fetchUserIdentity(userId);
  const defaultPrefix = deriveShopPrefix(identity);

  if (!rows.length) {
    const defaults = DEFAULT_CODES[scope];
    await database.execute(
      `INSERT IGNORE INTO code_settings
       (scope, owner_user_id, shop_prefix, code_separator, codes_json, created_by, updated_by)
       VALUES (?, ?, ?, '-', ?, ?, ?)`,
      [scope, identity?.id || null, defaultPrefix, JSON.stringify(defaults), identity?.id || null, identity?.id || null],
    );
    const [createdRows] = await database.execute(
      `SELECT cs.scope, cs.shop_prefix, cs.code_separator, cs.codes_json,
       cs.created_at, cs.updated_at, cs.created_by, cs.updated_by,
       cu.username AS created_by_name, uu.username AS updated_by_name
       FROM code_settings cs
       LEFT JOIN users cu ON cu.id = cs.created_by
       LEFT JOIN users uu ON uu.id = cs.updated_by
       WHERE cs.scope = ? LIMIT 1`,
      [scope],
    );
    return toResponse(createdRows[0], scope, defaultPrefix);
  }

  return toResponse(rows[0], scope, defaultPrefix);
}

export async function updateCodeSettings(rawScope, body, user) {
  const scope = normalizeScope(rawScope);
  if (scope === "superadmin" && user.role !== "superadmin") {
    throw codeSettingsError(403, "Only Super Admins can update Super Admin code settings.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw codeSettingsError(400, "A valid code settings payload is required.");
  }

  const separator = String(body.separator || "-").trim();
  if (!VALID_SEPARATORS.has(separator)) {
    throw codeSettingsError(400, "Separator must be '-', '_', or '/'.");
  }

  if (!body.codes || typeof body.codes !== "object" || Array.isArray(body.codes)) {
    throw codeSettingsError(400, "Record type code settings are required.");
  }

  const defaults = DEFAULT_CODES[scope];
  const nextCodes = {};
  for (const [key, defaultConfig] of Object.entries(defaults)) {
    const entry = body.codes[key];
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      nextCodes[key] = { ...defaultConfig };
      continue;
    }

    const prefix = String(entry.prefix ?? "").trim().toUpperCase();
    if (!/^[A-Z0-9]{1,12}$/.test(prefix)) {
      throw codeSettingsError(400, `Type code for "${key}" must be 1 to 12 letters or digits.`);
    }

    const digits = Number(entry.digits);
    if (!Number.isInteger(digits) || digits < 1 || digits > 8) {
      throw codeSettingsError(400, `Number length for "${key}" must be between 1 and 8.`);
    }

    nextCodes[key] = { prefix, digits };
  }

  const userId = readUserId(user);
  const identity = await fetchUserIdentity(userId);
  const fallbackPrefix = deriveShopPrefix(identity);
  const rawPrefix = body.shopPrefix !== undefined ? String(body.shopPrefix).trim().toUpperCase() : fallbackPrefix;
  const shopPrefix = rawPrefix ? rawPrefix.replace(/[^A-Z0-9]/g, "").slice(0, 10) : fallbackPrefix;
  if (!shopPrefix || shopPrefix.length < 1 || shopPrefix.length > 10) {
    throw codeSettingsError(400, "Brand prefix must be 1 to 10 letters or digits.");
  }

  const database = getDatabase();
  await database.execute(
    `INSERT INTO code_settings
     (scope, owner_user_id, shop_prefix, code_separator, codes_json, created_by, updated_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       owner_user_id = VALUES(owner_user_id),
       shop_prefix = VALUES(shop_prefix),
       code_separator = VALUES(code_separator),
       codes_json = VALUES(codes_json),
       updated_by = VALUES(updated_by)`,
    [scope, identity?.id || null, shopPrefix, separator, JSON.stringify(nextCodes), identity?.id || null, identity?.id || null],
  );

  const [rows] = await database.execute(
    `SELECT cs.scope, cs.shop_prefix, cs.code_separator, cs.codes_json,
       cs.created_at, cs.updated_at, cs.created_by, cs.updated_by,
       cu.username AS created_by_name, uu.username AS updated_by_name
     FROM code_settings cs
     LEFT JOIN users cu ON cu.id = cs.created_by
     LEFT JOIN users uu ON uu.id = cs.updated_by
     WHERE cs.scope = ? LIMIT 1`,
    [scope],
  );
  return toResponse(rows[0], scope, fallbackPrefix);
}
