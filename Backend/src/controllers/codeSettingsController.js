import { getCodeSettings, updateCodeSettings } from "../modules/codeSettingsService.js";

function readAuditUser(request) {
  const userId = Number(request.user?.id);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw Object.assign(new Error("Authenticated user ID is invalid."), { statusCode: 401 });
  }
  const uuid = typeof request.user?.user_id === "string" ? request.user.user_id.trim() : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(uuid)) {
    throw Object.assign(new Error("Authenticated user UUID is invalid."), { statusCode: 401 });
  }
  return { ...request.user, id: userId, user_id: uuid };
}

export async function getCodeSettingsController(request, response, next) {
  try {
    const data = await getCodeSettings(request.query.scope, readAuditUser(request));
    return response.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateCodeSettingsController(request, response, next) {
  try {
    const data = await updateCodeSettings(request.query.scope, request.body, readAuditUser(request));
    return response.json(data);
  } catch (error) {
    return next(error);
  }
}
