import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { Request } from "express";
import multer from "multer";
import { UploadError } from "./errors.ts";

export const uploadsDir = path.resolve(process.cwd(), "uploads");

fs.mkdirSync(uploadsDir, { recursive: true });

const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

export const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new UploadError("Only JPEG, PNG, WebP and GIF images are allowed"));
    }
  },
});

/// accepts frontImage and backImage (one file each)
export const cardImages = upload.fields([
  { name: "frontImage", maxCount: 1 },
  { name: "backImage", maxCount: 1 },
]);

type ImageField = "frontImage" | "backImage";

export function getUploadedFile(req: Request, field: ImageField) {
  const files = req.files as Record<string, Express.Multer.File[]> | undefined;
  return files?.[field]?.[0];
}

export function getUploadedFiles(req: Request) {
  const files: Express.Multer.File[] = [];

  const front = getUploadedFile(req, "frontImage");
  const back = getUploadedFile(req, "backImage");

  if (front) files.push(front);
  if (back) files.push(back);

  return files;
}

/// delete one stored image (ignore if it does not exist)
export async function deleteImage(filename: string | null | undefined) {
  if (!filename) return;

  try {
    await fs.promises.unlink(path.join(uploadsDir, path.basename(filename)));
  } catch {}
}

/// delete files multer already saved (used when the request fails)
export async function cleanupUploaded(files: Express.Multer.File[]) {
  await Promise.all(files.map((file) => deleteImage(file.filename)));
}
