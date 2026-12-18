import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getAdminBucket, isFirebaseConfigured } from "@/lib/firebase/admin";
import {
  getSupabaseServiceClient,
  isSupabaseConfigured,
} from "@/lib/db/supabase-client";

const FIREBASE_UPLOAD_PREFIX = "portfolio/";

// Vercel serverless functions reject request bodies above 4.5 MB.
const VERCEL_BODY_LIMIT = 4 * 1024 * 1024;

export type UploadKind = "image" | "video" | "document";

const MAX_BYTES: Record<UploadKind, number> = {
  image: 10 * 1024 * 1024, // 10 MB
  video: 50 * 1024 * 1024, // 50 MB
  document: 15 * 1024 * 1024, // 15 MB
};

const ALLOWED_MIMES: Record<UploadKind, Set<string>> = {
  image: new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  video: new Set(["video/mp4", "video/webm"]),
  document: new Set(["application/pdf", "text/plain", "text/markdown"]),
};

const EXT_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "text/markdown": ".md",
};

/**
 * Verifies file header magic bytes to prevent spoofed MIME uploads.
 */
function verifyMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 4) return false;
  switch (mime) {
    case "image/jpeg":
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case "image/png":
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case "image/gif":
      return buffer.subarray(0, 3).toString("ascii") === "GIF";
    case "image/webp":
      return (
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case "application/pdf":
      return buffer.subarray(0, 4).toString("ascii") === "%PDF";
    case "video/mp4":
      return buffer.subarray(4, 8).toString("ascii") === "ftyp";
    case "video/webm":
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    case "text/plain":
    case "text/markdown":
      return true;
    default:
      return false;
  }
}

export interface StoredFileResult {
  url: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storage: "supabase" | "local" | "firebase";
}

export async function storeUploadedFile(
  file: File,
  kind: UploadKind
): Promise<StoredFileResult> {
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED_MIMES[kind].has(mime)) {
    throw new Error(`Unsupported file type (${mime}) for ${kind} upload.`);
  }

  const maxBytes = process.env.VERCEL
    ? Math.min(MAX_BYTES[kind], VERCEL_BODY_LIMIT)
    : MAX_BYTES[kind];
  if (file.size > maxBytes) {
    throw new Error(
      `File exceeds maximum size limit (${Math.round((maxBytes / 1024 / 1024) * 10) / 10} MB).`
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!verifyMagicBytes(buffer, mime)) {
    throw new Error("File content does not match its declared file type.");
  }

  const safeBase = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .slice(0, 48) || kind;
  const ext = EXT_MAP[mime] || "";
  const uniqueName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${safeBase}${ext}`;

  if (isFirebaseConfigured()) {
    const bucket = getAdminBucket();
    const objectPath = `${FIREBASE_UPLOAD_PREFIX}${kind}s/${uniqueName}`;
    const downloadToken = crypto.randomUUID();
    await bucket.file(objectPath).save(buffer, {
      resumable: false,
      contentType: mime,
      metadata: {
        cacheControl: "public, max-age=31536000, immutable",
        metadata: { firebaseStorageDownloadTokens: downloadToken },
      },
    });
    return {
      url: `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(objectPath)}?alt=media&token=${downloadToken}`,
      filename: file.name,
      mimeType: mime,
      sizeBytes: buffer.length,
      storage: "firebase",
    };
  }

  if (isSupabaseConfigured()) {
    const supabase = getSupabaseServiceClient();
    const bucket =
      kind === "document" ? "portfolio-documents" : "portfolio-media";
    const storagePath = `${kind}s/${uniqueName}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(storagePath, buffer, {
        contentType: mime,
        upsert: false,
      });
    if (error) {
      throw new Error(`Supabase Storage upload failed: ${error.message}`);
    }
    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);
    return {
      url: data.publicUrl,
      filename: file.name,
      mimeType: mime,
      sizeBytes: buffer.length,
      storage: "supabase",
    };
  }

  if (process.env.VERCEL) {
    throw new Error(
      "Configure Supabase Storage environment variables (NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY) in Vercel to persist uploaded files."
    );
  }

  // Local persistent uploads directory
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  const targetPath = path.join(uploadDir, uniqueName);
  await fs.writeFile(targetPath, buffer);

  return {
    url: `/uploads/${uniqueName}`,
    filename: file.name,
    mimeType: mime,
    sizeBytes: buffer.length,
    storage: "local",
  };
}

/**
 * Deletes a previously uploaded Firebase Storage object by its public URL.
 * Only objects under the portfolio upload prefix in our own bucket can be
 * removed, so this can never delete arbitrary files.
 */
export async function deleteStoredFile(url: string): Promise<boolean> {
  if (!isFirebaseConfigured()) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.hostname !== "firebasestorage.googleapis.com") return false;
  const match = parsed.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
  if (!match) return false;
  const bucket = getAdminBucket();
  const objectPath = decodeURIComponent(match[2]);
  if (match[1] !== bucket.name || !objectPath.startsWith(FIREBASE_UPLOAD_PREFIX)) return false;
  if (objectPath.includes("..")) return false;
  await bucket.file(objectPath).delete({ ignoreNotFound: true });
  return true;
}
