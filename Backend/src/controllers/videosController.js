import {
  createVideo,
  deleteVideo,
  getVideo,
  listVideos,
  updateVideo,
} from "../modules/videosService.js";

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
    throw Object.assign(new Error("Video ID is invalid."), { statusCode: 400 });
  }
  return id;
}

export async function listVideosController(request, response, next) {
  try { return response.json(await listVideos()); } catch (error) { return next(error); }
}

export async function getVideoController(request, response, next) {
  try {
    const video = await getVideo(readId(request));
    if (!video) return response.status(404).json({ message: "Video not found." });
    return response.json(video);
  } catch (error) { return next(error); }
}

export async function createVideoController(request, response, next) {
  try { return response.status(201).json(await createVideo(request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function updateVideoController(request, response, next) {
  try { return response.json(await updateVideo(readId(request), request.body, auditUser(request))); } catch (error) { return next(error); }
}

export async function deleteVideoController(request, response, next) {
  try { await deleteVideo(readId(request)); return response.json({ message: "Video deleted successfully." }); } catch (error) { return next(error); }
}
