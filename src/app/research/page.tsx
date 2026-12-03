import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getRepository } from "@/lib/db";
import { Navbar } from "@/components/portfolio/Navbar";
import { ResearchSection } from "@/components/portfolio/ResearchSection";
import { Footer } from "@/components/portfolio/Footer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Research & Publications",
  description:
    "Published papers, preprints, PDF resources, and technical engineering articles on AI/ML, RAG, and deep learning systems.",
};

export default async function ResearchArchivePage() {
  const snapshot = await getRepository().getPublicPortfolioSnapshot();

  return (
    <div className="min-h-screen bg-neural-gradient">
      <Navbar
        ownerName={snapshot.profile.full_name}
        chatbotEnabled={snapshot.settings.chatbot_enabled}
      />
      <main className="pt-20">
        <div className="section-container pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>
        </div>
        <ResearchSection
          publications={snapshot.publications}
          blogPosts={snapshot.blogPosts}
        />
      </main>
      <Footer profile={snapshot.profile} socialLinks={snapshot.socialLinks} />
    </div>
  );
}
