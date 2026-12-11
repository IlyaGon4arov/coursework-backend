import type { FilePurpose } from "../../db/schemas/index.js";

const MEGABYTE = 1024 * 1024;

const IMAGES = [".jpg", ".jpeg", ".png", ".webp"];
const DOCUMENTS = [".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt", ".svg", ".zip"];

export const MAX_FILE_SIZE = 25 * MEGABYTE;

export const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".txt": "text/plain",
  ".zip": "application/zip",
};

export const INLINE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const FILE_LIMITS: Record<FilePurpose, { extensions: string[]; maxSize: number }> = {
  avatar: { extensions: [".jpg", ".jpeg", ".png"], maxSize: 5 * MEGABYTE },
  portfolio: { extensions: IMAGES, maxSize: 10 * MEGABYTE },
  job_attachment: { extensions: [...IMAGES, ...DOCUMENTS], maxSize: MAX_FILE_SIZE },
  message: { extensions: [...IMAGES, ...DOCUMENTS], maxSize: MAX_FILE_SIZE },
};
