import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { fileURLToPath } from "node:url";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  createProductController,
  createProductMasterController,
  deleteProductController,
  getProductById,
  getProductDashboardController,
  getProductMastersController,
  getProducts,
  getStoreProducts,
  updateProductController,
  updateProductStatusController,
  validateProductId,
} from "../controllers/productController.js";

const productRouter = Router();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadsDirectory = path.resolve(currentDirectory, "../../uploads/products");
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

fs.mkdirSync(uploadsDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadsDirectory),
    filename: (_request, file, callback) => {
      callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 12, fields: 1, fieldSize: 64 * 1024 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
      const error = Object.assign(new Error("Only JPG, JPEG, PNG, and WEBP images are allowed."), {
        statusCode: 400,
      });
      return callback(error);
    }
    return callback(null, true);
  },
});

async function validateImageContents(files) {
  for (const file of files) {
    const handle = await fs.promises.open(file.path, "r");
    try {
      const header = Buffer.alloc(12);
      const { bytesRead } = await handle.read(header, 0, header.length, 0);
      const validJpeg = file.mimetype === "image/jpeg" && bytesRead >= 3 &&
        header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
      const validPng = file.mimetype === "image/png" && bytesRead >= 8 &&
        header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const validWebp = file.mimetype === "image/webp" && bytesRead >= 12 &&
        header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
      if (!validJpeg && !validPng && !validWebp) {
        throw Object.assign(new Error("An uploaded file is not a valid JPG, PNG, or WEBP image."), {
          statusCode: 400,
        });
      }
    } finally {
      await handle.close();
    }
  }
}

async function removeUploadedFiles(files) {
  await Promise.all(files.map((file) =>
    fs.promises.unlink(path.join(uploadsDirectory, path.basename(file.filename)))
      .catch((error) => {
        if (error.code !== "ENOENT") throw error;
      }),
  ));
}

function uploadProductImages(request, response, next) {
  upload.array("images", 12)(request, response, (error) => {
    if (error) return next(error);
    (async () => {
      try {
        await validateImageContents(request.files || []);
        request.productPayload = parseProductPayload(request);
        return next();
      } catch (payloadError) {
        await removeUploadedFiles(request.files || []);
        return next(payloadError);
      }
    })().catch(next);
  });
}

function parseProductPayload(request) {
  if (typeof request.body.product !== "string") return request.body;
  try {
    return JSON.parse(request.body.product);
  } catch {
    throw Object.assign(new Error("Product form data is invalid."), { statusCode: 400 });
  }
}

productRouter.get("/store", getStoreProducts);

productRouter.use(requireAdmin);

productRouter.get("/masters", getProductMastersController);
productRouter.get("/dashboard", getProductDashboardController);
productRouter.post("/masters/:type", createProductMasterController);
productRouter.get("/", getProducts);
productRouter.get("/:id", validateProductId, getProductById);
productRouter.post("/", uploadProductImages, createProductController);
productRouter.put("/:id", validateProductId, uploadProductImages, updateProductController);
productRouter.patch("/:id/status", validateProductId, updateProductStatusController);
productRouter.delete("/:id", validateProductId, deleteProductController);

export default productRouter;
