import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { bannerUploadDirectory } from "../modules/bannersService.js";
import {
  createBannerController,
  deleteBannerController,
  getBannerController,
  listManagedBannersController,
  listPublicBannersController,
  updateBannerController,
} from "../controllers/bannersController.js";

const router = Router();
fs.mkdirSync(bannerUploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, bannerUploadDirectory),
    filename: (_request, file, callback) => callback(null, `banner-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      return callback(Object.assign(new Error("Choose a JPG, PNG, or WEBP image."), { statusCode: 400 }));
    }
    callback(null, true);
  },
});

router.get("/", listPublicBannersController);
router.post("/upload", requireAdmin, upload.single("image"), (request, response, next) => {
  if (!request.file) return next(Object.assign(new Error("Choose a banner image."), { statusCode: 400 }));
  return response.status(201).json({ url: `/uploads/banners/${request.file.filename}` });
});
router.use(requireAdmin);
router.get("/manage", listManagedBannersController);
router.get("/:id", getBannerController);
router.post("/", createBannerController);
router.put("/:id", updateBannerController);
router.delete("/:id", deleteBannerController);

export default router;
