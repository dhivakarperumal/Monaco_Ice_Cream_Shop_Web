import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { fileURLToPath } from "node:url";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  createCategoryController,
  deleteCategoryController,
  getCategoryController,
  listCategoryController,
  updateCategoryController,
  updateCategoryStatusController,
  validateCategoryId,
} from "../controllers/categoryController.js";

const categoryRouter = Router();
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const uploadDirectory = path.resolve(currentDirectory, "../../uploads/categories");
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, uploadDirectory),
    filename: (_request, file, callback) => {
      callback(null, `tmp-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 3 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
      return callback(Object.assign(
        new Error("Only JPG, JPEG, PNG, and WEBP category images are allowed."),
        { statusCode: 400 },
      ));
    }
    return callback(null, true);
  },
});

async function removeTemporaryImage(file) {
  if (!file) return;
  try {
    await fs.promises.unlink(path.join(uploadDirectory, path.basename(file.filename)));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

async function validateImage(file) {
  if (!file) return;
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
      throw Object.assign(new Error("The uploaded file is not a valid JPG, PNG, or WEBP image."), {
        statusCode: 400,
      });
    }
  } finally {
    await handle.close();
  }
}

function parseCategoryPayload(request) {
  if (typeof request.body.category !== "string") return request.body;
  try {
    return JSON.parse(request.body.category);
  } catch {
    throw Object.assign(new Error("Category form data is invalid."), { statusCode: 400 });
  }
}

function uploadCategoryImage(request, response, next) {
  upload.single("image")(request, response, (error) => {
    if (error) return next(error);
    (async () => {
      try {
        await validateImage(request.file);
        request.categoryPayload = parseCategoryPayload(request);
        return next();
      } catch (payloadError) {
        await removeTemporaryImage(request.file);
        return next(payloadError);
      }
    })().catch(next);
  });
}

categoryRouter.use(requireAdmin);
categoryRouter.get("/", listCategoryController);
categoryRouter.get("/:id", validateCategoryId, getCategoryController);
categoryRouter.post("/", uploadCategoryImage, createCategoryController);
categoryRouter.put("/:id", validateCategoryId, uploadCategoryImage, updateCategoryController);
categoryRouter.patch("/:id/status", validateCategoryId, updateCategoryStatusController);
categoryRouter.delete("/:id", validateCategoryId, deleteCategoryController);

export default categoryRouter;
