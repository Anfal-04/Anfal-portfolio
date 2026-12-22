import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp, sanitizeText } from "@/lib/security/sanitize";
import { isFirebaseConfigured, getAdminFirestore } from "@/lib/firebase/admin";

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

const DEFAULT_COMMENT: CommentRecord = {
  id: "welcome-anfal-comment",
  author_name: "Muhammad Anfal",
  content:
    "Hi! Welcome to my AI/ML portfolio website. Feel free to leave a comment or connect with me!",
  is_owner: true,
  created_at: new Date().toISOString(),
};

const globalForComments = globalThis as unknown as {
  __portfolioMemoryComments?: CommentRecord[];
};

function getMemoryComments(): CommentRecord[] {
  if (!globalForComments.__portfolioMemoryComments) {
    globalForComments.__portfolioMemoryComments = [{ ...DEFAULT_COMMENT }];
  }
  return globalForComments.__portfolioMemoryComments;
}

interface SqliteDbLike {
  exec(sql: string): void;
  prepare(sql: string): {
    get(...args: unknown[]): unknown;
    all(...args: unknown[]): unknown[];
    run(...args: unknown[]): unknown;
  };
  close?: () => void;
}

function tryOpenCommentsSqlite(): SqliteDbLike | null {
  try {
    const proc = process as unknown as {
      getBuiltinModule?: (id: string) => unknown;
    };
    const mod = proc.getBuiltinModule?.("node:sqlite") as
      | { DatabaseSync?: new (p: string) => SqliteDbLike }
      | undefined;
    if (!mod?.DatabaseSync) return null;

    const dbPath = process.env.VERCEL
      ? path.join(os.tmpdir(), "portfolio.db")
      : path.join(process.cwd(), "data", "portfolio.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });

    const db = new mod.DatabaseSync(dbPath);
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
        DEFAULT_COMMENT.author_name,
        DEFAULT_COMMENT.content,
        new Date().toISOString()
      );
    }

    return db;
  } catch {
    return null;
  }
}

export async function GET() {
  // In production, comments must use the same persistent Firestore backend as
  // the rest of the portfolio. Vercel's local filesystem is ephemeral.
  if (isFirebaseConfigured()) {
    try {
      const snapshot = await getAdminFirestore()
        .collection("portfolio_comments")
        .orderBy("created_at", "desc")
        .limit(40)
        .get();
      const comments: CommentRecord[] = snapshot.docs.map((doc) => {
        const data = doc.data() ?? {};
        return {
          id: doc.id,
          author_name: String(data.author_name ?? ""),
          content: String(data.content ?? ""),
          is_owner: Boolean(data.is_owner),
          created_at: String(data.created_at ?? ""),
        };
      });
      return NextResponse.json({ comments });
    } catch {
      return NextResponse.json(
        { error: "Could not load comments from the database." },
        { status: 500 }
      );
    }
  }

  const db = tryOpenCommentsSqlite();
  if (!db) {
    return NextResponse.json({ comments: getMemoryComments() });
  }

  try {
    const rows = db
      .prepare(
        "SELECT id, author_name, content, is_owner, created_at FROM portfolio_comments ORDER BY created_at DESC LIMIT 40"
      )
      .all() as Array<Record<string, unknown>>;
    db.close?.();

    const comments: CommentRecord[] = rows.map((r) => ({
      id: String(r.id),
      author_name: String(r.author_name),
      content: String(r.content),
      is_owner: Boolean(r.is_owner),
      created_at: String(r.created_at),
    }));

    return NextResponse.json({ comments });
  } catch {
    db.close?.();
    return NextResponse.json({ comments: getMemoryComments() });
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

    const record: CommentRecord = {
      id: crypto.randomUUID(),
      author_name: sanitizeText(parsed.data.author_name, 80),
      content: sanitizeText(parsed.data.content, 1000),
      is_owner: false,
      created_at: new Date().toISOString(),
    };

    if (isFirebaseConfigured()) {
      await getAdminFirestore()
        .collection("portfolio_comments")
        .doc(record.id)
        .create({
          author_name: record.author_name,
          content: record.content,
          is_owner: record.is_owner,
          ip_hash: ipHash,
          created_at: record.created_at,
        });
    } else {
      const db = tryOpenCommentsSqlite();
      if (db) {
      try {
        db.prepare(
          `INSERT INTO portfolio_comments (id, author_name, content, is_owner, ip_hash, created_at)
           VALUES (?, ?, ?, 0, ?, ?)`
        ).run(
          record.id,
          record.author_name,
          record.content,
          ipHash,
          record.created_at
        );
      } finally {
        db.close?.();
      }
      } else {
        getMemoryComments().unshift(record);
      }
    }

    return NextResponse.json({ comment: record }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save comment." },
      { status: 500 }
    );
  }
}
