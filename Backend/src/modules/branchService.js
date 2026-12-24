import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabase } from "../config/db.js";
import { getCodeSettings } from "./codeSettingsService.js";

const BCRYPT_ROUNDS = 12;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
export const branchUploadDirectory = path.resolve(currentDirectory, "../../uploads/branches");

function branchError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function textValue(value, label, maximumLength, required = false) {
  if (value !== undefined && value !== null && typeof value !== "string") {
    throw branchError(400, `${label} must be text.`);
  }
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw branchError(400, `${label} is required.`);
  if (text.length > maximumLength) throw branchError(400, `${label} cannot exceed ${maximumLength} characters.`);
  return text || null;
}

async function ensureColumn(database, tableName, columnName, definition) {
  const [rows] = await database.execute(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [tableName, columnName],
  );
  if (!rows.length) await database.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function removeObsoleteAuditColumns(database) {
  const obsoleteColumns = [
    "created_by_user_id",
    "updated_by_user_id",
    "created_by_uuid",
    "updated_by_uuid",
  ];
  for (const columnName of obsoleteColumns) {
    const [rows] = await database.execute(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'ice_branches' AND column_name = ?`,
      [columnName],
    );
    if (rows.length) {
      await database.query(`ALTER TABLE ice_branches DROP COLUMN ${columnName}`);
    }
  }
}

async function migrateAuditColumnsToUserId(database) {
  const auditColumns = ["created_by", "updated_by", "approved_by", "rejected_by"];
  const [auditConstraints] = await database.execute(
    `SELECT DISTINCT CONSTRAINT_NAME
     FROM information_schema.KEY_COLUMN_USAGE
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'ice_branches'
       AND REFERENCED_TABLE_NAME = 'users'
       AND COLUMN_NAME IN ('created_by', 'updated_by', 'approved_by', 'rejected_by')`,
  );
  for (const constraint of auditConstraints) {
    await database.query(
      `ALTER TABLE ice_branches DROP FOREIGN KEY ${constraint.CONSTRAINT_NAME}`,
    );
  }
  for (const columnName of auditColumns) {
    const [rows] = await database.execute(
      `SELECT data_type FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'ice_branches' AND column_name = ?`,
      [columnName],
    );
    if (!rows.length) continue;
    if (["bigint", "int", "smallint", "mediumint", "tinyint"].includes(rows[0].data_type)) {
      await database.query(`
        UPDATE ice_branches b
        JOIN users u ON u.id = b.${columnName}
        SET b.${columnName} = u.user_id
      `);
    }
  }

  await database.query("ALTER TABLE ice_branches MODIFY COLUMN created_by CHAR(36) NULL");
  await database.query("ALTER TABLE ice_branches MODIFY COLUMN updated_by CHAR(36) NULL");
  await database.query("ALTER TABLE ice_branches MODIFY COLUMN approved_by CHAR(36) NULL");
  await database.query("ALTER TABLE ice_branches MODIFY COLUMN rejected_by CHAR(36) NULL");

  const [fallbackUsers] = await database.execute(
    "SELECT user_id FROM users WHERE role = 'superadmin' ORDER BY id LIMIT 1",
  );
  const [anyUsers] = fallbackUsers.length
    ? [fallbackUsers]
    : await database.execute("SELECT user_id FROM users ORDER BY id LIMIT 1");
  if (anyUsers.length) {
    await database.execute(
      "UPDATE ice_branches SET created_by = ? WHERE created_by IS NULL OR created_by = ''",
      [anyUsers[0].user_id],
    );
    await database.execute(
      `UPDATE ice_branches b
       LEFT JOIN users u ON u.user_id = b.created_by
       SET b.created_by = ?
       WHERE b.created_by IS NULL OR b.created_by = '' OR u.user_id IS NULL`,
      [anyUsers[0].user_id],
    );
  }
  await database.query("ALTER TABLE ice_branches MODIFY COLUMN created_by CHAR(36) NOT NULL");
  await database.query(`
    UPDATE ice_branches b
    LEFT JOIN users u ON u.user_id = b.updated_by
    SET b.updated_by = NULL
    WHERE b.updated_by IS NOT NULL AND b.updated_by <> '' AND u.user_id IS NULL
  `);
  await database.query(`
    UPDATE ice_branches b
    LEFT JOIN users u ON u.user_id = b.approved_by
    SET b.approved_by = NULL
    WHERE b.approved_by IS NOT NULL AND b.approved_by <> '' AND u.user_id IS NULL
  `);
  await database.query(`
    UPDATE ice_branches b
    LEFT JOIN users u ON u.user_id = b.rejected_by
    SET b.rejected_by = NULL
    WHERE b.rejected_by IS NOT NULL AND b.rejected_by <> '' AND u.user_id IS NULL
  `);
}

async function ensureAuditForeignKey(database, columnName, constraintName) {
  const [constraints] = await database.execute(
    `SELECT 1 FROM information_schema.table_constraints
     WHERE table_schema = DATABASE() AND table_name = 'ice_branches'
       AND constraint_name = ? AND constraint_type = 'FOREIGN KEY'`,
    [constraintName],
  );
  if (!constraints.length) {
    await database.query(
      `ALTER TABLE ice_branches ADD CONSTRAINT ${constraintName}
       FOREIGN KEY (${columnName}) REFERENCES users(user_id)`,
    );
  }
}

export async function initializeBranchSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS ice_branches (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      branch_code VARCHAR(50) NOT NULL,
      shop_name VARCHAR(150) NOT NULL,
      owner_name VARCHAR(150) NOT NULL,
      owner_username VARCHAR(120) NULL,
      mobile VARCHAR(16) NULL,
      email VARCHAR(254) NULL,
      aadhaar_number VARCHAR(20) NULL,
      gst_number VARCHAR(20) NULL,
      address TEXT NULL,
      city VARCHAR(100) NULL,
      district VARCHAR(100) NULL,
      state VARCHAR(100) NULL,
      pincode VARCHAR(10) NULL,
      max_branches INT UNSIGNED NOT NULL DEFAULT 1,
      max_staff INT UNSIGNED NOT NULL DEFAULT 1,
      status VARCHAR(20) NOT NULL DEFAULT 'inactive',
      approval_status VARCHAR(20) NOT NULL DEFAULT 'pending',
      approved_at TIMESTAMP NULL,
      approved_by CHAR(36) NULL,
      rejected_at TIMESTAMP NULL,
      rejected_by CHAR(36) NULL,
      notes TEXT NULL,
      profile_image VARCHAR(512) NULL,
      documents JSON NULL,
      created_by CHAR(36) NOT NULL,
      updated_by CHAR(36) NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_ice_branches_code (branch_code),
      UNIQUE KEY uq_ice_branches_email (email),
      UNIQUE KEY uq_ice_branches_mobile (mobile),
      KEY idx_ice_branches_status (status),
      KEY idx_ice_branches_approval (approval_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await removeObsoleteAuditColumns(database);
  await ensureColumn(database, "ice_branches", "created_by", "CHAR(36) NULL");
  await ensureColumn(database, "ice_branches", "updated_by", "CHAR(36) NULL");
  await ensureColumn(database, "ice_branches", "approved_by", "CHAR(36) NULL");
  await ensureColumn(database, "ice_branches", "rejected_by", "CHAR(36) NULL");
  await migrateAuditColumnsToUserId(database);
  await ensureAuditForeignKey(database, "created_by", "fk_ice_branches_created_by");
  await ensureAuditForeignKey(database, "updated_by", "fk_ice_branches_updated_by");
  await ensureColumn(database, "users", "branch_id", "BIGINT UNSIGNED NULL");
  await fs.mkdir(branchUploadDirectory, { recursive: true });
}

function parsePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw branchError(400, "A valid branch payload is required.");
  }
  return {
    shopName: textValue(body.shopName ?? body.shop_name, "Branch name", 150, true),
    ownerName: textValue(body.ownerName ?? body.owner_name, "Branch manager name", 150, true),
    mobile: textValue(body.mobile, "Mobile", 16, true),
    email: textValue(body.email, "Email", 254, false),
    aadhaarNumber: textValue(body.aadhaarNumber ?? body.aadhaar_number, "Aadhaar number", 20),
    gstNumber: textValue(body.gstNumber ?? body.gst_number, "GST number", 20),
    address: textValue(body.address, "Address", 5000),
    city: textValue(body.city, "City", 100),
    district: textValue(body.district, "District", 100),
    state: textValue(body.state, "State", 100),
    pincode: textValue(body.pincode, "Pincode", 10),
    maxBranches: body.maxBranches ?? body.max_branches ?? 1,
    maxStaff: body.maxStaff ?? body.max_staff ?? 1,
    notes: textValue(body.notes, "Notes", 5000),
    credentials: body.credentials && typeof body.credentials === "object" ? body.credentials : null,
  };
}

async function generateBranchCode(connection, user) {
  const codeSettings = await getCodeSettings("superadmin", user);
  const [rows] = await connection.execute("SELECT COALESCE(MAX(id), 0) AS max_id FROM ice_branches");
  const next = Number(rows[0].max_id) + 1;
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const branchConfig = codeSettings.codes.branch;
    const sequence = String(next + attempt).padStart(branchConfig.digits, "0");
    const code = [codeSettings.shopPrefix, branchConfig.prefix, sequence]
      .join(codeSettings.separator);
    const [existing] = await connection.execute("SELECT id FROM ice_branches WHERE branch_code = ? LIMIT 1", [code]);
    if (!existing.length) return code;
  }
  throw branchError(500, "Could not generate a unique branch code.");
}

function normalizePhone(value) {
  const phone = typeof value === "string" ? value.trim().replace(/[\s().-]/g, "") : "";
  if (!/^\+?\d{7,15}$/.test(phone)) throw branchError(400, "Enter a valid mobile number.");
  return phone;
}

function fetchBranchRow(row) {
  if (!row) return null;
  return {
    ...row,
    created_by_user_id: row.created_by,
    updated_by_user_id: row.updated_by,
    shop_name: row.shop_name,
    shop_code: row.branch_code,
    owner_name: row.owner_name,
    owner_username: row.owner_username,
    mobile: row.mobile,
    gst_number: row.gst_number,
    aadhaar_number: row.aadhaar_number,
    max_branches: row.max_branches,
    max_staff: row.max_staff,
  };
}

export async function listBranches(query = {}) {
  const database = getDatabase();
  const page = Math.max(Number(query.page) || 1, 1);
  const pageSize = Math.min(Math.max(Number(query.pageSize) || 10, 1), 100);
  const offset = (page - 1) * pageSize;
  const search = typeof query.search === "string" ? query.search.trim() : "";
  const status = typeof query.status === "string" ? query.status.trim().toLowerCase() : "all";

  const conditions = [];
  const params = [];
  if (search) {
    conditions.push("(shop_name LIKE ? OR branch_code LIKE ? OR owner_name LIKE ? OR mobile LIKE ? OR email LIKE ?)");
    const term = `%${search}%`;
    params.push(term, term, term, term, term);
  }
  if (["active", "inactive", "pending", "suspended"].includes(status)) {
    conditions.push("status = ?");
    params.push(status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [countRows] = await database.execute(`SELECT COUNT(*) AS total FROM ice_branches ${where}`, params);
  const [rows] = await database.execute(
    `SELECT b.*, cu.username AS created_by_name, uu.username AS updated_by_name
     FROM ice_branches b
     LEFT JOIN users cu ON cu.user_id = b.created_by
     LEFT JOIN users uu ON uu.user_id = b.updated_by
     ${where}
     ORDER BY b.id DESC
     LIMIT ${pageSize} OFFSET ${offset}`,
    params,
  );
  const total = Number(countRows[0].total);
  const [summaryRows] = await database.execute(`
    SELECT
      COUNT(*) AS total_shops,
      SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) AS pending_shops,
      SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_shops,
      SUM(CASE WHEN status = 'inactive' THEN 1 ELSE 0 END) AS inactive_shops
    FROM ice_branches
  `);
  return {
    shops: rows.map(fetchBranchRow),
    pagination: { page, pageSize, total, totalPages: Math.max(Math.ceil(total / pageSize), 1) },
    summary: summaryRows[0],
  };
}

export async function getBranch(branchId) {
  const [rows] = await getDatabase().execute(
    `SELECT b.*, cu.username AS created_by_name, uu.username AS updated_by_name
     FROM ice_branches b
     LEFT JOIN users cu ON cu.user_id = b.created_by
     LEFT JOIN users uu ON uu.user_id = b.updated_by
     WHERE b.id = ? LIMIT 1`,
    [branchId],
  );
  return fetchBranchRow(rows[0]);
}

export async function createBranch(body, file, user) {
  const userId = typeof user?.user_id === "string" ? user.user_id.trim() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    throw branchError(401, "Authenticated user UUID is invalid.");
  }
  const data = parsePayload(body);
  const phone = normalizePhone(data.mobile);
  const email = data.email ? data.email.toLowerCase() : null;
  const database = getDatabase();
  const connection = await database.getConnection();
  try {
    await connection.beginTransaction();
    const branchCode = await generateBranchCode(connection, user);
    let profileImage = null;
    if (file) {
      const extension = path.extname(file.originalname).toLowerCase() || ".jpg";
      const filename = `${branchCode}-${crypto.randomUUID()}${extension}`;
      await fs.rename(file.path, path.join(branchUploadDirectory, filename));
      profileImage = `/uploads/branches/${filename}`;
    }

    let ownerUsername = data.ownerName ? data.ownerName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120) : null;
    if (data.credentials?.username) ownerUsername = textValue(data.credentials.username, "Username", 120, true);
    const password = typeof data.credentials?.password === "string" ? data.credentials.password : "";
    if (password && (password.length < 8 || Buffer.byteLength(password, "utf8") > 72)) {
      throw branchError(400, "Branch password must be at least 8 characters.");
    }

    const [result] = await connection.execute(
      `INSERT INTO ice_branches
       (branch_code, shop_name, owner_name, owner_username, mobile, email, aadhaar_number, gst_number,
        address, city, district, state, pincode, max_branches, max_staff, status, approval_status,
        notes, profile_image, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'inactive', 'pending', ?, ?, ?, ?)`,
      [branchCode, data.shopName, data.ownerName, ownerUsername, phone, email, data.aadhaarNumber,
       data.gstNumber, data.address, data.city, data.district, data.state, data.pincode,
        Number(data.maxBranches) || 1, Number(data.maxStaff) || 1, data.notes, profileImage, userId, null],
    );

    if (ownerUsername && password && email) {
      const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      const branchUserId = crypto.randomUUID();
      await connection.execute(
        `INSERT INTO users (user_id, username, name, email, phone, address, password_hash, role, status, branch_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', 'inactive', ?)`,
        [branchUserId, ownerUsername, data.ownerName, email, phone, data.address, passwordHash, result.insertId],
      );
    }
    await connection.commit();
    return await getBranch(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateBranch(branchId, body, file, userId) {
  const data = parsePayload(body);
  const phone = normalizePhone(data.mobile);
  const email = data.email ? data.email.toLowerCase() : null;
  let profileImage = null;
  if (file) {
    const [existing] = await getDatabase().execute("SELECT branch_code, profile_image FROM ice_branches WHERE id = ? LIMIT 1", [branchId]);
    if (!existing.length) throw branchError(404, "Branch not found.");
    const code = existing[0].branch_code;
    const extension = path.extname(file.originalname).toLowerCase() || ".jpg";
    const filename = `${code}-${crypto.randomUUID()}${extension}`;
    await fs.rename(file.path, path.join(branchUploadDirectory, filename));
    profileImage = `/uploads/branches/${filename}`;
  }
  await getDatabase().execute(
    `UPDATE ice_branches SET shop_name = ?, owner_name = ?, mobile = ?, email = ?, aadhaar_number = ?,
     gst_number = ?, address = ?, city = ?, district = ?, state = ?, pincode = ?, max_branches = ?,
     max_staff = ?, notes = ?, ${profileImage ? "profile_image = ?, " : ""} updated_by = ?
     WHERE id = ?`,
    profileImage
      ? [data.shopName, data.ownerName, phone, email, data.aadhaarNumber, data.gstNumber, data.address,
         data.city, data.district, data.state, data.pincode, Number(data.maxBranches) || 1,
         Number(data.maxStaff) || 1, data.notes, profileImage, userId, branchId]
      : [data.shopName, data.ownerName, phone, email, data.aadhaarNumber, data.gstNumber, data.address,
         data.city, data.district, data.state, data.pincode, Number(data.maxBranches) || 1,
         Number(data.maxStaff) || 1, data.notes, userId, branchId],
  );
  return await getBranch(branchId);
}

export async function updateBranchStatus(branchId, status, userId) {
  const normalized = String(status || "").toLowerCase();
  if (!["active", "inactive", "suspended"].includes(normalized)) {
    throw branchError(400, "Status must be active, inactive, or suspended.");
  }
  await getDatabase().execute(
    "UPDATE ice_branches SET status = ?, updated_by = ? WHERE id = ?",
    [normalized, userId, branchId],
  );
  return await getBranch(branchId);
}

export async function approveBranch(branchId, userId) {
  await getDatabase().execute(
    `UPDATE ice_branches SET approval_status = 'approved', approved_at = CURRENT_TIMESTAMP,
     approved_by = ?, status = 'active', rejected_at = NULL, rejected_by = NULL, updated_by = ?
     WHERE id = ?`,
    [userId, userId, branchId],
  );
  await getDatabase().execute("UPDATE users SET status = 'active' WHERE branch_id = ?", [branchId]);
  return await getBranch(branchId);
}

export async function rejectBranch(branchId, userId) {
  await getDatabase().execute(
    `UPDATE ice_branches SET approval_status = 'rejected', rejected_at = CURRENT_TIMESTAMP,
     rejected_by = ?, status = 'inactive', updated_by = ? WHERE id = ?`,
    [userId, userId, branchId],
  );
  await getDatabase().execute("UPDATE users SET status = 'inactive' WHERE branch_id = ?", [branchId]);
  return await getBranch(branchId);
}

export async function deleteBranch(branchId, userId) {
  await getDatabase().execute(
    "UPDATE ice_branches SET updated_by = ? WHERE id = ?",
    [userId, branchId],
  );
  await getDatabase().execute("UPDATE users SET status = 'inactive' WHERE branch_id = ?", [branchId]);
  await getDatabase().execute("DELETE FROM ice_branches WHERE id = ?", [branchId]);
}
