import { getRepository } from "@/lib/db";
import { Preloader } from "@/components/portfolio/Preloader";
import { StarfieldBackground } from "@/components/portfolio/StarfieldBackground";
import { Navbar } from "@/components/portfolio/Navbar";
import { HeroSection } from "@/components/portfolio/HeroSection";
import { AboutSection } from "@/components/portfolio/AboutSection";
import { PortfolioShowcaseSection } from "@/components/portfolio/PortfolioShowcaseSection";
import { ContactSection } from "@/components/portfolio/ContactSection";
import { Footer } from "@/components/portfolio/Footer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const snapshot = await getRepository().getPublicPortfolioSnapshot();

  return (
    <div className="relative min-h-screen cosmic-bg overflow-x-hidden">
      <Preloader />
      <StarfieldBackground />
      <Navbar
        ownerName={snapshot.profile.full_name}
        chatbotEnabled={snapshot.settings.chatbot_enabled}
      />
      <main className="relative z-10">
        <HeroSection
          profile={snapshot.profile}
          socialLinks={snapshot.socialLinks}
          chatbotEnabled={snapshot.settings.chatbot_enabled}
        />
        <AboutSection
          profile={snapshot.profile}
          education={snapshot.education}
          experience={snapshot.experience}
          achievements={snapshot.achievements}
          skills={snapshot.skills}
          projectsCount={snapshot.projects.length}
          chatbotEnabled={snapshot.settings.chatbot_enabled}
        />
        <PortfolioShowcaseSection
          projects={snapshot.projects}
          skills={snapshot.skills}
          publications={snapshot.publications}
          blogPosts={snapshot.blogPosts}
          achievements={snapshot.achievements}
          experience={snapshot.experience}
        />
        <ContactSection
          profile={snapshot.profile}
          socialLinks={snapshot.socialLinks}
        />
      </main>
      <Footer
        profile={snapshot.profile}
        socialLinks={snapshot.socialLinks}
      />
    </div>
  );
}
