import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDatabase } from "./src/config/db.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import { initializeAuthSchema } from "./src/modules/authService.js";
import authRouter from "./src/routers/authRouter.js";

const app = express();
const port = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: "10kb" }));

app.use("/api/auth", authRouter);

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

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
