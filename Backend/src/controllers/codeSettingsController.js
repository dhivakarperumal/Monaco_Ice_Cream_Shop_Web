import { getCodeSettings, updateCodeSettings } from "../modules/codeSettingsService.js";

export async function getCodeSettingsController(request, response, next) {
  try {
    const data = await getCodeSettings(request.query.scope, request.user);
    return response.json(data);
  } catch (error) {
    return next(error);
  }
}

export async function updateCodeSettingsController(request, response, next) {
  try {
    const data = await updateCodeSettings(request.query.scope, request.body, request.user);
    return response.json(data);
  } catch (error) {
    return next(error);
  }
}
