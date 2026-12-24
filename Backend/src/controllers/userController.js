import {
  getUserProfile,
  removeUserProfileImage,
  updateUserNotificationPreferences,
  updateUserPassword,
  updateUserProfile,
  updateUserProfileImage,
} from "../modules/userService.js";

export async function getMeController(request, response, next) {
  try {
    const user = await getUserProfile(request.user.id);
    return response.json({ user });
  } catch (error) {
    return next(error);
  }
}

export async function updateMeController(request, response, next) {
  try {
    const user = await updateUserProfile(request.user.id, request.body);
    return response.json({ message: "Profile updated.", user });
  } catch (error) {
    return next(error);
  }
}

export async function updatePasswordController(request, response, next) {
  try {
    await updateUserPassword(request.user.id, request.body);
    return response.json({ message: "Password updated." });
  } catch (error) {
    return next(error);
  }
}

export async function updateNotificationsController(request, response, next) {
  try {
    const user = await updateUserNotificationPreferences(request.user.id, request.body);
    return response.json({ message: "Notification preference saved.", user });
  } catch (error) {
    return next(error);
  }
}

export async function uploadProfileImageController(request, response, next) {
  try {
    const user = await updateUserProfileImage(request.user.id, request.file);
    return response.json({ message: "Profile photo updated.", user });
  } catch (error) {
    return next(error);
  }
}

export async function deleteProfilePhotoController(request, response, next) {
  try {
    const user = await removeUserProfileImage(request.user.id);
    return response.json({ message: "Profile photo removed.", user });
  } catch (error) {
    return next(error);
  }
}
