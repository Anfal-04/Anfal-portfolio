import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const repo = getRepository();
  const projects = await repo.listProjects(false);
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.toLowerCase().trim();
  const q = searchParams.get("q")?.toLowerCase().trim();
  const featured = searchParams.get("featured");

  const filtered = projects.filter((p) => {
    if (featured === "true" && !p.featured) return false;
    if (category && category !== "all" && p.category?.slug !== category) {
      return false;
    }
    if (q) {
      const hay = `${p.title} ${p.summary} ${p.tech_stack.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ projects: filtered });
}
