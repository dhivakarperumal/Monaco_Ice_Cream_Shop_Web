import {
  getReceiptSettingsService,
  updateReceiptSettingsService,
  getGstSettingsService,
  updateGstSettingsService,
  listCouponsService,
  createCouponService,
  updateCouponService,
  deleteCouponService,
  listOffersService,
  createOfferService,
  updateOfferService,
  updateOfferHeaderService,
  deleteOfferService,
} from "../modules/settingsService.js";

function auditUser(request) {
  const id = Number(request.user?.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Authenticated user ID is invalid."), { statusCode: 401 });
  }
  return id;
}

function idParam(request) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("ID is invalid."), { statusCode: 400 });
  }
  return id;
}

export async function getReceiptSettingsController(request, response, next) {
  try { return response.json(await getReceiptSettingsService()); } catch (error) { return next(error); }
}

export async function updateReceiptSettingsController(request, response, next) {
  try { return response.json(await updateReceiptSettingsService(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function getGstSettingsController(request, response, next) {
  try { return response.json(await getGstSettingsService()); } catch (error) { return next(error); }
}

export async function updateGstSettingsController(request, response, next) {
  try { return response.json(await updateGstSettingsService(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function listCouponsController(request, response, next) {
  try { return response.json(await listCouponsService()); } catch (error) { return next(error); }
}

export async function createCouponController(request, response, next) {
  try { return response.status(201).json(await createCouponService(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function updateCouponController(request, response, next) {
  try { return response.json(await updateCouponService(idParam(request), request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function deleteCouponController(request, response, next) {
  try { await deleteCouponService(idParam(request)); return response.json({ message: "Coupon deleted successfully." }); } catch (error) { return next(error); }
}

export async function listOffersController(request, response, next) {
  try { return response.json({ offers: await listOffersService() }); } catch (error) { return next(error); }
}

export async function createOfferController(request, response, next) {
  try { return response.status(201).json(await createOfferService(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function updateOfferController(request, response, next) {
  try { return response.json(await updateOfferService(idParam(request), request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function updateOfferHeaderController(request, response, next) {
  try { return response.json(await updateOfferHeaderService(idParam(request), request.body?.show_in_header, auditUser(request))); } catch (error) { return next(error); }
}

export async function deleteOfferController(request, response, next) {
  try { await deleteOfferService(idParam(request)); return response.json({ message: "Offer deleted successfully." }); } catch (error) { return next(error); }
}
