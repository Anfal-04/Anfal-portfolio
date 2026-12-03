import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp, sanitizeText } from "@/lib/security/sanitize";

export const dynamic = "force-dynamic";

const commentSchema = z.object({
  author_name: z.string().trim().min(2, "Name is required").max(80),
  content: z.string().trim().min(2, "Comment cannot be empty").max(1000),
});

interface CommentRecord {
  id: string;
  author_name: string;
  content: string;
  is_owner: boolean;
  created_at: string;
}

function openCommentsDb(): DatabaseSync {
  const dbPath = path.join(process.cwd(), "data", "portfolio.db");
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS portfolio_comments (
      id TEXT PRIMARY KEY,
      author_name TEXT NOT NULL,
      content TEXT NOT NULL,
      is_owner INTEGER NOT NULL DEFAULT 0,
      ip_hash TEXT,
      created_at TEXT NOT NULL
    );
  `);

  const count = (
    db.prepare("SELECT COUNT(*) as c FROM portfolio_comments").get() as {
      c: number;
    }
  ).c;

  if (count === 0) {
    db.prepare(
      `INSERT INTO portfolio_comments (id, author_name, content, is_owner, ip_hash, created_at)
       VALUES (?, ?, ?, 1, NULL, ?)`
    ).run(
      crypto.randomUUID(),
      "Muhammad Anfal",
      "Hi! Welcome to my AI/ML portfolio website. Feel free to leave a comment or connect with me!",
      new Date().toISOString()
    );
  }
  return db;
}

export async function GET() {
  try {
    const db = openCommentsDb();
    const rows = db
      .prepare(
        "SELECT id, author_name, content, is_owner, created_at FROM portfolio_comments ORDER BY created_at DESC LIMIT 40"
      )
      .all() as Array<Record<string, unknown>>;
    db.close();

    const comments: CommentRecord[] = rows.map((r) => ({
      id: String(r.id),
      author_name: String(r.author_name),
      content: String(r.content),
      is_owner: Boolean(r.is_owner),
      created_at: String(r.created_at),
    }));

    return NextResponse.json({ comments });
  } catch {
    return NextResponse.json({ comments: [] });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ipHash = hashIp(getClientIp(request));
    const rate = checkRateLimit("guestbook_comment", ipHash, 5, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Please wait ${rate.resetAfterSeconds}s before posting again.` },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide both your name and a comment." },
        { status: 400 }
      );
    }

    const db = openCommentsDb();
    const record: CommentRecord = {
      id: crypto.randomUUID(),
      author_name: sanitizeText(parsed.data.author_name, 80),
      content: sanitizeText(parsed.data.content, 1000),
      is_owner: false,
      created_at: new Date().toISOString(),
    };

    db.prepare(
      `INSERT INTO portfolio_comments (id, author_name, content, is_owner, ip_hash, created_at)
       VALUES (?, ?, ?, 0, ?, ?)`
    ).run(record.id, record.author_name, record.content, ipHash, record.created_at);
    db.close();

    return NextResponse.json({ comment: record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save comment." },
      { status: 500 }
    );
  }
}
