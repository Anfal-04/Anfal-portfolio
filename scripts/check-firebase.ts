/**
 * Read-only connectivity check. Usage: npx tsx scripts/check-firebase.ts
 * Verifies the Admin credentials work and shows how many docs each collection has.
 * (Seeding happens automatically on first server request and never overwrites.)
 */
import { getAdminFirestore, getAdminAuth, isFirebaseConfigured } from "../src/lib/firebase/admin";

async function main() {
  if (!isFirebaseConfigured()) {
    console.error("Missing FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY");
    process.exit(1);
  }
  const db = getAdminFirestore();
  for (const c of ["profile", "projects", "skills", "experience", "education", "contact_messages"]) {
    const s = await db.collection(c).limit(500).get();
    console.log(`${c}: ${s.size}`);
  }
  const email = (process.env.ADMIN_EMAILS || process.env.INITIAL_ADMIN_EMAIL || "").split(",")[0]?.trim();
  if (email) {
    try {
      await getAdminAuth().getUserByEmail(email);
      console.log(`Auth user exists for ${email}`);
    } catch {
      console.error(`NO Firebase Auth user for ${email} — create it in Console > Authentication.`);
    }
  }
}
main().catch((e) => { console.error(e.message); process.exit(1); });
