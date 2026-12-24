import { Router } from "express";
import {
  getCodeSettingsController,
  updateCodeSettingsController,
} from "../controllers/codeSettingsController.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const codeSettingsRouter = Router();

codeSettingsRouter.use(requireAdmin);
codeSettingsRouter.get("/", getCodeSettingsController);
codeSettingsRouter.put("/", updateCodeSettingsController);

export default codeSettingsRouter;
