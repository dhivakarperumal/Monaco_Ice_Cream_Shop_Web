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
  let subcategories;
  if (body.subcategories !== undefined) {
    if (!Array.isArray(body.subcategories) || body.subcategories.length > 200) {
      throw categoryError(400, "Subcategories must be a list with no more than 200 entries.");
    }
    subcategories = body.subcategories.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw categoryError(400, "Each subcategory must be a valid object.");
      }
      const id = item.id === undefined || item.id === null || item.id === ""
        ? null
        : Number(item.id);
      if (id !== null && (!Number.isSafeInteger(id) || id < 1)) {
        throw categoryError(400, "Subcategory ID is invalid.");
      }
      return {
        id,
        name: textValue(item.name ?? item.subcategoryName, "Subcategory name", 150, true),
      };
    });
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
      "SELECT id FROM product_categories WHERE category_code = ? AND id <> ? LIMIT 1",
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

async function saveSubcategories(connection, categoryId, subcategories, userId, isUpdate) {
  if (subcategories === undefined) return;
  const [existing] = await connection.execute(
    "SELECT id FROM product_subcategories WHERE category_id = ? FOR UPDATE",
    [categoryId],
  );
  const existingIds = new Set(existing.map((row) => Number(row.id)));
  const requestedIds = subcategories.filter((item) => item.id !== null).map((item) => item.id);
  if (new Set(requestedIds).size !== requestedIds.length || requestedIds.some((id) => !existingIds.has(id))) {
    throw categoryError(400, "A subcategory does not belong to this category.");
  }

  for (const item of subcategories) {
    if (item.id !== null) {
      await connection.execute(
        `UPDATE product_subcategories
         SET name = ?, updated_by = ?
         WHERE id = ? AND category_id = ?`,
        [item.name, userId, item.id, categoryId],
      );
    } else {
      await connection.execute(
        `INSERT INTO product_subcategories
         (category_id, name, created_by, updated_by)
         VALUES (?, ?, ?, ?)`,
        [categoryId, item.name, userId, userId],
      );
    }
  }

  if (isUpdate) {
    const removedIds = [...existingIds].filter((id) => !requestedIds.includes(id));
    if (removedIds.length) {
      await connection.execute(
        `DELETE FROM product_subcategories
         WHERE category_id = ? AND id IN (${removedIds.map(() => "?").join(",")})`,
        [categoryId, ...removedIds],
      );
    }
  }
}

async function fetchCategory(connection, categoryId) {
  const [categories] = await connection.execute(
    `SELECT c.id, c.category_code, c.name AS category_name, c.name, c.description,
      c.category_image, c.status, c.created_at, c.created_by, cu.username AS created_by_name,
      c.updated_at, c.updated_by, uu.username AS updated_by_name
     FROM product_categories c
     LEFT JOIN users cu ON cu.id = c.created_by
     LEFT JOIN users uu ON uu.id = c.updated_by
     WHERE c.id = ?`,
    [categoryId],
  );
  if (!categories.length) return null;
  const [subcategories] = await connection.execute(
    `SELECT s.id, s.category_id, s.name AS subcategory_name, s.name, s.description, s.status,
      s.created_at, s.created_by, scu.username AS created_by_name,
      s.updated_at, s.updated_by, suu.username AS updated_by_name
     FROM product_subcategories s
     LEFT JOIN users scu ON scu.id = s.created_by
     LEFT JOIN users suu ON suu.id = s.updated_by
     WHERE s.category_id = ? ORDER BY s.id`,
    [categoryId],
  );
  return { ...categories[0], subcategories };
}

export async function initializeCategorySchema() {
  const database = getDatabase();
  await ensureNameLength(database, "product_categories");
  await ensureNameLength(database, "product_subcategories");
  await ensureColumn(database, "product_categories", "category_code", "VARCHAR(50) NULL");
  await ensureColumn(database, "product_categories", "description", "TEXT NULL");
  await ensureColumn(database, "product_categories", "category_image", "VARCHAR(500) NULL");
  await ensureColumn(database, "product_categories", "created_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, "product_categories", "updated_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, "product_subcategories", "description", "TEXT NULL");
  await ensureColumn(database, "product_subcategories", "created_by", "BIGINT UNSIGNED NULL");
  await ensureColumn(database, "product_subcategories", "updated_by", "BIGINT UNSIGNED NULL");

  const [missingCodes] = await database.execute(
    "SELECT id FROM product_categories WHERE category_code IS NULL OR category_code = '' ORDER BY id",
  );
  for (const category of missingCodes) {
    const code = await generateCategoryCode(database, category.id);
    await database.execute("UPDATE product_categories SET category_code = ? WHERE id = ?", [code, category.id]);
  }
  const [indexes] = await database.execute(
    `SELECT 1 FROM information_schema.statistics
     WHERE table_schema = DATABASE() AND table_name = 'product_categories'
       AND index_name = 'uq_product_categories_code'`,
  );
  if (!indexes.length) {
    await database.query("ALTER TABLE product_categories ADD UNIQUE KEY uq_product_categories_code (category_code)");
  }
  await database.query("ALTER TABLE product_categories MODIFY category_code VARCHAR(50) NOT NULL");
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
      c.category_image, c.status, c.created_at, c.created_by, cu.username AS created_by_name,
      c.updated_at, c.updated_by, uu.username AS updated_by_name,
      (SELECT COUNT(*) FROM product_subcategories s WHERE s.category_id = c.id) AS total_subcategories
     FROM product_categories c
     LEFT JOIN users cu ON cu.id = c.created_by
     LEFT JOIN users uu ON uu.id = c.updated_by
     ${where}
     ORDER BY c.updated_at DESC, c.id DESC`,
    values,
  );
  return categories;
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
      `INSERT INTO product_categories
       (category_code, name, description, status, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [temporaryCode, payload.categoryName, payload.description, payload.status, userId, userId],
    );
    categoryId = result.insertId;
    const code = await generateCategoryCode(connection, categoryId);
    savedImagePath = await moveUploadedImage(file, code, true);
    await connection.execute(
      "UPDATE product_categories SET category_code = ?, category_image = ? WHERE id = ?",
      [code, savedImagePath, categoryId],
    );
    await saveSubcategories(connection, categoryId, payload.subcategories || [], userId, false);
    await connection.commit();
  } catch (error) {
    if (connection) await connection.rollback();
    if (file) await removeImageFile(savedImagePath || `/uploads/categories/${file.filename}`);
    if (error.code === "ER_DUP_ENTRY") {
      throw categoryError(409, "Category name or subcategory name already exists.");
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
      "SELECT category_code, category_image FROM product_categories WHERE id = ? FOR UPDATE",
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
      `UPDATE product_categories
       SET name = ?, description = ?, category_image = ?, status = ?, updated_by = ?
       WHERE id = ?`,
      [payload.categoryName, payload.description, newImagePath, payload.status, userId, categoryId],
    );
    await saveSubcategories(connection, categoryId, payload.subcategories, userId, true);
    await connection.commit();
  } catch (error) {
    if (connection) await connection.rollback();
    if (file) await removeImageFile(newImagePath || `/uploads/categories/${file.filename}`);
    if (error.code === "ER_DUP_ENTRY") {
      throw categoryError(409, "Category name or subcategory name already exists.");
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
    "UPDATE product_categories SET status = ?, updated_by = ? WHERE id = ?",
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
      "SELECT category_image FROM product_categories WHERE id = ? FOR UPDATE",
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
    await connection.execute("DELETE FROM product_categories WHERE id = ?", [categoryId]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  if (imagePath) await removeImageFile(imagePath);
}
