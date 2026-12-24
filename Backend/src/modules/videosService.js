import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabase } from "../config/db.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
export const videoUploadDirectory = path.resolve(currentDirectory, "../../uploads/videos");

function videoError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode });
}

async function generateVideoCode(connection, id) {
  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const code = `VID${String(Number(id) + attempt).padStart(3, "0")}`;
    const [rows] = await connection.execute(
      "SELECT id FROM videos WHERE VideoId = ? AND id <> ? LIMIT 1",
      [code, id],
    );
    if (!rows.length) return code;
  }
  throw videoError(500, "Could not generate a unique video code.");
}

export async function initializeVideosSchema() {
  const database = getDatabase();
  await database.query(`
    CREATE TABLE IF NOT EXISTS videos (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      VideoId VARCHAR(50) NOT NULL,
      title VARCHAR(180) NOT NULL,
      video_url VARCHAR(500) NOT NULL,
      thumbnail VARCHAR(500) NULL,
      type ENUM('youtube','uploaded') NOT NULL DEFAULT 'youtube',
      active TINYINT(1) NOT NULL DEFAULT 1,
      user_id CHAR(36) NULL,
      created_by BIGINT UNSIGNED NULL,
      updated_by BIGINT UNSIGNED NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_videos_code (VideoId)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
  await fs.mkdir(videoUploadDirectory, { recursive: true });
  const [missing] = await database.execute(
    "SELECT id FROM videos WHERE VideoId IS NULL OR VideoId = '' ORDER BY id",
  );
  for (const video of missing) {
    const code = await generateVideoCode(database, video.id);
    await database.execute("UPDATE videos SET VideoId = ? WHERE id = ?", [code, video.id]);
  }
}

export async function listVideos() {
  const [rows] = await getDatabase().execute(`
    SELECT v.*, cu.username AS created_by_name, uu.username AS updated_by_name
    FROM videos v
    LEFT JOIN users cu ON cu.id = v.created_by
    LEFT JOIN users uu ON uu.id = v.updated_by
    ORDER BY v.created_at DESC, v.id DESC
  `);
  return rows.map((row) => ({
    ...row,
    videoId: row.video_url,
  }));
}

export async function getVideo(id) {
  const [rows] = await getDatabase().execute("SELECT * FROM videos WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) return null;
  return { ...rows[0], videoId: rows[0].video_url };
}

function validateVideo(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw videoError(400, "A valid video payload is required.");
  }
  const title = String(body.title || "").trim();
  const videoId = String(body.videoId || body.video_id || "").trim();
  if (!title) throw videoError(400, "Video title is required.");
  if (!videoId) throw videoError(400, "Video URL or ID is required.");
  const type = body.type === "uploaded" ? "uploaded" : "youtube";
  return {
    title,
    videoId,
    thumbnail: String(body.thumbnail || "").trim(),
    type,
    active: Boolean(body.active),
  };
}

export async function createVideo(body, user) {
  const payload = validateVideo(body);
  const connection = await getDatabase().getConnection();
  try {
    await connection.beginTransaction();
    const temporaryCode = `TMP-${crypto.randomUUID()}`;
    const [result] = await connection.execute(
      `INSERT INTO videos
       (VideoId, title, video_url, thumbnail, type, active, user_id, created_by, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [temporaryCode, payload.title, payload.videoId, payload.thumbnail, payload.type,
        payload.active ? 1 : 0, body.user_id || user.user_id, user.id, user.id],
    );
    const code = await generateVideoCode(connection, result.insertId);
    await connection.execute("UPDATE videos SET VideoId = ? WHERE id = ?", [code, result.insertId]);
    await connection.commit();
    return getVideo(result.insertId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updateVideo(id, body, user) {
  const payload = validateVideo(body);
  const [result] = await getDatabase().execute(
    `UPDATE videos
     SET title = ?, video_url = ?, thumbnail = ?, type = ?, active = ?, user_id = ?, updated_by = ?
     WHERE id = ?`,
    [payload.title, payload.videoId, payload.thumbnail, payload.type,
      payload.active ? 1 : 0, body.user_id || user.user_id, user.id, id],
  );
  if (!result.affectedRows) throw videoError(404, "Video not found.");
  return getVideo(id);
}

export async function deleteVideo(id) {
  const video = await getVideo(id);
  if (!video) throw videoError(404, "Video not found.");
  await getDatabase().execute("DELETE FROM videos WHERE id = ?", [id]);
  for (const mediaPath of [video.video_url, video.thumbnail]) {
    if (!mediaPath?.startsWith("/uploads/videos/")) continue;
    try {
      await fs.unlink(path.join(videoUploadDirectory, path.basename(mediaPath)));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
