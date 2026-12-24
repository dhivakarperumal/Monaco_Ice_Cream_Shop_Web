import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDatabase } from "./src/config/db.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { initializeAuthSchema } from "./src/modules/authService.js";
import { initializeBranchSchema } from "./src/modules/branchService.js";
import { initializeCategorySchema } from "./src/modules/categoryService.js";
import { initializeCodeSettingsSchema } from "./src/modules/codeSettingsService.js";
import { initializeSettingsSchema } from "./src/modules/settingsService.js";
import { initializeProductSchema } from "./src/modules/productService.js";
import { initializeUserSchema } from "./src/modules/userService.js";
import authRouter from "./src/routers/authRouter.js";
import branchRouter from "./src/routers/branchRouter.js";
import categoryRouter from "./src/routers/categoryRouter.js";
import codeSettingsRouter from "./src/routers/codeSettingsRouter.js";
import productRouter from "./src/routers/productRouter.js";
import uploadRouter from "./src/routers/uploadRouter.js";
import userRouter from "./src/routers/userRouter.js";
import settingsRouter from "./src/routers/settingsRouter.js";
import bannersRouter from "./src/routers/bannersRouter.js";
import { initializeBannersSchema } from "./src/modules/bannersService.js";
import videosRouter from "./src/routers/videosRouter.js";
import { initializeVideosSchema } from "./src/modules/videosService.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 5000;
const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use("/uploads", express.static(path.join(currentDirectory, "uploads")));

app.use("/api/auth", authRouter);
app.use("/api/branches", branchRouter);
app.use("/api/super-admin/gold-shops", branchRouter);
app.use("/api/users", userRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/code-settings", codeSettingsRouter);
app.use("/api/categories", categoryRouter);
app.use("/api/products", productRouter);
app.use("/api", settingsRouter);
app.use("/api/banners", bannersRouter);
app.use("/api/videos", videosRouter);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found." });
});

app.use(errorHandler);

if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
  throw new Error("JWT_SECRET must be configured with at least 32 bytes");
}

await connectDatabase();
await initializeAuthSchema();
await initializeBranchSchema();
await initializeUserSchema();
await initializeCodeSettingsSchema();
await initializeProductSchema();
await initializeCategorySchema();
await initializeSettingsSchema();
await initializeBannersSchema();
await initializeVideosSchema();

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
