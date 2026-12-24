import { getDatabase } from "../config/db.js";

function settingsError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function parseJson(value, fallback = {}) {
  if (typeof value !== "string") return value && typeof value === "object" ? value : fallback;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

async function ensureColumn(database, tableName, columnName, definition) {
  const [rows] = await database.execute(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [tableName, columnName],
  );
  if (!rows.length) {
    await database.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
  }
}

async function withAudit(database, tableName) {
  await ensureColumn(database, tableName, "created_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, tableName, "updated_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, tableName, "created_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP");
  await ensureColumn(database, tableName, "updated_at", "TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP");
}

export async function initializeSettingsSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS receipt_settings (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      scope VARCHAR(32) NOT NULL DEFAULT 'admin',
      payload_json JSON NOT NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_receipt_settings_scope (scope)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await database.query(`
    CREATE TABLE IF NOT EXISTS gst_settings (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      scope VARCHAR(32) NOT NULL DEFAULT 'admin',
      payload_json JSON NOT NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_gst_settings_scope (scope)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await database.query(`
    CREATE TABLE IF NOT EXISTS coupons (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      code VARCHAR(100) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Active',
      payload_json JSON NOT NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_coupons_code (code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await database.query(`
    CREATE TABLE IF NOT EXISTS tag_offers (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      title VARCHAR(180) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      payload_json JSON NOT NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  for (const tableName of ["receipt_settings", "gst_settings", "coupons", "tag_offers"]) {
    await withAudit(database, tableName);
  }
}

async function fetchWithAudit(database, tableName, scopeOrId = null) {
  let sql = `SELECT t.*, cu.username AS created_by_name, uu.username AS updated_by_name
    FROM ${tableName} t
    LEFT JOIN users cu ON cu.id = t.created_by
    LEFT JOIN users uu ON uu.id = t.updated_by`;
  const values = [];
  if (scopeOrId !== null) {
    sql += tableName === "coupons" || tableName === "tag_offers" ? " WHERE t.id = ?" : " WHERE t.scope = ?";
    values.push(scopeOrId);
  }
  sql += " LIMIT 1";
  const [rows] = await database.execute(sql, values);
  return rows[0] || null;
}

export async function getReceiptSettingsService() {
  const database = getDatabase();
  const row = await fetchWithAudit(database, "receipt_settings", "admin");
  return row ? { ...parseJson(row.payload_json), created_at: row.created_at, updated_at: row.updated_at, created_by: row.created_by, updated_by: row.updated_by, created_by_name: row.created_by_name, updated_by_name: row.updated_by_name } : {};
}

export async function updateReceiptSettingsService(body, userId) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw settingsError(400, "Invalid receipt settings payload.");
  const database = getDatabase();
  await database.execute(
    `INSERT INTO receipt_settings (scope, payload_json, created_by, updated_by)
     VALUES ('admin', ?, ?, ?)
     ON DUPLICATE KEY UPDATE payload_json = VALUES(payload_json), updated_by = VALUES(updated_by)`,
    [JSON.stringify(body), userId, userId],
  );
  return getReceiptSettingsService();
}

export async function getGstSettingsService() {
  const database = getDatabase();
  const row = await fetchWithAudit(database, "gst_settings", "admin");
  return row ? { ...parseJson(row.payload_json), created_at: row.created_at, updated_at: row.updated_at, created_by: row.created_by, updated_by: row.updated_by, created_by_name: row.created_by_name, updated_by_name: row.updated_by_name } : {
    gstEnabled: false, gstPercentage: 0, taxMode: "Exclusive", splitCgstSgst: true, gstin: "", sacCode: "",
  };
}

export async function updateGstSettingsService(body, userId) {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw settingsError(400, "Invalid GST settings payload.");
  const database = getDatabase();
  await database.execute(
    `INSERT INTO gst_settings (scope, payload_json, created_by, updated_by)
     VALUES ('admin', ?, ?, ?)
     ON DUPLICATE KEY UPDATE payload_json = VALUES(payload_json), updated_by = VALUES(updated_by)`,
    [JSON.stringify(body), userId, userId],
  );
  return getGstSettingsService();
}

function auditRow(row) {
  return {
    ...parseJson(row.payload_json),
    id: Number(row.id),
    created_at: row.created_at,
    updated_at: row.updated_at,
    created_by: row.created_by,
    updated_by: row.updated_by,
    created_by_name: row.created_by_name,
    updated_by_name: row.updated_by_name,
  };
}

export async function listCouponsService() {
  const [rows] = await getDatabase().execute(`
    SELECT c.*, cu.username AS created_by_name, uu.username AS updated_by_name
    FROM coupons c
    LEFT JOIN users cu ON cu.id = c.created_by
    LEFT JOIN users uu ON uu.id = c.updated_by
    ORDER BY c.created_at DESC, c.id DESC
  `);
  return rows.map(auditRow);
}

export async function createCouponService(body, userId) {
  if (!body?.code || !body?.title) throw settingsError(400, "Coupon code and title are required.");
  const code = String(body.code).trim().toUpperCase();
  const status = String(body.status || "Active");
  try {
    const [result] = await getDatabase().execute(
      `INSERT INTO coupons (code, status, payload_json, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?)`,
      [code, status, JSON.stringify({ ...body, code }), userId, userId],
    );
    const row = await fetchWithAudit(getDatabase(), "coupons", result.insertId);
    return auditRow(row);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw settingsError(409, "Coupon code already exists.");
    throw error;
  }
}

export async function updateCouponService(id, body, userId) {
  if (!body?.code || !body?.title) throw settingsError(400, "Coupon code and title are required.");
  const code = String(body.code).trim().toUpperCase();
  const status = String(body.status || "Active");
  const [result] = await getDatabase().execute(
    `UPDATE coupons SET code = ?, status = ?, payload_json = ?, updated_by = ? WHERE id = ?`,
    [code, status, JSON.stringify({ ...body, code }), userId, id],
  );
  if (!result.affectedRows) throw settingsError(404, "Coupon not found.");
  const row = await fetchWithAudit(getDatabase(), "coupons", id);
  return auditRow(row);
}

export async function deleteCouponService(id) {
  const [result] = await getDatabase().execute("DELETE FROM coupons WHERE id = ?", [id]);
  if (!result.affectedRows) throw settingsError(404, "Coupon not found.");
}

export async function listOffersService() {
  const [rows] = await getDatabase().execute(`
    SELECT o.*, cu.username AS created_by_name, uu.username AS updated_by_name
    FROM tag_offers o
    LEFT JOIN users cu ON cu.id = o.created_by
    LEFT JOIN users uu ON uu.id = o.updated_by
    ORDER BY o.created_at DESC, o.id DESC
  `);
  return rows.map(auditRow);
}

export async function createOfferService(body, userId) {
  if (!body?.title) throw settingsError(400, "Offer title is required.");
  const status = String(body.status || "active");
  const [result] = await getDatabase().execute(
    `INSERT INTO tag_offers (title, status, payload_json, created_by, updated_by)
     VALUES (?, ?, ?, ?, ?)`,
    [String(body.title).trim(), status, JSON.stringify(body), userId, userId],
  );
  const row = await fetchWithAudit(getDatabase(), "tag_offers", result.insertId);
  return auditRow(row);
}

export async function updateOfferService(id, body, userId) {
  if (!body?.title) throw settingsError(400, "Offer title is required.");
  const status = String(body.status || "active");
  const [result] = await getDatabase().execute(
    `UPDATE tag_offers SET title = ?, status = ?, payload_json = ?, updated_by = ? WHERE id = ?`,
    [String(body.title).trim(), status, JSON.stringify(body), userId, id],
  );
  if (!result.affectedRows) throw settingsError(404, "Offer not found.");
  const row = await fetchWithAudit(getDatabase(), "tag_offers", id);
  return auditRow(row);
}

export async function updateOfferHeaderService(id, showInHeader, userId) {
  const [currentRows] = await getDatabase().execute(
    "SELECT payload_json FROM tag_offers WHERE id = ?",
    [id],
  );
  if (!currentRows.length) throw settingsError(404, "Offer not found.");
  const payload = { ...parseJson(currentRows[0].payload_json), show_in_header: Boolean(showInHeader) };
  await getDatabase().execute(
    "UPDATE tag_offers SET payload_json = ?, updated_by = ? WHERE id = ?",
    [JSON.stringify(payload), userId, id],
  );
  const row = await fetchWithAudit(getDatabase(), "tag_offers", id);
  return auditRow(row);
}

export async function deleteOfferService(id) {
  const [result] = await getDatabase().execute("DELETE FROM tag_offers WHERE id = ?", [id]);
  if (!result.affectedRows) throw settingsError(404, "Offer not found.");
}
