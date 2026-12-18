import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { siteSettingsSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const settings = await getRepository().getSiteSettings();
  return NextResponse.json({
    settings,
    envStatus: {
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
      firebaseConfigured: Boolean(
        process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
      ),
      supabaseConfigured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
      ),
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
    },
  });
}

export async function PUT(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = siteSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await getRepository().updateSiteSettings({
    ...d,
    site_title: sanitizeText(d.site_title, 180),
    site_description: sanitizeText(d.site_description, 400),
    chatbot_name: sanitizeText(d.chatbot_name, 100),
    chatbot_welcome_message: sanitizeText(d.chatbot_welcome_message, 1000),
    chatbot_system_prompt: sanitizeText(d.chatbot_system_prompt, 6000),
    og_image_url: d.og_image_url ?? null,
    twitter_handle: d.twitter_handle ?? null,
  });

  revalidatePortfolioPaths();
  return NextResponse.json({ settings: updated });
}
