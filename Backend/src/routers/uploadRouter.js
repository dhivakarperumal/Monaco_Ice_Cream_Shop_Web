import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { uploadProfileImageController } from "../controllers/userController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { profileUploadDirectory } from "../modules/userService.js";

const uploadRouter = Router();
const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp"]);

fs.mkdirSync(profileUploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_request, _file, callback) => callback(null, profileUploadDirectory),
    filename: (_request, file, callback) => {
      callback(null, `tmp-${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedMimeTypes.has(file.mimetype) || !allowedExtensions.has(extension)) {
      return callback(Object.assign(
        new Error("Choose a JPG, PNG, or WEBP image."),
        { statusCode: 400 },
      ));
    }
    return callback(null, true);
  },
});

async function removeTemporaryImage(file) {
  if (!file) return;
  try {
    await fs.promises.unlink(path.join(profileUploadDirectory, path.basename(file.filename)));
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

function handleProfileImageUpload(request, response, next) {
  upload.single("image")(request, response, (error) => {
    if (error) {
      if (error.name === "MulterError") {
        const message = error.code === "LIMIT_FILE_SIZE"
          ? "Profile images must be 2 MB or smaller."
          : "Only one profile image can be uploaded at a time.";
        return next(Object.assign(new Error(message), { statusCode: 400 }));
      }
      return next(error);
    }

    validateImage(request.file)
      .then(() => next())
      .catch(async (validationError) => {
        await removeTemporaryImage(request.file);
        return next(validationError);
      });
  });
}

uploadRouter.post("/profile-image", requireAuth, handleProfileImageUpload, uploadProfileImageController);

export default uploadRouter;
