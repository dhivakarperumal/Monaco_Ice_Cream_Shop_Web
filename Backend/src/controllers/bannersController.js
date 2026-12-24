import {
  createBanner,
  deleteBanner,
  getBanner,
  listBanners,
  updateBanner,
} from "../modules/bannersService.js";

function auditUser(request) {
  const id = Number(request.user?.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Authenticated user ID is invalid."), { statusCode: 401 });
  }
  return { ...request.user, id };
}

function readId(request) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw Object.assign(new Error("Banner ID is invalid."), { statusCode: 400 });
  }
  return id;
}

export async function listManagedBannersController(request, response, next) {
  try { return response.json(await listBanners(true)); } catch (error) { return next(error); }
}

export async function listPublicBannersController(request, response, next) {
  try { return response.json(await listBanners(false)); } catch (error) { return next(error); }
}

export async function getBannerController(request, response, next) {
  try {
    const banner = await getBanner(readId(request));
    if (!banner) return response.status(404).json({ message: "Banner not found." });
    return response.json(banner);
  } catch (error) { return next(error); }
}

export async function createBannerController(request, response, next) {
  try { return response.status(201).json(await createBanner(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function updateBannerController(request, response, next) {
  try { return response.json(await updateBanner(readId(request), request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function deleteBannerController(request, response, next) {
  try { await deleteBanner(readId(request)); return response.json({ message: "Banner deleted successfully." }); } catch (error) { return next(error); }
}
