import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

/**
 * Server-only Firebase Admin SDK bootstrap.
 * Credentials come exclusively from server-side environment variables and are
 * never exposed to the browser.
 */
export function isFirebaseConfigured(): boolean {
  if ((process.env.DATABASE_PROVIDER || "auto") === "local") return false;
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim()
  );
}

function normalizePrivateKey(raw: string): string {
  // Vercel/.env store the key with literal "\n" sequences and sometimes quotes.
  return raw.trim().replace(/^"|"$/g, "").replace(/\\n/g, "\n");
}

function getApp(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase Admin credentials are not configured.");
  }
  return initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID!.trim(),
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL!.trim(),
      privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY!),
    }),
    storageBucket:
      process.env.FIREBASE_STORAGE_BUCKET?.trim() ||
      `${process.env.FIREBASE_PROJECT_ID!.trim()}.firebasestorage.app`,
  });
}

let firestoreInstance: Firestore | null = null;

export function getAdminFirestore(): Firestore {
  if (firestoreInstance) return firestoreInstance;
  const db = getFirestore(getApp());
  try {
    db.settings({ ignoreUndefinedProperties: true });
  } catch {
    // settings() may only be called once per instance (hot reload)
  }
  firestoreInstance = db;
  return db;
}

export function getAdminAuth() {
  return getAuth(getApp());
}

export function getAdminBucket() {
  return getStorage(getApp()).bucket();
}
