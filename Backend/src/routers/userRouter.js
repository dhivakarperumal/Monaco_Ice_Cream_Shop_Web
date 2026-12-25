import { Router } from "express";
import {
  deleteProfilePhotoController,
  getMeController,
  updateMeController,
  updateNotificationsController,
  updatePasswordController,
} from "../controllers/userController.js";
import { requireAuth } from "../middleware/requireAuth.js";

const userRouter = Router();

userRouter.use(requireAuth);
userRouter.get("/me", getMeController);
userRouter.put("/me", updateMeController);
userRouter.put("/me/password", updatePasswordController);
userRouter.put("/me/notifications", updateNotificationsController);
userRouter.delete("/me/photo", deleteProfilePhotoController);

export default userRouter;
