import { describe, expect, it } from "vitest";
import { FirebaseRepository } from "@/lib/db/firebase-repo";
import { SEED_PROJECTS, SEED_SKILLS } from "@/lib/db/seed-data";
import { FakeFirestore } from "./helpers/fake-firestore";

function make() {
  const db = new FakeFirestore();
  return { db, repo: new FirebaseRepository(db) };
}

describe("FirebaseRepository (against in-memory Firestore fake)", () => {
  it("seeds existing portfolio content with the original ids", async () => {
    const { repo } = make();
    const snap = await repo.getPublicPortfolioSnapshot();
    expect(snap.profile.full_name).toBe("Muhammad Anfal");
    expect(snap.projects.map((p) => p.id).sort()).toEqual(
      SEED_PROJECTS.filter((p) => p.status === "published").map((p) => p.id).sort()
    );
    expect(snap.skills).toHaveLength(SEED_SKILLS.length);
    expect(snap.projects[0].category).not.toBeNull();
  });

  it("does not duplicate seed data across instances and never overwrites edits", async () => {
    const { db, repo } = make();
    await repo.updateProject(SEED_PROJECTS[0].id, { title: "Edited Title" });
    await repo.deleteSkill(SEED_SKILLS[0].id);

    const second = new FirebaseRepository(db); // simulates a new serverless instance
    const projects = await second.listProjects(true);
    expect(projects.find((p) => p.id === SEED_PROJECTS[0].id)?.title).toBe("Edited Title");
    expect(projects).toHaveLength(SEED_PROJECTS.length);
    expect(await second.listSkills()).toHaveLength(SEED_SKILLS.length - 1); // deletion persists
  });

  it("persists create / update / delete across instances", async () => {
    const { db, repo } = make();
    const created = await repo.createSkill({
      name: "Rust", category: "Languages", proficiency: 40, years_experience: 1,
      description: null, icon: null, is_featured: false, sort_order: 99,
    });
    await repo.updateSkill(created.id, { proficiency: 55 });
    const other = new FirebaseRepository(db);
    expect((await other.listSkills()).find((s) => s.id === created.id)?.proficiency).toBe(55);
    await other.deleteSkill(created.id);
    expect((await repo.listSkills()).some((s) => s.id === created.id)).toBe(false);
  });

  it("updateProfile merges instead of replacing the document", async () => {
    const { repo } = make();
    const before = await repo.getProfile();
    const after = await repo.updateProfile({ headline: "New headline" });
    expect(after.headline).toBe("New headline");
    expect(after.full_name).toBe(before.full_name);
    expect(after.contact_email).toBe(before.contact_email);
  });

  it("updating a missing record throws instead of faking success", async () => {
    const { repo } = make();
    await expect(repo.updateProject("does-not-exist", { title: "x" })).rejects.toThrow(/not found/i);
    await expect(repo.updateContactMessage("nope", { status: "read" })).rejects.toThrow(/not found/i);
  });

  it("stores and manages contact messages", async () => {
    const { repo } = make();
    const m = await repo.createContactMessage({
      sender_name: "Ada", sender_email: "ada@example.com", subject: "Hello there",
      company: null, inquiry_type: "general", message: "A long enough message", ip_hash: "abc",
    });
    expect(m.status).toBe("unread");
    await repo.updateContactMessage(m.id, { status: "read" });
    expect((await repo.listContactMessages())[0].status).toBe("read");
    await repo.deleteContactMessage(m.id);
    expect(await repo.listContactMessages()).toHaveLength(0);
  });

  it("drops drafts from the public list but keeps them for admin", async () => {
    const { repo } = make();
    const p = await repo.createProject({
      category_id: null, title: "Draft", slug: "draft", summary: "s".repeat(12), description: "d".repeat(12),
      architecture_notes: null, tech_stack: [], metrics: [], thumbnail_url: null, screenshots: [],
      video_url: null, github_url: null, demo_url: null, paper_url: null,
      featured: false, status: "draft", sort_order: 5,
    });
    expect((await repo.listProjects(false)).some((x) => x.id === p.id)).toBe(false);
    expect((await repo.listProjects(true)).some((x) => x.id === p.id)).toBe(true);
    expect((await repo.getProjectBySlug("draft", true))?.view_count).toBe(1);
  });

  it("builds an analytics summary", async () => {
    const { repo } = make();
    await repo.recordAnalyticsEvent({ path: "/", referrer: null, device_type: "desktop", session_hash: "s1" });
    const s = await repo.getAnalyticsSummary();
    expect(s.provider).toBe("firebase");
    expect(s.totals.pageViews30d).toBe(1);
    expect(s.totals.totalSkills).toBe(SEED_SKILLS.length);
  });
});
