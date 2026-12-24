import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { getDatabase } from "../config/db.js";

const BCRYPT_ROUNDS = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function createAuthError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function normalizePhone(value) {
  const phone = value.trim().replace(/[\s().-]/g, "");
  return /^\+?\d{7,15}$/.test(phone) ? phone : null;
}

function toPublicUser(user) {
  return {
    id: user.id,
    user_id: user.user_id,
    username: user.username,
    name: user.name || user.username,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    profile_image: user.profile_image || "",
  };
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 bytes");
  }
  return secret;
}

export async function initializeAuthSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS users (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id CHAR(36) NULL,
      username VARCHAR(120) NOT NULL,
      name VARCHAR(150) NULL,
      email VARCHAR(254) NOT NULL,
      phone VARCHAR(16) NOT NULL,
      address TEXT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'customer',
      status VARCHAR(20) NOT NULL DEFAULT 'active',
      profile_image VARCHAR(512) NULL,
      notification_preferences TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_users_uuid (user_id),
      UNIQUE KEY uq_users_email (email),
      UNIQUE KEY uq_users_phone (phone),
      KEY idx_users_username (username)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  const [newIdColumn] = await database.execute(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'user_id'`,
  );
  if (!newIdColumn.length) {
    const [oldIdColumn] = await database.execute(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'user_uuid'`,
    );
    if (oldIdColumn.length) {
      await database.query("ALTER TABLE users CHANGE COLUMN user_uuid user_id CHAR(36) NULL");
    } else {
      await database.query("ALTER TABLE users ADD COLUMN user_id CHAR(36) NULL AFTER id");
    }
  }
  const [missingIdRows] = await database.execute(
    "SELECT id FROM users WHERE user_id IS NULL OR user_id = ''",
  );
  for (const row of missingIdRows) {
    await database.execute(
      "UPDATE users SET user_id = ? WHERE id = ?",
      [crypto.randomUUID(), row.id],
    );
  }
  await database.query(
    "ALTER TABLE users MODIFY user_id CHAR(36) NOT NULL",
  );
  const [uuidIndex] = await database.execute(
    `SELECT 1 FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'users'
       AND index_name = 'uq_users_uuid'`,
  );
  if (!uuidIndex.length) {
    await database.query("ALTER TABLE users ADD UNIQUE KEY uq_users_uuid (user_id)");
  }
}

export async function registerUser(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw createAuthError(400, "A valid request body is required.");
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneInput = typeof body.phone === "string" ? body.phone : "";
  const phone = normalizePhone(phoneInput);
  const password = typeof body.password === "string" ? body.password : "";

  if (username.length < 2 || username.length > 120) {
    throw createAuthError(400, "Name must be between 2 and 120 characters.");
  }
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw createAuthError(400, "Enter a valid email address.");
  }
  if (!phone) {
    throw createAuthError(400, "Enter a valid phone number.");
  }
  if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw createAuthError(400, "Password must be at least 8 characters and no more than 72 bytes.");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const database = getDatabase();

  try {
    const userId = crypto.randomUUID();
    const [result] = await database.execute(
      `INSERT INTO users (user_id, username, email, phone, password_hash, role, status)
       VALUES (?, ?, ?, ?, ?, 'customer', 'active')`,
      [userId, username, email, phone, passwordHash],
    );
    const [rows] = await database.execute(
      "SELECT id, user_id, username, name, email, phone, role, status, profile_image FROM users WHERE id = ?",
      [result.insertId],
    );

    return toPublicUser(rows[0]);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw createAuthError(409, "An account with that email or phone number already exists.");
    }
    throw error;
  }
}

export async function authenticateUser(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw createAuthError(400, "A valid request body is required.");
  }

  const identifier = typeof body.identifier === "string" ? body.identifier.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!identifier || identifier.length > 254 || !password) {
    throw createAuthError(400, "Enter your email, username, or phone number and password.");
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw createAuthError(401, "Invalid login credentials.");
  }

  const phone = normalizePhone(identifier);
  const lookup = identifier.includes("@")
    ? { column: "email", value: identifier.toLowerCase() }
    : phone
      ? { column: "phone", value: phone }
      : { column: "username", value: identifier };
  const [users] = await getDatabase().execute(
    `SELECT id, user_id, username, name, email, phone, password_hash, role, status, profile_image
     FROM users WHERE ${lookup.column} = ? LIMIT 2`,
    [lookup.value],
  );

  if (users.length !== 1 || !(await bcrypt.compare(password, users[0].password_hash))) {
    throw createAuthError(401, "Invalid login credentials.");
  }

  const user = users[0];
  if (String(user.status).toLowerCase() !== "active") {
    throw createAuthError(403, "This account is inactive.");
  }

  const token = jwt.sign(
    { role: user.role, user_id: user.user_id },
    getJwtSecret(),
    {
      subject: String(user.id),
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
  );

  return { user: toPublicUser(user), token };
}
