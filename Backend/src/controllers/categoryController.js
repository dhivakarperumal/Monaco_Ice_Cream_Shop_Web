import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
  updateCategoryStatus,
} from "../modules/categoryService.js";

function readCategoryId(request) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Category ID is invalid."), { statusCode: 400 });
  }
  return id;
}

function readAuditUserId(request) {
  const userId = Number(request.user?.id);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw Object.assign(new Error("Authenticated user ID is invalid."), { statusCode: 401 });
  }
  return userId;
}

export function validateCategoryId(request, _response, next) {
  try {
    request.categoryId = readCategoryId(request);
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function listCategoryController(request, response, next) {
  try {
    response.json(await listCategories(request.query));
  } catch (error) {
    next(error);
  }
}

export async function getCategoryController(request, response, next) {
  try {
    const category = await getCategory(request.categoryId ?? readCategoryId(request));
    if (!category) return response.status(404).json({ message: "Category not found." });
    return response.json(category);
  } catch (error) {
    return next(error);
  }
}

export async function createCategoryController(request, response, next) {
  try {
    const category = await createCategory(request.categoryPayload, request.file, readAuditUserId(request));
    return response.status(201).json({ message: "Category created successfully.", category });
  } catch (error) {
    return next(error);
  }
}

export async function updateCategoryController(request, response, next) {
  try {
    const category = await updateCategory(
      request.categoryId ?? readCategoryId(request),
      request.categoryPayload,
      request.file,
      readAuditUserId(request),
    );
    return response.json({ message: "Category updated successfully.", category });
  } catch (error) {
    return next(error);
  }
}

export async function updateCategoryStatusController(request, response, next) {
  try {
    const result = await updateCategoryStatus(
      request.categoryId ?? readCategoryId(request),
      request.body.status,
      readAuditUserId(request),
    );
    return response.json({ message: "Category status updated.", ...result });
  } catch (error) {
    return next(error);
  }
}

export async function deleteCategoryController(request, response, next) {
  try {
    await deleteCategory(request.categoryId ?? readCategoryId(request));
    return response.json({ message: "Category deleted successfully." });
  } catch (error) {
    return next(error);
  }
}
