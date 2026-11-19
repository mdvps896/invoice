// Local image storage: files are saved on this machine's disk (no external service).
// Folder: ./uploads  (change with the UPLOAD_DIR env variable). Files are served by /api/uploads/<name>.
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(process.cwd(), "uploads");

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const EXT_BY_MIME = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

// Only names we generate ourselves are ever read / deleted (blocks path traversal)
export const SAFE_NAME = /^[a-f0-9-]{36}\.(png|jpg|webp|gif)$/;

export const MIME_BY_EXT = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

/** Saves a base64 data URL to disk. Returns { url, public_id } where public_id is the file name. */
export async function saveImage(dataUrl) {
  const match = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(dataUrl || "");
  if (!match) throw new Error("Invalid image data");

  const ext = EXT_BY_MIME[match[1].toLowerCase()];
  if (!ext) throw new Error("Only PNG, JPG, WEBP or GIF images are allowed");

  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > MAX_BYTES) {
    throw new Error("Image must be smaller than 5 MB");
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { url: `/api/uploads/${name}`, public_id: name };
}

/** Saves raw bytes (used when importing old images). */
export async function saveImageBuffer(buffer, ext) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, name), buffer);
  return { url: `/api/uploads/${name}`, public_id: name };
}

/** Deletes a previously saved image. Ignores anything that is not one of our own files. */
export async function deleteImage(name) {
  if (!name || !SAFE_NAME.test(name)) return;
  await fs.rm(path.join(UPLOAD_DIR, name), { force: true });
}

export async function readImage(name) {
  if (!SAFE_NAME.test(name)) return null;
  try {
    return await fs.readFile(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}
