import { getCodeSettings, updateCodeSettings } from "../modules/codeSettingsService.js";

function readAuditUser(request) {
  const userId = Number(request.user?.id);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw Object.assign(new Error("Authenticated user ID is invalid."), { statusCode: 401 });
  }
  return { ...request.user, id: userId, user_id: userId };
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
