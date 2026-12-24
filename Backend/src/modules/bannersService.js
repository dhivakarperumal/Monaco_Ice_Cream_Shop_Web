import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabase } from "../config/db.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
export const bannerUploadDirectory = path.resolve(currentDirectory, "../../uploads/banners");

function bannerError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

async function ensureColumn(database, tableName, columnName, definition) {
  const [rows] = await database.execute(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [tableName, columnName],
  );
  if (!rows.length) await database.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function generateBannerCode(connection, id) {
  let sequence = Number(id);
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const code = `BNR${String(sequence).padStart(3, "0")}`;
    const [rows] = await connection.execute(
      "SELECT id FROM banners WHERE BannerId = ? AND id <> ? LIMIT 1",
      [code, id],
    );
    if (!rows.length) return code;
    sequence += 1;
  }
  throw bannerError(500, "Could not generate a unique banner code.");
}

export async function initializeBannersSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS banners (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      BannerId VARCHAR(50) NOT NULL,
      title VARCHAR(180) NULL,
      subtitle VARCHAR(255) NULL,
      description TEXT NULL,
      image VARCHAR(500) NULL,
      mobile_image VARCHAR(500) NULL,
      link VARCHAR(500) NULL,
      type VARCHAR(32) NOT NULL DEFAULT 'hero',
      active TINYINT(1) NOT NULL DEFAULT 1,
      user_id CHAR(36) NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_banners_code (BannerId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await ensureColumn(database, "banners", "mobile_image", "VARCHAR(500) NULL");
  await ensureColumn(database, "banners", "created_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, "banners", "updated_by", "BIGINT UNSIGNED NULL");
  await fs.mkdir(bannerUploadDirectory, { recursive: true });
  const [missing] = await database.execute(
    "SELECT id FROM banners WHERE BannerId IS NULL OR BannerId = '' ORDER BY id",
  );
  for (const banner of missing) {
    const code = await generateBannerCode(database, banner.id);
    await database.execute("UPDATE banners SET BannerId = ? WHERE id = ?", [code, banner.id]);
  }
}

export async function listBanners(managed = false) {
  const conditions = managed ? "" : "WHERE active = 1";
  const [rows] = await getDatabase().execute(
    `SELECT b.*, cu.username AS created_by_name, uu.username AS updated_by_name
     FROM banners b
     LEFT JOIN users cu ON cu.id = b.created_by
     LEFT JOIN users uu ON uu.id = b.updated_by
     ${conditions}
     ORDER BY b.created_at DESC, b.id DESC`,
  );
  return rows;
}

export async function getBanner(id) {
  const [rows] = await getDatabase().execute("SELECT * FROM banners WHERE id = ? LIMIT 1", [id]);
  return rows[0] || null;
}

function validateBannerBody(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw bannerError(400, "A valid banner payload is required.");
  }
  const title = String(body.title || "").trim();
  if (title.length > 180) throw bannerError(400, "Banner title cannot exceed 180 characters.");
  const subtitle = String(body.subtitle || "").trim();
  const description = String(body.description || "").trim();
  const image = String(body.image || "").trim();
  const mobileImage = String(body.mobile_image || "").trim();
  const link = String(body.link || "").trim();
  const type = String(body.type || "hero").trim();
  if (!["hero", "offer", "promo", "announcement"].includes(type)) {
    throw bannerError(400, "Choose a valid banner type.");
  }
  return {
    title,
    subtitle,
    description,
    image,
    mobileImage,
    link,
    type,
    active: Boolean(body.active),
  };
}

export async function createBanner(body, user) {
  const payload = validateBannerBody(body);
  const connection = await getDatabase().getConnection();
  try {
    await connection.beginTransaction();
    const temporaryCode = `TMP-${crypto.randomUUID()}`;
    const [result] = await connection.execute(
      `INSERT INTO banners
       (BannerId, title, subtitle, description, image, mobile_image, link, type, active, user_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [temporaryCode, payload.title, payload.subtitle, payload.description, payload.image, payload.mobileImage,
        payload.link, payload.type, payload.active ? 1 : 0, body.user_id || user.user_id, user.id, user.id],
    );
    const code = await generateBannerCode(connection, result.insertId);
    await connection.execute("UPDATE banners SET BannerId = ? WHERE id = ?", [code, result.insertId]);
    await connection.commit();
    return getBanner(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateBanner(id, body, user) {
  const payload = validateBannerBody(body);
  const [result] = await getDatabase().execute(
    `UPDATE banners
     SET title = ?, subtitle = ?, description = ?, image = ?, mobile_image = ?, link = ?, type = ?, active = ?, user_id = ?, updated_by = ?
     WHERE id = ?`,
    [payload.title, payload.subtitle, payload.description, payload.image, payload.mobileImage,
      payload.link, payload.type, payload.active ? 1 : 0, body.user_id || user.user_id, user.id, id],
  );
  if (!result.affectedRows) throw bannerError(404, "Banner not found.");
  return getBanner(id);
}

export async function deleteBanner(id) {
  const banner = await getBanner(id);
  if (!banner) throw bannerError(404, "Banner not found.");
  await getDatabase().execute("DELETE FROM banners WHERE id = ?", [id]);
  for (const imagePath of [banner.image, banner.mobile_image]) {
    if (!imagePath?.startsWith("/uploads/banners/")) continue;
    try {
      await fs.unlink(path.join(bannerUploadDirectory, path.basename(imagePath)));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
