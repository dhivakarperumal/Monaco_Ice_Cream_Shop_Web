import {
  createProduct,
  createProductMaster,
  deleteProduct,
  getProduct,
  getProductDashboard,
  getProductMasters,
  getStoreProducts as fetchStoreProducts,
  listProducts,
  updateProduct,
  updateProductStatus,
} from "../modules/productService.js";

function readProductId(request) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Product ID is invalid."), { statusCode: 400 });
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

export function validateProductId(request, _response, next) {
  try {
    request.productId = readProductId(request);
    return next();
  } catch (error) {
    return next(error);
  }
}

export async function getStoreProducts(request, response, next) {
  try {
    response.json(await fetchStoreProducts(request.query));
  } catch (error) {
    next(error);
  }
}

export async function getProductMastersController(_request, response, next) {
  try {
    response.json(await getProductMasters());
  } catch (error) {
    next(error);
  }
}

export async function getProductDashboardController(_request, response, next) {
  try {
    return response.json(await getProductDashboard());
  } catch (error) {
    return next(error);
  }
}

export async function createProductMasterController(request, response, next) {
  try {
    const master = await createProductMaster(request.params.type, request.body, readAuditUserId(request));
    response.status(201).json({ message: "Product master created.", master });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      error.statusCode = 409;
      error.message = "That product master value already exists.";
    }
    next(error);
  }
}

export async function getProducts(request, response, next) {
  try {
    const result = await listProducts(request.query);
    if (request.query.page !== undefined || request.query.pageSize !== undefined) {
      return response.json(result);
    }
    return response.json(result.products);
  } catch (error) {
    return next(error);
  }
}

export async function getProductById(request, response, next) {
  try {
    const product = await getProduct(request.productId ?? readProductId(request));
    if (!product) return response.status(404).json({ message: "Product not found." });
    return response.json(product);
  } catch (error) {
    return next(error);
  }
}

export async function createProductController(request, response, next) {
  try {
    const product = await createProduct(request.productPayload, request.files || [], readAuditUserId(request));
    return response.status(201).json({ message: "Product created successfully.", product });
  } catch (error) {
    return next(error);
  }
}

export async function updateProductController(request, response, next) {
  try {
    const product = await updateProduct(
      request.productId ?? readProductId(request),
      request.productPayload,
      request.files || [],
      readAuditUserId(request),
    );
    return response.json({ message: "Product updated successfully.", product });
  } catch (error) {
    return next(error);
  }
}

export async function updateProductStatusController(request, response, next) {
  try {
    const result = await updateProductStatus(
      request.productId ?? readProductId(request),
      request.body.status,
      readAuditUserId(request),
    );
    return response.json({ message: "Product status updated.", ...result });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProductController(request, response, next) {
  try {
    await deleteProduct(request.productId ?? readProductId(request));
    return response.json({ message: "Product deleted successfully." });
  } catch (error) {
    return next(error);
  }
}
