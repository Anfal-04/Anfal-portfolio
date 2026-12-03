import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { storeUploadedFile, type UploadKind } from "@/lib/storage/media";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { logServer } from "@/lib/security/logger";

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;

  const limit = checkRateLimit("admin_upload", session.id, 30, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Please wait briefly." },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const kindRaw = String(formData.get("kind") || "image");
    const kind: UploadKind =
      kindRaw === "video" || kindRaw === "document" ? kindRaw : "image";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
    }

    const stored = await storeUploadedFile(file, kind);
    return NextResponse.json({ file: stored }, { status: 201 });
  } catch (error) {
    logServer("warn", { event: "admin_upload_rejected", error });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Upload failed." },
      { status: 400 }
    );
  }
}
