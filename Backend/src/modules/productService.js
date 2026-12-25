import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { getDatabase } from "../config/db.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadsDirectory = path.resolve(currentDirectory, "../../uploads/products");
const allowedUnits = new Set(["ML", "Litre", "Gram", "KG", "Pieces"]);
const allowedAllergens = new Set(["Milk", "Nuts", "Soy", "Gluten", "Eggs", "Peanuts", "Other"]);
const allowedStorageTypes = new Set(["Frozen", "Refrigerated", "Other"]);
const allowedShelfLifeUnits = new Set(["Days", "Months"]);

function productError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

async function createCategoryCode(connection, categoryId) {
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
  throw productError(500, "Could not generate a unique category code.");
}

async function createFlavorCode(connection, flavorId) {
  let sequence = Number(flavorId);
  for (let attempt = 0; attempt <= 10000; attempt += 1) {
    const code = `FLA${String(sequence).padStart(3, "0")}`;
    const [rows] = await connection.execute(
      "SELECT id FROM product_flavors WHERE flavor_code = ? AND id <> ? LIMIT 1",
      [code, flavorId],
    );
    if (!rows.length) return code;
    sequence += 1;
  }
  throw productError(500, "Could not generate a unique flavor code.");
}

function nullableId(value, label) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    throw productError(400, `${label} is invalid.`);
  }
  return parsed;
}

function nonNegativeNumber(value, label, { required = false } = {}) {
  if ((value === "" || value === null || value === undefined) && !required) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw productError(400, `${label} must be a non-negative number.`);
  }
  return parsed;
}

function boundedText(value, label, maxLength, { required = false } = {}) {
  if (value !== undefined && value !== null && typeof value !== "string") {
    throw productError(400, `${label} must be text.`);
  }
  const text = typeof value === "string" ? value.trim() : "";
  if (required && !text) throw productError(400, `${label} is required.`);
  if (text.length > maxLength) throw productError(400, `${label} cannot exceed ${maxLength} characters.`);
  return text || null;
}

function checkbox(value, label) {
  if (value === undefined || value === null) return false;
  if (typeof value !== "boolean") throw productError(400, `${label} must be true or false.`);
  return value;
}

function validateProduct(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw productError(400, "A valid product payload is required.");
  }
  if (body.ingredients !== undefined && !Array.isArray(body.ingredients)) {
    throw productError(400, "Ingredients must be provided as a list.");
  }
  if (body.allergens !== undefined && !Array.isArray(body.allergens)) {
    throw productError(400, "Allergens must be provided as a list.");
  }
  if (body.images !== undefined && !Array.isArray(body.images)) {
    throw productError(400, "Images must be provided as a list.");
  }
  const primaryImageIndex = body.primaryImageIndex === undefined ? 0 : Number(body.primaryImageIndex);
  if (!Number.isInteger(primaryImageIndex) || primaryImageIndex < 0) {
    throw productError(400, "Choose a valid primary product image.");
  }
  const status = body.status ?? "Active";
  if (!["Active", "Inactive"].includes(status)) {
    throw productError(400, "Status must be Active or Inactive.");
  }
  const product = {
    productCode: boundedText(body.productCode, "Product code", 40),
    productName: boundedText(body.productName, "Product name", 180, { required: true }),
    categoryId: nullableId(body.categoryId, "Category"),
    flavorId: nullableId(body.flavorId, "Flavor"),
    productTypeId: nullableId(body.productTypeId, "Product type"),
    barcode: boundedText(body.barcode, "Barcode", 100),
    shortDescription: boundedText(body.shortDescription, "Short description", 500),
    description: boundedText(body.description, "Description", 12000),
    netWeight: nonNegativeNumber(body.netWeight, "Net weight", { required: true }),
    weightUnit: boundedText(body.weightUnit, "Unit", 20, { required: true }),
    mrp: nonNegativeNumber(body.mrp, "MRP", { required: true }),
    offerAmount: nonNegativeNumber(body.offerAmount, "Offer amount", { required: true }),
    featured: checkbox(body.isFeatured, "Featured setting"),
    newArrival: checkbox(body.isNewArrival, "New arrival setting"),
    trending: checkbox(body.isTrending, "Trending setting"),
    offer: checkbox(body.isOffer, "Offer setting"),
    rating: Number(body.rating ?? 0),
    storageType: boundedText(body.storageType, "Storage type", 32),
    storageTemperature: boundedText(body.storageTemperature, "Storage temperature", 50),
    storageInstructions: boundedText(body.storageInstructions, "Storage instructions", 2000),
    shelfLife: nonNegativeNumber(body.shelfLife, "Shelf life"),
    shelfLifeUnit: boundedText(body.shelfLifeUnit, "Shelf life unit", 20),
    totalStock: nonNegativeNumber(body.totalStock, "Total stock", { required: true }),
    minimumStock: nonNegativeNumber(body.minimumStock, "Minimum stock", { required: true }),
    status,
    ingredients: Array.isArray(body.ingredients)
      ? body.ingredients.map((item) => boundedText(item, "Ingredient", 180)).filter(Boolean)
      : [],
    allergens: Array.isArray(body.allergens)
      ? [...new Set(body.allergens.map((item) => boundedText(item, "Allergen", 180, { required: true })))]
      : [],
    otherAllergen: boundedText(body.otherAllergen, "Custom allergen", 180),
    images: Array.isArray(body.images) ? body.images : [],
    imagesProvided: body.images !== undefined,
    primaryImageIndex,
  };

  if (!product.categoryId) throw productError(400, "Category is required.");
  if (!allowedUnits.has(product.weightUnit)) throw productError(400, "Choose a valid weight unit.");
  if (product.mrp < product.offerAmount) throw productError(400, "Offer amount cannot exceed MRP.");
  if (!Number.isFinite(product.rating) || product.rating < 0 || product.rating > 5) {
    throw productError(400, "Rating must be between 0 and 5.");
  }
  if (product.storageType && !allowedStorageTypes.has(product.storageType)) {
    throw productError(400, "Choose a valid storage type.");
  }
  if (product.shelfLifeUnit && !allowedShelfLifeUnits.has(product.shelfLifeUnit)) {
    throw productError(400, "Choose a valid shelf life unit.");
  }
  if (product.allergens.some((allergen) => !allowedAllergens.has(allergen))) {
    throw productError(400, "Choose valid allergen options.");
  }
  if (product.allergens.includes("Other") && !product.otherAllergen) {
    throw productError(400, "Enter the custom allergen information.");
  }
  if (product.ingredients.length > 100 || product.allergens.length > allowedAllergens.size || product.images.length > 12) {
    throw productError(400, "Too many ingredients or allergens were provided.");
  }
  if (product.images.some((image) => !image || typeof image !== "object")) {
    throw productError(400, "The product image list is invalid.");
  }
  if (product.images.length && (
    product.primaryImageIndex < 0 ||
    product.primaryImageIndex >= product.images.length
  )) {
    throw productError(400, "Choose a valid primary product image.");
  }
  return product;
}

function imageFilePath(imagePath) {
  const normalized = String(imagePath || "").replaceAll("\\", "/");
  const prefix = "/uploads/products/";
  if (!normalized.startsWith(prefix)) return null;
  const filename = normalized.slice(prefix.length);
  if (!filename || path.basename(filename) !== filename) return null;
  return path.join(uploadsDirectory, filename);
}

async function removeImageFiles(imagePaths) {
  await Promise.all(imagePaths.map(async (imagePath) => {
    const localPath = imageFilePath(imagePath);
    if (!localPath) return;
    try {
      await fs.unlink(localPath);
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }));
}

async function validateMasterData(connection, product) {
  const [categories] = await connection.execute(
    "SELECT id FROM categories WHERE id = ? AND status = 'Active'",
    [product.categoryId],
  );
  if (!categories.length) throw productError(400, "Choose an active category.");

  const checks = [
    ["product_flavors", product.flavorId, null, null, "Flavor"],
    ["product_types", product.productTypeId, null, null, "Product type"],
  ];
  for (const [table, id, ownerColumn, ownerId, label] of checks) {
    if (!id) continue;
    const [rows] = await connection.execute(
      `SELECT id FROM ${table} WHERE id = ? AND status = 'Active'${ownerColumn ? ` AND ${ownerColumn} = ?` : ""}`,
      ownerColumn ? [id, ownerId] : [id],
    );
    if (!rows.length) throw productError(400, `Choose a valid active ${label.toLowerCase()}.`);
  }
}

async function writeProduct(connection, product, userId, productId = null) {
  const sellingPrice = Number((product.mrp - product.offerAmount).toFixed(2));
  const discountPercentage = product.mrp > 0
    ? Number(((product.offerAmount / product.mrp) * 100).toFixed(2))
    : 0;
  const values = [
    product.productCode,
    product.productName,
    product.categoryId,
    product.flavorId,
    product.productTypeId,
    product.barcode,
    product.shortDescription,
    product.description,
    product.netWeight,
    product.weightUnit,
    product.mrp,
    product.offerAmount,
    sellingPrice,
    discountPercentage,
    product.featured,
    product.newArrival,
    product.trending,
    product.offer,
    product.rating,
    product.storageType,
    product.storageTemperature,
    product.storageInstructions,
    product.shelfLife,
    product.shelfLifeUnit,
    product.totalStock,
    product.minimumStock,
    product.status,
  ];
  if (productId) {
    await connection.execute(
      `UPDATE products SET product_code = ?, product_name = ?, category_id = ?,
       flavor_id = ?, product_type_id = ?, barcode = ?, short_description = ?, description = ?,
       net_weight = ?, weight_unit = ?, mrp = ?, offer_amount = ?, selling_price = ?,
       discount_percentage = ?, is_featured = ?, is_new_arrival = ?, is_trending = ?, is_offer = ?,
       rating = ?, storage_type = ?, storage_temperature = ?, storage_instructions = ?, shelf_life = ?,
       shelf_life_unit = ?, total_stock = ?, minimum_stock = ?, status = ?, updated_by = ?
       WHERE id = ?`,
      [...values, userId, productId],
    );
    return productId;
  }
  const [result] = await connection.execute(
    `INSERT INTO products (
      product_code, product_name, category_id, flavor_id, product_type_id,
      barcode, short_description, description, net_weight, weight_unit, mrp, offer_amount,
      selling_price, discount_percentage, is_featured, is_new_arrival, is_trending, is_offer,
      rating, storage_type, storage_temperature, storage_instructions, shelf_life, shelf_life_unit,
      total_stock, minimum_stock, status, created_by, updated_by, images, ingredients, allergens, branch_inventory
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
      JSON_ARRAY(), JSON_ARRAY(), JSON_ARRAY(), JSON_ARRAY())`,
    [...values, userId, userId],
  );
  return result.insertId;
}

function parseJsonArray(value, label) {
  if (Array.isArray(value)) return value;
  if (value === null || value === undefined) return [];
  let parsed = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      throw new Error(`Stored ${label} data is not valid JSON.`);
    }
  }
  if (!Array.isArray(parsed)) throw new Error(`Stored ${label} data must be a JSON array.`);
  return parsed;
}

async function writeProductDetails(connection, productId, product, files, currentImages = []) {
  const currentImageByPath = new Map(currentImages.map((image) => [image.path, image]));
  const retainedPaths = product.images
    .filter((image) => image.path != null)
    .map((image) => image.path);
  const uploadIndexes = product.images
    .filter((image) => image.path == null)
    .map((image) => Number(image.uploadIndex));
  if (
    retainedPaths.some((imagePath) => typeof imagePath !== "string" || !currentImageByPath.has(imagePath)) ||
    new Set(retainedPaths).size !== retainedPaths.length ||
    uploadIndexes.some((index) => !Number.isSafeInteger(index) || index < 0 || !files[index]) ||
    new Set(uploadIndexes).size !== uploadIndexes.length ||
    uploadIndexes.length !== files.length
  ) {
    throw productError(400, "The product image list is invalid.");
  }
  const deletedPaths = currentImages
    .filter((image) => !retainedPaths.includes(image.path))
    .map((image) => image.path);
  const images = [];
  for (let sortOrder = 0; sortOrder < product.images.length; sortOrder += 1) {
    const image = product.images[sortOrder];
    if (image.path != null) {
      images.push({
        path: image.path,
        isPrimary: sortOrder === product.primaryImageIndex,
        sortOrder,
      });
    } else {
      const fileIndex = Number(image.uploadIndex);
      if (!Number.isSafeInteger(fileIndex) || !files[fileIndex]) {
        throw productError(400, "An uploaded product image is missing.");
      }
      images.push({
        path: `/uploads/products/${files[fileIndex].filename}`,
        isPrimary: sortOrder === product.primaryImageIndex,
        sortOrder,
      });
    }
  }
  const allergens = product.allergens.map((allergen) =>
    allergen === "Other" ? product.otherAllergen : allergen,
  );
  await connection.execute(
    "UPDATE products SET images = ?, ingredients = ?, allergens = ? WHERE id = ?",
    [JSON.stringify(images), JSON.stringify(product.ingredients), JSON.stringify(allergens), productId],
  );
  return deletedPaths;
}

function parseRow(row) {
  const images = parseJsonArray(row.images, "product images").map((image, index) => ({
    ...image,
    isPrimary: Boolean(image.isPrimary ?? image.is_primary),
    sortOrder: Number(image.sortOrder ?? image.sort_order ?? index),
  }));
  const ingredients = parseJsonArray(row.ingredients, "product ingredients");
  const allergens = parseJsonArray(row.allergens, "product allergens");
  const branchInventory = parseJsonArray(row.branch_inventory, "branch inventory");
  const primaryImage = images.find((image) => Number(image.isPrimary ?? image.is_primary) === 1) || images[0];
  const productSize = `${Number(row.net_weight)} ${row.weight_unit}`;
  const imagePaths = images.map((image) => image.path);
  return {
    ...row,
    id: Number(row.id),
    name: row.product_name,
    category: row.category_name,
    offer_price: Number(row.selling_price),
    price: Number(row.selling_price),
    image: primaryImage?.path || null,
    variants: [{
      color: "#50066F",
      colorName: "Standard",
      selectedSizes: [productSize],
      sizesStock: { [productSize]: Number(row.total_stock) },
      images: imagePaths,
    }],
    categoryId: row.category_id == null ? null : Number(row.category_id),
    flavorId: row.flavor_id == null ? null : Number(row.flavor_id),
    productTypeId: row.product_type_id == null ? null : Number(row.product_type_id),
    netWeight: row.net_weight == null ? null : Number(row.net_weight),
    mrp: Number(row.mrp),
    offerAmount: Number(row.offer_amount),
    sellingPrice: Number(row.selling_price),
    discountPercentage: Number(row.discount_percentage),
    rating: Number(row.rating),
    totalStock: Number(row.total_stock),
    minimumStock: Number(row.minimum_stock),
    images,
    ingredients,
    allergens,
    branchInventory,
  };
}

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category_name,
    f.name AS flavor_name, t.name AS product_type_name
  FROM products p
  JOIN categories c ON c.id = p.category_id
  LEFT JOIN product_flavors f ON f.id = p.flavor_id
  LEFT JOIN product_types t ON t.id = p.product_type_id`;

async function fetchProduct(connection, id) {
  const [rows] = await connection.execute(`${PRODUCT_SELECT} WHERE p.id = ?`, [id]);
  if (!rows.length) return null;
  return parseRow(rows[0]);
}

async function tableExists(database, tableName) {
  const [rows] = await database.execute(
    "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?",
    [tableName],
  );
  return rows.length > 0;
}

async function migrateProductDetails(database) {
  const jsonColumns = ["images", "ingredients", "allergens", "branch_inventory"];
  const [columns] = await database.execute(
    "SELECT column_name FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'products'",
  );
  const existingColumns = new Set(columns.map((column) => column.column_name));
  for (const column of jsonColumns) {
    if (!existingColumns.has(column)) {
      await database.query(`ALTER TABLE products ADD COLUMN ${column} JSON NULL`);
    }
  }

  const migrated = new Map();
  const getDetails = (productId) => {
    if (!migrated.has(productId)) {
      migrated.set(productId, { images: [], ingredients: [], allergens: [], branchInventory: [] });
    }
    return migrated.get(productId);
  };

  if (await tableExists(database, "product_images")) {
    const [rows] = await database.execute(
      "SELECT product_id, image_path, is_primary, sort_order FROM product_images ORDER BY product_id, sort_order, id",
    );
    for (const row of rows) {
      getDetails(Number(row.product_id)).images.push({
        path: row.image_path,
        isPrimary: Boolean(Number(row.is_primary)),
        sortOrder: Number(row.sort_order),
      });
    }
  }
  if (await tableExists(database, "product_ingredients")) {
    const [rows] = await database.execute(
      "SELECT product_id, ingredient_name FROM product_ingredients ORDER BY product_id, sort_order, id",
    );
    for (const row of rows) getDetails(Number(row.product_id)).ingredients.push(row.ingredient_name);
  }
  if (await tableExists(database, "product_allergens")) {
    const [rows] = await database.execute(
      "SELECT product_id, allergen_name FROM product_allergens ORDER BY product_id, sort_order, id",
    );
    for (const row of rows) getDetails(Number(row.product_id)).allergens.push(row.allergen_name);
  }
  if (await tableExists(database, "product_inventory")) {
    const [rows] = await database.execute(
      "SELECT product_id, branch_id, total_stock, minimum_stock FROM product_inventory ORDER BY product_id, branch_id",
    );
    for (const row of rows) {
      getDetails(Number(row.product_id)).branchInventory.push({
        branchId: row.branch_id == null ? null : Number(row.branch_id),
        totalStock: Number(row.total_stock),
        minimumStock: Number(row.minimum_stock),
      });
    }
  }

  for (const [productId, details] of migrated) {
    await database.execute(
      `UPDATE products SET images = ?, ingredients = ?, allergens = ?, branch_inventory = ? WHERE id = ?`,
      [
        JSON.stringify(details.images),
        JSON.stringify(details.ingredients),
        JSON.stringify(details.allergens),
        JSON.stringify(details.branchInventory),
        productId,
      ],
    );
  }
  await database.query(
    `UPDATE products SET images = COALESCE(images, JSON_ARRAY()),
      ingredients = COALESCE(ingredients, JSON_ARRAY()),
      allergens = COALESCE(allergens, JSON_ARRAY()),
      branch_inventory = COALESCE(branch_inventory, JSON_ARRAY())
     WHERE images IS NULL OR ingredients IS NULL OR allergens IS NULL OR branch_inventory IS NULL`,
  );
  await database.query(
    `ALTER TABLE products MODIFY images JSON NOT NULL,
     MODIFY ingredients JSON NOT NULL,
     MODIFY allergens JSON NOT NULL,
     MODIFY branch_inventory JSON NOT NULL`,
  );

  for (const table of ["product_images", "product_ingredients", "product_allergens", "product_inventory"]) {
    if (await tableExists(database, table)) await database.query(`DROP TABLE ${table}`);
  }
}

export async function initializeProductSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS categories (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      name VARCHAR(120) NOT NULL,
      subcategories JSON NULL,
      status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_categories_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  if (await tableExists(database, "product_categories")) {
    const categoryColumns = [
      ["category_code", "VARCHAR(50) NULL"],
      ["description", "TEXT NULL"],
      ["category_image", "VARCHAR(500) NULL"],
      ["subcategories", "JSON NULL"],
      ["created_by", "BIGINT UNSIGNED NULL"],
      ["updated_by", "BIGINT UNSIGNED NULL"],
    ];
    for (const [columnName, definition] of categoryColumns) {
      const [rows] = await database.execute(`
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'categories' AND column_name = ?
      `, [columnName]);
      if (!rows.length) await database.query(`ALTER TABLE categories ADD COLUMN ${columnName} ${definition}`);
    }
    await database.execute(`
      INSERT IGNORE INTO categories
        (id, name, status, created_at, updated_at)
      SELECT id, name, status, created_at, updated_at
      FROM product_categories
    `);
  }
  if (await tableExists(database, "products")) {
    const [oldConstraints] = await database.execute(`
      SELECT DISTINCT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'
        AND COLUMN_NAME IN ('subcategory_id', 'category_id')
        AND REFERENCED_TABLE_NAME IS NOT NULL
    `);
    for (const row of oldConstraints) {
      await database.query(
        `ALTER TABLE products DROP FOREIGN KEY \`${String(row.CONSTRAINT_NAME).replaceAll("`", "")}\``,
      );
    }
    const [subcategoryColumns] = await database.execute(`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'products' AND column_name = 'subcategory_id'
    `);
    if (subcategoryColumns.length) await database.query("ALTER TABLE products DROP COLUMN subcategory_id");
  }
  if (await tableExists(database, "product_subcategories")) {
    const [oldSubcategories] = await database.execute(`
      SELECT category_id, name
      FROM product_subcategories
      WHERE status = 'Active'
      ORDER BY category_id, id
    `);
    const grouped = new Map();
    for (const row of oldSubcategories) {
      const categoryId = Number(row.category_id);
      if (!grouped.has(categoryId)) grouped.set(categoryId, []);
      grouped.get(categoryId).push(String(row.name));
    }
    for (const [categoryId, names] of grouped) {
      await database.execute(
        "UPDATE categories SET subcategories = ? WHERE id = ?",
        [JSON.stringify(names), categoryId],
      );
    }
    await database.query("DROP TABLE product_subcategories");
  }
  if (await tableExists(database, "product_categories")) {
    await database.query("DROP TABLE product_categories");
  }
  if (await tableExists(database, "products")) {
    const [categoryConstraints] = await database.execute(`
      SELECT CONSTRAINT_NAME
      FROM information_schema.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products'
        AND COLUMN_NAME = 'category_id' AND REFERENCED_TABLE_NAME = 'categories'
      LIMIT 1
    `);
    if (!categoryConstraints.length) {
      await database.query(
        "ALTER TABLE products ADD CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id)",
      );
    }
  }
  for (const table of ["product_flavors", "product_types"]) {
    await database.query(`
      CREATE TABLE IF NOT EXISTS ${table} (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        name VARCHAR(120) NOT NULL,
        status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_${table}_name (name)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }
  for (const [columnName, definition] of [
    ["flavor_code", "VARCHAR(50) NULL"],
    ["created_by", "BIGINT UNSIGNED NULL"],
    ["updated_by", "BIGINT UNSIGNED NULL"],
  ]) {
    const [rows] = await database.execute(`
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'product_flavors' AND column_name = ?
    `, [columnName]);
    if (!rows.length) {
      await database.query(`ALTER TABLE product_flavors ADD COLUMN ${columnName} ${definition}`);
    }
  }
  const [missingFlavorCodes] = await database.execute(
    "SELECT id FROM product_flavors WHERE flavor_code IS NULL OR flavor_code = '' ORDER BY id",
  );
  for (const flavor of missingFlavorCodes) {
    const code = await createFlavorCode(database, flavor.id);
    await database.execute(
      "UPDATE product_flavors SET flavor_code = ? WHERE id = ?",
      [code, flavor.id],
    );
  }
  const [flavorCodeIndexes] = await database.execute(`
    SELECT 1 FROM information_schema.statistics
    WHERE table_schema = DATABASE() AND table_name = 'product_flavors'
      AND index_name = 'uq_product_flavors_code'
  `);
  if (!flavorCodeIndexes.length) {
    await database.query(
      "ALTER TABLE product_flavors ADD UNIQUE KEY uq_product_flavors_code (flavor_code)",
    );
  }
  await database.query(
    "ALTER TABLE product_flavors MODIFY flavor_code VARCHAR(50) NOT NULL",
  );
  await database.query(`
    CREATE TABLE IF NOT EXISTS products (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      product_code VARCHAR(40) NOT NULL,
      product_name VARCHAR(180) NOT NULL,
      category_id BIGINT UNSIGNED NOT NULL,
      flavor_id BIGINT UNSIGNED NULL,
      product_type_id BIGINT UNSIGNED NULL,
      barcode VARCHAR(100) NULL,
      short_description VARCHAR(500) NULL,
      description TEXT NULL,
      net_weight DECIMAL(10,3) NOT NULL DEFAULT 0,
      weight_unit ENUM('ML','Litre','Gram','KG','Pieces') NOT NULL,
      mrp DECIMAL(12,2) NOT NULL DEFAULT 0,
      offer_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
      selling_price DECIMAL(12,2) NOT NULL DEFAULT 0,
      discount_percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
      is_featured TINYINT(1) NOT NULL DEFAULT 0,
      is_new_arrival TINYINT(1) NOT NULL DEFAULT 0,
      is_trending TINYINT(1) NOT NULL DEFAULT 0,
      is_offer TINYINT(1) NOT NULL DEFAULT 0,
      rating DECIMAL(2,1) NOT NULL DEFAULT 0,
      storage_type ENUM('Frozen','Refrigerated','Other') NULL,
      storage_temperature VARCHAR(50) NULL,
      storage_instructions VARCHAR(2000) NULL,
      shelf_life DECIMAL(10,2) NULL,
      shelf_life_unit ENUM('Days','Months') NULL,
      total_stock DECIMAL(12,3) NOT NULL DEFAULT 0,
      minimum_stock DECIMAL(12,3) NOT NULL DEFAULT 0,
      images JSON NULL,
      ingredients JSON NULL,
      allergens JSON NULL,
      branch_inventory JSON NULL,
      status ENUM('Active','Inactive') NOT NULL DEFAULT 'Active',
      created_by BIGINT UNSIGNED NOT NULL,
      updated_by BIGINT UNSIGNED NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_products_product_code (product_code),
      UNIQUE KEY uq_products_barcode (barcode),
      KEY idx_products_category_status (category_id, status),
      KEY idx_products_flavor (flavor_id),
      KEY idx_products_type (product_type_id),
      KEY idx_products_display (status, is_featured, is_new_arrival, is_trending, is_offer),
      KEY idx_products_created_by (created_by),
      CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id),
      CONSTRAINT fk_products_flavor FOREIGN KEY (flavor_id) REFERENCES product_flavors(id) ON DELETE SET NULL,
      CONSTRAINT fk_products_type FOREIGN KEY (product_type_id) REFERENCES product_types(id) ON DELETE SET NULL,
      CONSTRAINT fk_products_created_by FOREIGN KEY (created_by) REFERENCES users(id),
      CONSTRAINT fk_products_updated_by FOREIGN KEY (updated_by) REFERENCES users(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await migrateProductDetails(database);
}

export async function getProductMasters() {
  const database = getDatabase();
  const [categories] = await database.execute(
    "SELECT id, name FROM categories WHERE status = 'Active' ORDER BY name",
  );
  const [flavors] = await database.execute(
    "SELECT id, name FROM product_flavors WHERE status = 'Active' ORDER BY name",
  );
  const [productTypes] = await database.execute(
    "SELECT id, name FROM product_types WHERE status = 'Active' ORDER BY name",
  );
  return { categories, flavors, productTypes };
}

export async function createProductMaster(type, body, userId) {
  const definitions = {
    category: { table: "categories", label: "Category" },
    flavor: { table: "product_flavors", label: "Flavor" },
    productType: { table: "product_types", label: "Product type" },
  };
  const definition = definitions[type];
  if (!definition) throw productError(400, "Choose a valid product master type.");
  const name = boundedText(body?.name, definition.label, 120, { required: true });
  const database = getDatabase();
  let result;
  if (type === "category") {
    const connection = await database.getConnection();
    try {
      await connection.beginTransaction();
      [result] = await connection.execute(
        `INSERT INTO categories (category_code, name, created_by, updated_by)
         VALUES (?, ?, ?, ?)`,
        [`TMP-${crypto.randomUUID()}`, name, userId, userId],
      );
      const categoryCode = await createCategoryCode(connection, result.insertId);
      await connection.execute(
        "UPDATE categories SET category_code = ? WHERE id = ?",
        [categoryCode, result.insertId],
      );
      await connection.commit();
      return { id: result.insertId, name, categoryCode };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
  if (type === "flavor") {
    const connection = await database.getConnection();
    try {
      await connection.beginTransaction();
      [result] = await connection.execute(
        `INSERT INTO product_flavors (flavor_code, name, created_by, updated_by)
         VALUES (?, ?, ?, ?)`,
        [`TMP-${crypto.randomUUID()}`, name, userId, userId],
      );
      const flavorCode = await createFlavorCode(connection, result.insertId);
      await connection.execute(
        "UPDATE product_flavors SET flavor_code = ? WHERE id = ?",
        [flavorCode, result.insertId],
      );
      await connection.commit();
      return { id: result.insertId, name, flavorCode };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
  [result] = await database.execute(
    `INSERT INTO ${definition.table} (name) VALUES (?)`,
    [name],
  );
  return { id: result.insertId, name };
}

export async function listProducts(query) {
  const database = getDatabase();
  const page = Math.max(1, Math.min(1000000, Number.parseInt(query.page, 10) || 1));
  const paginated = query.page !== undefined || query.pageSize !== undefined;
  const maximumPageSize = paginated ? 100 : 100000;
  const pageSize = Math.max(1, Math.min(
    maximumPageSize,
    Number.parseInt(query.pageSize, 10) || (paginated ? 10 : maximumPageSize),
  ));
  const conditions = [];
  const values = [];
  if (query.search) {
    const term = `%${String(query.search).trim().slice(0, 100)}%`;
    conditions.push("(p.product_name LIKE ? OR p.product_code LIKE ? OR p.barcode LIKE ?)");
    values.push(term, term, term);
  }
  for (const [parameter, column] of [["categoryId", "p.category_id"], ["flavorId", "p.flavor_id"]]) {
    if (query[parameter]) {
      const id = nullableId(query[parameter], parameter);
      conditions.push(`${column} = ?`);
      values.push(id);
    }
  }
  if (["Active", "Inactive"].includes(query.status)) {
    conditions.push("p.status = ?");
    values.push(query.status);
  }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  const [[{ total }]] = await database.execute(
    `SELECT COUNT(*) AS total FROM products p ${where}`,
    values,
  );
  const [rows] = await database.execute(
    `${PRODUCT_SELECT} ${where} ORDER BY p.updated_at DESC, p.id DESC LIMIT ? OFFSET ?`,
    [...values, pageSize, (page - 1) * pageSize],
  );
  const products = rows.map(parseRow);
  return { products, total: Number(total), page, pageSize };
}

export async function getProductDashboard() {
  const database = getDatabase();
  const [summaryRows] = await database.execute(`
    SELECT COUNT(*) AS totalProducts,
      COALESCE(SUM(status = 'Active'), 0) AS activeProducts,
      COALESCE(SUM(status = 'Inactive'), 0) AS inactiveProducts,
      COALESCE(SUM(total_stock), 0) AS availableUnits,
      COALESCE(SUM(status = 'Active' AND total_stock <= minimum_stock), 0) AS lowStockProducts,
      COALESCE(SUM(status = 'Active' AND total_stock = 0), 0) AS outOfStockProducts,
      COALESCE(SUM(is_featured = 1), 0) AS featuredProducts,
      COALESCE(SUM(is_offer = 1), 0) AS offerProducts,
      COALESCE(SUM(total_stock * selling_price), 0) AS estimatedStockValue
    FROM products
  `);
  const [categories] = await database.execute(`
    SELECT c.id, c.name, c.category_image,
      COUNT(p.id) AS product_count,
      COALESCE(SUM(p.status = 'Active'), 0) AS active_products
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id, c.name, c.category_image
    ORDER BY product_count DESC, c.name ASC
    LIMIT 6
  `);
  const [lowStockRows] = await database.execute(
    `${PRODUCT_SELECT}
     WHERE p.status = 'Active' AND p.total_stock <= p.minimum_stock
     ORDER BY p.total_stock ASC, p.product_name ASC
     LIMIT 6`,
  );
  const [recentRows] = await database.execute(
    `${PRODUCT_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT 6`,
  );
  const [featuredRows] = await database.execute(
    `${PRODUCT_SELECT}
     WHERE p.status = 'Active' AND p.is_featured = 1
     ORDER BY p.updated_at DESC, p.id DESC
     LIMIT 5`,
  );
  const summary = summaryRows[0];
  return {
    summary: Object.fromEntries(
      Object.entries(summary).map(([key, value]) => [key, Number(value) || 0]),
    ),
    categories: categories.map((category) => ({
      ...category,
      id: Number(category.id),
      product_count: Number(category.product_count) || 0,
      active_products: Number(category.active_products) || 0,
    })),
    lowStockProducts: lowStockRows.map(parseRow),
    recentProducts: recentRows.map(parseRow),
    featuredProducts: featuredRows.map(parseRow),
  };
}

export async function getProduct(id) {
  return fetchProduct(getDatabase(), id);
}

export async function getStoreProducts(query) {
  const database = getDatabase();
  const sectionColumns = {
    featured: "is_featured",
    new: "is_new_arrival",
    trending: "is_trending",
    offers: "is_offer",
  };
  const section = String(query.section || "").toLowerCase();
  if (section && !sectionColumns[section]) throw productError(400, "Choose a valid product section.");
  const conditions = ["p.status = 'Active'"];
  if (section) conditions.push(`p.${sectionColumns[section]} = 1`);
  const [rows] = await database.execute(
    `${PRODUCT_SELECT} WHERE ${conditions.join(" AND ")} ORDER BY p.updated_at DESC`,
  );
  return rows.map(parseRow);
}

export async function createProduct(body, files, userId) {
  let product;
  try {
    product = validateProduct(body);
  } catch (error) {
    await removeImageFiles(files.map((file) => `/uploads/products/${file.filename}`));
    throw error;
  }
  if (!product.productCode) product.productCode = null;
  const database = getDatabase();
  const connection = await database.getConnection();
  let createdProductId;
  try {
    await connection.beginTransaction();
    await validateMasterData(connection, product);
    let productCode = product.productCode;
    const [result] = await connection.execute(
      `INSERT INTO products (
        product_code, product_name, category_id, flavor_id, product_type_id,
        barcode, short_description, description, net_weight, weight_unit, mrp, offer_amount,
        selling_price, discount_percentage, is_featured, is_new_arrival, is_trending, is_offer,
        rating, storage_type, storage_temperature, storage_instructions, shelf_life, shelf_life_unit,
        total_stock, minimum_stock, status, created_by, updated_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [productCode || `TMP-${crypto.randomUUID()}`,
        product.productName, product.categoryId, product.flavorId, product.productTypeId,
        product.barcode, product.shortDescription, product.description, product.netWeight, product.weightUnit,
        product.mrp, product.offerAmount, Number((product.mrp - product.offerAmount).toFixed(2)),
        product.mrp ? Number(((product.offerAmount / product.mrp) * 100).toFixed(2)) : 0,
        product.featured, product.newArrival, product.trending, product.offer, product.rating, product.storageType,
        product.storageTemperature, product.storageInstructions, product.shelfLife, product.shelfLifeUnit,
        product.totalStock, product.minimumStock, product.status, userId, userId],
    );
    const productId = result.insertId;
    createdProductId = productId;
    if (!productCode) {
      let codeSequence = productId;
      let uniqueCodeFound = false;
      for (let attempt = 0; attempt <= 10000; attempt += 1) {
        productCode = `ICE${String(codeSequence).padStart(3, "0")}`;
        const [duplicates] = await connection.execute(
          "SELECT id FROM products WHERE product_code = ? AND id <> ? LIMIT 1",
          [productCode, productId],
        );
        if (!duplicates.length) {
          uniqueCodeFound = true;
          break;
        }
        codeSequence += 1;
      }
      if (!uniqueCodeFound) throw productError(500, "Could not generate a product code.");
      await connection.execute("UPDATE products SET product_code = ? WHERE id = ?", [productCode, productId]);
    }
    await writeProductDetails(connection, productId, product, files);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    await removeImageFiles(files.map((file) => `/uploads/products/${file.filename}`));
    if (error.code === "ER_DUP_ENTRY") {
      throw productError(409, "Product code or barcode already exists.");
    }
    throw error;
  } finally {
    connection.release();
  }
  return fetchProduct(database, createdProductId);
}

export async function updateProduct(id, body, files, userId) {
  let product;
  try {
    product = validateProduct(body);
    if (!product.productCode) throw productError(400, "Product code is required.");
  } catch (error) {
    await removeImageFiles(files.map((file) => `/uploads/products/${file.filename}`));
    throw error;
  }
  const database = getDatabase();
  const connection = await database.getConnection();
  let imagePathsToDelete = [];
  try {
    await connection.beginTransaction();
    const [existing] = await connection.execute("SELECT id, images FROM products WHERE id = ? FOR UPDATE", [id]);
    if (!existing.length) throw productError(404, "Product not found.");
    const storedImages = parseJsonArray(existing[0].images, "product images");
    if (!product.imagesProvided) {
      product.images = storedImages.map((image) => ({ path: image.path }));
      const primaryIndex = storedImages.findIndex((image) => Boolean(image.isPrimary ?? image.is_primary));
      product.primaryImageIndex = primaryIndex < 0 ? 0 : primaryIndex;
    }
    await validateMasterData(connection, product);
    await writeProduct(connection, product, userId, id);
    imagePathsToDelete = await writeProductDetails(connection, id, product, files, storedImages);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    await removeImageFiles(files.map((file) => `/uploads/products/${file.filename}`));
    if (error.code === "ER_DUP_ENTRY") {
      throw productError(409, "Product code or barcode already exists.");
    }
    throw error;
  } finally {
    connection.release();
  }
  await removeImageFiles(imagePathsToDelete);
  return fetchProduct(database, id);
}

export async function deleteProduct(id) {
  const database = getDatabase();
  const connection = await database.getConnection();
  let imagePaths = [];
  try {
    await connection.beginTransaction();
    const [products] = await connection.execute("SELECT images FROM products WHERE id = ? FOR UPDATE", [id]);
    if (!products.length) throw productError(404, "Product not found.");
    imagePaths = parseJsonArray(products[0].images, "product images").map((image) => image.path);
    const [result] = await connection.execute("DELETE FROM products WHERE id = ?", [id]);
    if (!result.affectedRows) throw productError(404, "Product not found.");
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  await removeImageFiles(imagePaths);
}

export async function updateProductStatus(id, status, userId) {
  if (!["Active", "Inactive"].includes(status)) {
    throw productError(400, "Status must be Active or Inactive.");
  }
  const [result] = await getDatabase().execute(
    "UPDATE products SET status = ?, updated_by = ? WHERE id = ?",
    [status, userId, id],
  );
  if (!result.affectedRows) throw productError(404, "Product not found.");
  return { id, status };
}
