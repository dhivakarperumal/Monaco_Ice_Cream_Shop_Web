import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabase } from "../config/db.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.resolve(currentDirectory, "../../uploads/categories");

function categoryError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

function textValue(value, label, maximumLength, required = false) {
  if (value !== undefined && value !== null && typeof value !== "string") {
    throw categoryError(400, `${label} must be text.`);
  }
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw categoryError(400, `${label} is required.`);
  if (text.length > maximumLength) {
    throw categoryError(400, `${label} cannot exceed ${maximumLength} characters.`);
  }
  return text || null;
}

function parseCategoryPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw categoryError(400, "A valid category payload is required.");
  }
  const categoryName = textValue(
    body.categoryName ?? body.category_name ?? body.name,
    "Category name",
    150,
    true,
  );
  const description = textValue(body.description, "Description", 12000);
  const status = body.status ?? "Active";
  if (!["Active", "Inactive"].includes(status)) {
    throw categoryError(400, "Status must be Active or Inactive.");
  }
  if (body.removeImage !== undefined && typeof body.removeImage !== "boolean") {
    throw categoryError(400, "Remove image must be true or false.");
  }
  if (body.removeImage && body.image) {
    throw categoryError(400, "Choose either a new category image or remove the existing image.");
  }
  if (body.subcategories !== undefined && (!Array.isArray(body.subcategories) || body.subcategories.length > 200)) {
    throw categoryError(400, "Subcategories must be a list with no more than 200 entries.");
  }
  const subcategories = (body.subcategories || [])
    .map((item) => typeof item === "string" ? item : item?.name)
    .map((item) => textValue(item, "Subcategory name", 150))
    .filter(Boolean);
  if (new Set(subcategories.map((item) => item.toLowerCase())).size !== subcategories.length) {
    throw categoryError(400, "Subcategory names must be unique.");
  }
  return { categoryName, description, status, subcategories, removeImage: Boolean(body.removeImage) };
}

async function ensureColumn(database, tableName, columnName, definition) {
  const [rows] = await database.execute(
    `SELECT 1 FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = ?`,
    [tableName, columnName],
  );
  if (!rows.length) await database.query(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${definition}`);
}

async function ensureNameLength(database, tableName) {
  const [rows] = await database.execute(
    `SELECT character_maximum_length FROM information_schema.columns
     WHERE table_schema = DATABASE() AND table_name = ? AND column_name = 'name'`,
    [tableName],
  );
  if (rows.length && Number(rows[0].character_maximum_length) < 150) {
    await database.query(`ALTER TABLE ${tableName} MODIFY name VARCHAR(150) NOT NULL`);
  }
}

async function generateCategoryCode(connection, categoryId) {
  let sequence = Number(categoryId);
  for (let attempt = 0; attempt <= 10000; attempt += 1) {
    const code = `CAT${String(sequence).padStart(3, "0")}`;
    const [rows] = await connection.execute(
      "SELECT id FROM categories WHERE category_code = ? AND id <> ? LIMIT 1",
      [code, categoryId],
    );
    if (!rows.length) return code;
    sequence += 1;
  }
  throw categoryError(500, "Could not generate a unique category code.");
}

function managedImagePath(imagePath) {
  const normalized = String(imagePath || "").replaceAll("\\", "/");
  const prefix = "/uploads/categories/";
  if (!normalized.startsWith(prefix)) return null;
  const filename = normalized.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename) return null;
  return path.join(uploadDirectory, filename);
}

async function removeImageFile(imagePath) {
  const localPath = managedImagePath(imagePath);
  if (!localPath) return;
  try {
    await fs.unlink(localPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function moveUploadedImage(file, categoryCode, isNewCategory) {
  if (!file) return null;
  const extension = path.extname(file.originalname).toLowerCase();
  const filename = isNewCategory
    ? `${categoryCode}${extension}`
    : `${categoryCode}-${crypto.randomUUID()}${extension}`;
  const imagePath = `/uploads/categories/${filename}`;
  await fs.rename(file.path, path.join(uploadDirectory, filename));
  return imagePath;
}

async function fetchCategory(connection, categoryId) {
  const [categories] = await connection.execute(
    `SELECT c.id, c.category_code, c.name AS category_name, c.name, c.description,
      c.category_image, c.subcategories, c.status, c.created_at, c.created_by, cu.username AS created_by_name,
      c.updated_at, c.updated_by, uu.username AS updated_by_name
     FROM categories c
     LEFT JOIN users cu ON cu.id = c.created_by
     LEFT JOIN users uu ON uu.id = c.updated_by
     WHERE c.id = ?`,
    [categoryId],
  );
  if (!categories.length) return null;
  const category = categories[0];
  if (typeof category.subcategories === "string") {
    try { category.subcategories = JSON.parse(category.subcategories); }
    catch { category.subcategories = []; }
  }
  if (!Array.isArray(category.subcategories)) category.subcategories = [];
  return category;
}

export async function initializeCategorySchema() {
  const database = getDatabase();
  await ensureNameLength(database, "categories");
  await ensureColumn(database, "categories", "category_code", "VARCHAR(50) NULL");
  await ensureColumn(database, "categories", "description", "TEXT NULL");
  await ensureColumn(database, "categories", "category_image", "VARCHAR(500) NULL");
  await ensureColumn(database, "categories", "subcategories", "JSON NULL");
  await ensureColumn(database, "categories", "created_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, "categories", "updated_by", "BIGINT UNSIGNED NULL");

  const [missingCodes] = await database.execute(
    "SELECT id FROM categories WHERE category_code IS NULL OR category_code = '' ORDER BY id",
  );
  for (const category of missingCodes) {
    const code = await generateCategoryCode(database, category.id);
    await database.execute("UPDATE categories SET category_code = ? WHERE id = ?", [code, category.id]);
  }
  const [indexes] = await database.execute(
    `SELECT 1 FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'categories'
       AND index_name = 'uq_categories_code'`,
  );
  if (!indexes.length) {
    await database.query("ALTER TABLE categories ADD UNIQUE KEY uq_categories_code (category_code)");
  }
  await database.query("ALTER TABLE categories MODIFY category_code VARCHAR(50) NOT NULL");
  await fs.mkdir(uploadDirectory, { recursive: true });
}

export async function listCategories(query = {}) {
  const conditions = [];
  const values = [];
  if (query.search) {
    const term = `%${String(query.search).trim().slice(0, 100)}%`;
    conditions.push("(c.name LIKE ? OR c.category_code LIKE ? OR c.description LIKE ?)");
    values.push(term, term, term);
  }
  if (["Active", "Inactive"].includes(query.status)) {
    conditions.push("c.status = ?");
    values.push(query.status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [categories] = await getDatabase().execute(
    `SELECT c.id, c.category_code, c.name AS category_name, c.name, c.description,
      c.category_image, c.subcategories, c.status, c.created_at, c.created_by, cu.username AS created_by_name,
      c.updated_at, c.updated_by, uu.username AS updated_by_name
     FROM categories c
     LEFT JOIN users cu ON cu.id = c.created_by
     LEFT JOIN users uu ON uu.id = c.updated_by
     ${where}
     ORDER BY c.updated_at DESC, c.id DESC`,
    values,
  );
  return categories.map((category) => {
    if (typeof category.subcategories === "string") {
      try { category.subcategories = JSON.parse(category.subcategories); }
      catch { category.subcategories = []; }
    }
    if (!Array.isArray(category.subcategories)) category.subcategories = [];
    return category;
  });
}

export async function getCategory(categoryId) {
  return fetchCategory(getDatabase(), categoryId);
}

export async function createCategory(body, file, userId) {
  let payload;
  try {
    payload = parseCategoryPayload(body);
  } catch (error) {
    if (file) await removeImageFile(`/uploads/categories/${file.filename}`);
    throw error;
  }
  let connection;
  let savedImagePath = null;
  let categoryId;
  try {
    connection = await getDatabase().getConnection();
    await connection.beginTransaction();
    const temporaryCode = `TMP-${crypto.randomUUID()}`;
    const [result] = await connection.execute(
      `INSERT INTO categories
       (category_code, name, description, status, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [temporaryCode, payload.categoryName, payload.description, payload.status, userId, userId],
    );
    categoryId = result.insertId;
    const code = await generateCategoryCode(connection, categoryId);
    savedImagePath = await moveUploadedImage(file, code, true);
    await connection.execute(
      "UPDATE categories SET category_code = ?, category_image = ?, subcategories = ? WHERE id = ?",
      [code, savedImagePath, JSON.stringify(payload.subcategories), categoryId],
    );
    await connection.commit();
  } catch (error) {
    if (connection) await connection.rollback();
    if (file) await removeImageFile(savedImagePath || `/uploads/categories/${file.filename}`);
    if (error.code === "ER_DUP_ENTRY") {
      throw categoryError(409, "Category name already exists.");
    }
    throw error;
  } finally {
    connection?.release();
  }
  return fetchCategory(getDatabase(), categoryId);
}

export async function updateCategory(categoryId, body, file, userId) {
  let payload;
  try {
    payload = parseCategoryPayload(body);
  } catch (error) {
    if (file) await removeImageFile(`/uploads/categories/${file.filename}`);
    throw error;
  }
  let connection;
  let oldImagePath = null;
  let newImagePath = null;
  try {
    connection = await getDatabase().getConnection();
    await connection.beginTransaction();
    const [categories] = await connection.execute(
      "SELECT category_code, category_image FROM categories WHERE id = ? FOR UPDATE",
      [categoryId],
    );
    if (!categories.length) throw categoryError(404, "Category not found.");
    oldImagePath = categories[0].category_image;
    newImagePath = file
      ? await moveUploadedImage(file, categories[0].category_code, false)
      : payload.removeImage
        ? null
        : oldImagePath;
    await connection.execute(
      `UPDATE categories
       SET name = ?, description = ?, category_image = ?, subcategories = ?, status = ?, updated_by = ?
       WHERE id = ?`,
      [payload.categoryName, payload.description, newImagePath, JSON.stringify(payload.subcategories), payload.status, userId, categoryId],
    );
    await connection.commit();
  } catch (error) {
    if (connection) await connection.rollback();
    if (file) await removeImageFile(newImagePath || `/uploads/categories/${file.filename}`);
    if (error.code === "ER_DUP_ENTRY") {
      throw categoryError(409, "Category name already exists.");
    }
    throw error;
  } finally {
    connection?.release();
  }
  if (oldImagePath && oldImagePath !== newImagePath) await removeImageFile(oldImagePath);
  return fetchCategory(getDatabase(), categoryId);
}

export async function updateCategoryStatus(categoryId, status, userId) {
  if (!["Active", "Inactive"].includes(status)) {
    throw categoryError(400, "Status must be Active or Inactive.");
  }
  const [result] = await getDatabase().execute(
    "UPDATE categories SET status = ?, updated_by = ? WHERE id = ?",
    [status, userId, categoryId],
  );
  if (!result.affectedRows) throw categoryError(404, "Category not found.");
  return { id: categoryId, status };
}

export async function deleteCategory(categoryId) {
  const connection = await getDatabase().getConnection();
  let imagePath;
  try {
    await connection.beginTransaction();
    const [categories] = await connection.execute(
      "SELECT category_image FROM categories WHERE id = ? FOR UPDATE",
      [categoryId],
    );
    if (!categories.length) throw categoryError(404, "Category not found.");
    const [products] = await connection.execute(
      "SELECT id FROM products WHERE category_id = ? LIMIT 1",
      [categoryId],
    );
    if (products.length) {
      throw categoryError(409, "This category has products. Reassign or delete them before removing the category.");
    }
    imagePath = categories[0].category_image;
    await connection.execute("DELETE FROM categories WHERE id = ?", [categoryId]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  if (imagePath) await removeImageFile(imagePath);
}
