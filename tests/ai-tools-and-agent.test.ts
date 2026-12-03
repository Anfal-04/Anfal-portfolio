import { describe, expect, it } from "vitest";
import {
  execGetContactInformation,
  execGetEducation,
  execGetExperience,
  execGetSkills,
  execSearchProjects,
} from "@/lib/ai/tools";
import { runPortfolioAssistant } from "@/lib/ai/agent";

describe("AI Assistant Specialized Tools & Grounded RAG Agent", () => {
  it("executes all 5 specialized database tools cleanly", async () => {
    const projects = await execSearchProjects({});
    expect(projects.length).toBeGreaterThan(0);

    const skills = await execGetSkills({});
    expect(skills.length).toBeGreaterThan(0);

    const exp = await execGetExperience({});
    expect(exp.experience.length).toBeGreaterThan(0);

    const edu = await execGetEducation();
    expect(edu.length).toBeGreaterThan(0);

    const contact = await execGetContactInformation();
    expect(contact.contact_email).toContain("@");
    expect(contact.social_links.length).toBeGreaterThan(0);
  });

  it("answers visitor questions strictly from live database tools and invokes tools", async () => {
    const invoked: string[] = [];
    const tokens: string[] = [];

    const result = await runPortfolioAssistant(
      "What are his projects and skills? Can I hire him?",
      [],
      {
        onTool: (t) => invoked.push(t),
        onToken: (tok) => tokens.push(tok),
      }
    );

    expect(invoked).toContain("search_projects");
    expect(invoked).toContain("get_skills");
    expect(invoked).toContain("get_contact_information");
    expect(tokens.join("")).toBe(result.answer);
    expect(result.answer.length).toBeGreaterThan(40);
    expect(result.sources.length).toBeGreaterThan(0);
  });
});
