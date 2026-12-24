import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { videoUploadDirectory } from "../modules/videosService.js";
import {
  createVideoController,
  deleteVideoController,
  getVideoController,
  listVideosController,
  updateVideoController,
} from "../controllers/videosController.js";

const router = Router();
fs.mkdirSync(videoUploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, videoUploadDirectory),
    filename: (_request, file, callback) => callback(null, `video-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 100 * 1024 * 1024, files: 1 },
});

router.use(requireAdmin);
router.get("/", listVideosController);
router.get("/:id", getVideoController);
router.post("/upload", upload.single("video"), (request, response, next) => {
  if (!request.file) return next(Object.assign(new Error("Choose a video file."), { statusCode: 400 }));
  return response.status(201).json({ url: `/uploads/videos/${request.file.filename}` });
});
router.post("/upload-thumbnail", upload.single("thumbnail"), (request, response, next) => {
  if (!request.file) return next(Object.assign(new Error("Choose a thumbnail image."), { statusCode: 400 }));
  return response.status(201).json({ url: `/uploads/videos/${request.file.filename}` });
});
router.post("/", createVideoController);
router.put("/:id", updateVideoController);
router.delete("/:id", deleteVideoController);

export default router;
