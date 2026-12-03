/**
 * Admin Bootstrap Utility
 * ---------------------------------------------------------------------------
 * Usage:
 *   npm run db:seed
 *
 * - In Supabase mode (when NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
 *   are configured), creates or locates the Supabase Auth user and upserts a
 *   matching super_admin record in public.admin_users.
 * - In Local SQLite mode, initializes ./data/portfolio.db and ensures the
 *   initial super_admin exists with a scrypt-hashed password.
 */
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { LocalSqliteRepository } from "../src/lib/db/local-sqlite";

async function main() {
  const email = (
    process.env.INITIAL_ADMIN_EMAIL || "admin@neuralfolio.dev"
  ).toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD || "ChangeMeNow!2026";
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && serviceKey && process.env.DATABASE_PROVIDER !== "local") {
    console.log("[seed-admin] Connecting to Supabase...");
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: existingList } = await supabase.auth.admin.listUsers();
    let authUser = existingList?.users.find(
      (u) => u.email?.toLowerCase() === email
    );

    if (!authUser) {
      const { data: created, error } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (error || !created.user) {
        throw new Error(`Failed creating Supabase auth user: ${error?.message}`);
      }
      authUser = created.user;
      console.log(`[seed-admin] Created Supabase Auth user: ${email}`);
    } else {
      console.log(`[seed-admin] Found existing Supabase Auth user: ${email}`);
    }

    const { error: upsertErr } = await supabase.from("admin_users").upsert(
      {
        id: crypto.randomUUID(),
        auth_user_id: authUser.id,
        email,
        full_name: "Portfolio Administrator",
        role: "super_admin",
        is_active: true,
      },
      { onConflict: "email" }
    );
    if (upsertErr) {
      throw new Error(`Failed upserting admin_users: ${upsertErr.message}`);
    }
    console.log(`[seed-admin] Linked super_admin in public.admin_users for ${email}`);
    return;
  }

  console.log("[seed-admin] Initializing local SQLite repository...");
  const repo = new LocalSqliteRepository();
  const admin = await repo.findAdminByEmail(email);
  if (admin) {
    console.log(
      `[seed-admin] Local SQLite super_admin ready: ${admin.email} (role: ${admin.role})`
    );
  }
}

main().catch((err) => {
  console.error("[seed-admin] Error:", err);
  process.exit(1);
});
