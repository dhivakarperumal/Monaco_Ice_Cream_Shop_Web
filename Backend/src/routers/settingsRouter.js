import { Router } from "express";
import { requireAdmin } from "../middleware/requireAdmin.js";
import {
  getReceiptSettingsController,
  updateReceiptSettingsController,
  getGstSettingsController,
  updateGstSettingsController,
  listCouponsController,
  createCouponController,
  updateCouponController,
  deleteCouponController,
  listOffersController,
  createOfferController,
  updateOfferController,
  updateOfferHeaderController,
  deleteOfferController,
} from "../controllers/settingsController.js";

const settingsRouter = Router();

settingsRouter.use(requireAdmin);
settingsRouter.get("/receipt-settings", getReceiptSettingsController);
settingsRouter.put("/receipt-settings", updateReceiptSettingsController);
settingsRouter.get("/gst-settings", getGstSettingsController);
settingsRouter.put("/gst-settings", updateGstSettingsController);
settingsRouter.get("/coupons", listCouponsController);
settingsRouter.post("/coupons", createCouponController);
settingsRouter.put("/coupons/:id", updateCouponController);
settingsRouter.delete("/coupons/:id", deleteCouponController);
settingsRouter.get("/offers/admin", listOffersController);
settingsRouter.post("/offers", createOfferController);
settingsRouter.put("/offers/:id", updateOfferController);
settingsRouter.patch("/offers/:id/header", updateOfferHeaderController);
settingsRouter.delete("/offers/:id", deleteOfferController);

export default settingsRouter;
