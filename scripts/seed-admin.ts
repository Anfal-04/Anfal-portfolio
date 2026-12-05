/**
 * Admin & Portfolio Bootstrap Utility
 * ---------------------------------------------------------------------------
 * Usage:
 *   npm run db:seed
 *
 * - In Supabase mode (when NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
 *   are configured), creates or locates the Supabase Auth user, upserts a
 *   matching super_admin record in public.admin_users, and non-destructively
 *   imports existing portfolio content from seed-data.ts if tables are empty
 *   or still contain placeholder data.
 * - In Local SQLite mode, initializes ./data/portfolio.db and ensures the
 *   initial super_admin and portfolio records exist.
 */
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { LocalSqliteRepository } from "../src/lib/db/local-sqlite";
import {
  SEED_ACHIEVEMENTS,
  SEED_CATEGORIES,
  SEED_EDUCATION,
  SEED_EXPERIENCE,
  SEED_PROFILE,
  SEED_PROJECTS,
  SEED_SETTINGS,
  SEED_SKILLS,
  SEED_SOCIAL_LINKS,
} from "../src/lib/db/seed-data";

async function syncPortfolioToSupabase(supabase: SupabaseClient) {
  const { data: existingProfile } = await supabase
    .from("profile")
    .select("id, full_name")
    .limit(1)
    .maybeSingle();

  const isEmptyOrPlaceholder =
    !existingProfile || existingProfile.full_name === "Alexander Vance";

  if (!isEmptyOrPlaceholder) {
    console.log(
      `[seed-admin] Existing Supabase profile detected ("${existingProfile.full_name}"); preserving custom content.`
    );
    return;
  }

  console.log(
    "[seed-admin] Importing existing portfolio content into Supabase..."
  );

  await supabase.from("profile").upsert(SEED_PROFILE, { onConflict: "id" });
  await supabase
    .from("site_settings")
    .upsert(SEED_SETTINGS, { onConflict: "id" });

  // Remove placeholder rows if present before importing real categories/links
  if (existingProfile?.full_name === "Alexander Vance") {
    await supabase
      .from("social_links")
      .delete()
      .ilike("url", "%neuralfolio-placeholder%");
  }

  for (const cat of SEED_CATEGORIES) {
    await supabase
      .from("project_categories")
      .upsert(cat, { onConflict: "slug" });
  }

  for (const proj of SEED_PROJECTS) {
    const { category: _cat, ...row } = proj;
    void _cat;
    await supabase.from("projects").upsert(row, { onConflict: "slug" });
  }

  for (const skill of SEED_SKILLS) {
    await supabase
      .from("skills")
      .upsert(skill, { onConflict: "id" });
  }

  for (const exp of SEED_EXPERIENCE) {
    await supabase.from("experience").upsert(exp, { onConflict: "id" });
  }

  for (const edu of SEED_EDUCATION) {
    await supabase.from("education").upsert(edu, { onConflict: "id" });
  }

  for (const ach of SEED_ACHIEVEMENTS) {
    await supabase.from("achievements").upsert(ach, { onConflict: "id" });
  }

  for (const link of SEED_SOCIAL_LINKS) {
    await supabase.from("social_links").upsert(link, { onConflict: "id" });
  }

  console.log("[seed-admin] Portfolio content imported into Supabase cleanly.");
}

async function main() {
  const email = (
    process.env.INITIAL_ADMIN_EMAIL || "alianfal955@gmail.com"
  ).toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  if (!password) {
    throw new Error("Set INITIAL_ADMIN_PASSWORD before running the seed script.");
  }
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
        full_name: SEED_PROFILE.full_name,
        role: "super_admin",
        is_active: true,
      },
      { onConflict: "email" }
    );
    if (upsertErr) {
      throw new Error(`Failed upserting admin_users: ${upsertErr.message}`);
    }
    console.log(`[seed-admin] Linked super_admin in public.admin_users for ${email}`);

    await syncPortfolioToSupabase(supabase);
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
