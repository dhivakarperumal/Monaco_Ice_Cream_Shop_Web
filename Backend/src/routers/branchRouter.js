import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAdmin } from "../middleware/requireAdmin.js";
import { branchUploadDirectory } from "../modules/branchService.js";
import {
  approveBranchController,
  createBranchController,
  deleteBranchController,
  getBranchController,
  listBranchController,
  rejectBranchController,
  updateBranchController,
  updateBranchStatusController,
  validateBranchId,
} from "../controllers/branchController.js";

const branchRouter = Router();
fs.mkdirSync(branchUploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, branchUploadDirectory),
    filename: (_request, file, callback) => {
      callback(null, `tmp-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10, fieldSize: 4 * 1024 * 1024 },
});

function parseBranchMultipart(request, response, next) {
  upload.single("profilePhoto")(request, response, (error) => {
    if (error) return next(error);
    try {
      if (typeof request.body.payload === "string") {
        request.branchPayload = JSON.parse(request.body.payload);
      } else {
        request.branchPayload = request.body;
      }
      return next();
    } catch {
      return next(Object.assign(new Error("Branch form data is invalid."), { statusCode: 400 }));
    }
  });
}

branchRouter.use(requireAdmin);
branchRouter.get("/", listBranchController);
branchRouter.get("/:id", validateBranchId, getBranchController);
branchRouter.post("/", parseBranchMultipart, createBranchController);
branchRouter.put("/:id", validateBranchId, parseBranchMultipart, updateBranchController);
branchRouter.patch("/:id/status", validateBranchId, updateBranchStatusController);
branchRouter.post("/:id/approve", validateBranchId, approveBranchController);
branchRouter.post("/:id/reject", validateBranchId, rejectBranchController);
branchRouter.delete("/:id", validateBranchId, deleteBranchController);

export default branchRouter;
