import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { getDatabase } from "../config/db.js";

const BCRYPT_ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_NOTIFICATIONS = { email: true, orders: true };
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
export const profileUploadDirectory = path.resolve(currentDirectory, "../../uploads/profiles");

function userError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizePhone(value) {
  if (typeof value !== "string") return null;
  const phone = value.trim().replace(/[\s().-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}

function parseNotificationPreferences(raw) {
  if (!raw) return { ...DEFAULT_NOTIFICATIONS };
  let parsed = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ...DEFAULT_NOTIFICATIONS };
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ...DEFAULT_NOTIFICATIONS };
  }
  return {
    email: parsed.email === undefined ? DEFAULT_NOTIFICATIONS.email : Boolean(parsed.email),
    orders: parsed.orders === undefined ? DEFAULT_NOTIFICATIONS.orders : Boolean(parsed.orders),
  };
}

function toProfileUser(row) {
  const profile = {
    id: row.id,
    user_id: row.id,
    username: row.username,
    name: row.name || row.username,
    email: row.email,
    phone: row.phone || "",
    address: row.address || "",
    profile_image: row.profile_image || "",
    role: row.role,
    status: row.status,
    branch_id: row.branch_id == null ? null : Number(row.branch_id),
    created_at: row.created_at,
    updated_at: row.updated_at,
    notification_preferences: parseNotificationPreferences(row.notification_preferences),
  };
  if (row.shop_name) profile.shop_name = row.shop_name;
  if (row.branch_code) profile.branch_code = row.branch_code;
  return profile;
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

function managedProfileImagePath(imagePath) {
  const normalized = String(imagePath || "").replaceAll("\\", "/");
  const prefix = "/uploads/profiles/";
  if (!normalized.startsWith(prefix)) return null;
  const filename = normalized.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename) return null;
  return path.join(profileUploadDirectory, filename);
}

async function removeProfileImageFile(imagePath) {
  const localPath = managedProfileImagePath(imagePath);
  if (!localPath) return;
  try {
    await fs.unlink(localPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

const PROFILE_COLUMNS = `
  u.id, u.user_id, u.username, u.name, u.email, u.phone, u.address, u.profile_image, u.branch_id,
  u.role, u.status, u.notification_preferences, u.created_at, u.updated_at,
  b.shop_name, b.branch_code
`;

export async function initializeUserSchema() {
  const database = getDatabase();
  await ensureColumn(database, "users", "name", "VARCHAR(150) NULL AFTER username");
  await ensureColumn(database, "users", "address", "TEXT NULL AFTER phone");
  await ensureColumn(database, "users", "notification_preferences", "TEXT NULL AFTER profile_image");
  await database.query("UPDATE users SET name = username WHERE name IS NULL OR name = ''");
  await fs.mkdir(profileUploadDirectory, { recursive: true });
}

export async function getUserProfile(userId) {
  const [rows] = await getDatabase().execute(
    `SELECT ${PROFILE_COLUMNS}
     FROM users u
     LEFT JOIN ice_branches b ON b.id = u.branch_id
     WHERE u.id = ? LIMIT 1`,
    [userId],
  );
  if (!rows.length) throw userError(404, "User account not found.");
  if (String(rows[0].status).toLowerCase() !== "active") {
    throw userError(403, "This account is inactive.");
  }
  return toProfileUser(rows[0]);
}

export async function updateUserProfile(userId, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw userError(400, "A valid profile payload is required.");
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneInput = typeof body.phone === "string" ? body.phone.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";

  if (name.length < 2 || name.length > 150) {
    throw userError(400, "Full name must be between 2 and 150 characters.");
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw userError(400, "Enter a valid email address.");
  }
  if (address.length > 5000) {
    throw userError(400, "Address cannot exceed 5000 characters.");
  }

  const database = getDatabase();
  const [existingRows] = await database.execute(
    "SELECT id, phone FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  if (!existingRows.length) throw userError(404, "User account not found.");

  const phone = phoneInput ? normalizePhone(phoneInput) : existingRows[0].phone;
  if (!phone) {
    throw userError(400, "Enter a valid mobile number.");
  }

  try {
    await database.execute(
      `UPDATE users
       SET name = ?, email = ?, phone = ?, address = ?
       WHERE id = ?`,
      [name, email, phone, address || null, userId],
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw userError(409, "An account with that email or mobile number already exists.");
    }
    throw error;
  }

  return getUserProfile(userId);
}

export async function updateUserPassword(userId, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw userError(400, "A valid password payload is required.");
  }

  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!currentPassword) {
    throw userError(400, "Enter your current password.");
  }
  if (Buffer.byteLength(currentPassword, "utf8") > 72) {
    throw userError(400, "Current password is incorrect.");
  }
  if (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72) {
    throw userError(400, "New password must be at least 8 characters and no more than 72 bytes.");
  }

  const database = getDatabase();
  const [rows] = await database.execute(
    "SELECT id, password_hash FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  if (!rows.length) throw userError(404, "User account not found.");

  const isMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!isMatch) {
    throw userError(400, "Current password is incorrect.");
  }

  const nextHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await database.execute(
    "UPDATE users SET password_hash = ? WHERE id = ?",
    [nextHash, userId],
  );
}

export async function updateUserNotificationPreferences(userId, body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw userError(400, "Valid notification preferences are required.");
  }

  const database = getDatabase();
  const [rows] = await database.execute(
    "SELECT id, notification_preferences FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  if (!rows.length) throw userError(404, "User account not found.");

  const current = parseNotificationPreferences(rows[0].notification_preferences);
  const next = {
    email: typeof body.email === "boolean" ? body.email : current.email,
    orders: typeof body.orders === "boolean" ? body.orders : current.orders,
  };

  await database.execute(
    "UPDATE users SET notification_preferences = ? WHERE id = ?",
    [JSON.stringify(next), userId],
  );

  return getUserProfile(userId);
}

export async function updateUserProfileImage(userId, file) {
  if (!file) throw userError(400, "Choose a JPG, PNG, or WEBP image.");

  const extension = path.extname(file.originalname).toLowerCase();
  const filename = `user-${userId}-${crypto.randomUUID()}${extension}`;
  const destinationPath = path.join(profileUploadDirectory, filename);
  const nextImagePath = `/uploads/profiles/${filename}`;
  const database = getDatabase();

  let oldImagePath = null;
  let moved = false;
  try {
    const [rows] = await database.execute(
      "SELECT profile_image FROM users WHERE id = ? LIMIT 1",
      [userId],
    );
    if (!rows.length) throw userError(404, "User account not found.");
    oldImagePath = rows[0].profile_image;

    await fs.rename(file.path, destinationPath);
    moved = true;

    await database.execute(
      "UPDATE users SET profile_image = ? WHERE id = ?",
      [nextImagePath, userId],
    );
  } catch (error) {
    if (moved) {
      await removeProfileImageFile(nextImagePath);
    } else {
      await fs.unlink(file.path).catch((unlinkError) => {
        if (unlinkError.code !== "ENOENT") throw unlinkError;
      });
    }
    throw error;
  }

  if (oldImagePath && oldImagePath !== nextImagePath) {
    await removeProfileImageFile(oldImagePath);
  }

  return getUserProfile(userId);
}

export async function removeUserProfileImage(userId) {
  const database = getDatabase();
  const [rows] = await database.execute(
    "SELECT profile_image FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  if (!rows.length) throw userError(404, "User account not found.");

  const oldImagePath = rows[0].profile_image;
  await database.execute(
    "UPDATE users SET profile_image = NULL WHERE id = ?",
    [userId],
  );

  if (oldImagePath) {
    await removeProfileImageFile(oldImagePath);
  }

  return getUserProfile(userId);
}
