"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Download,
  Github,
  Globe,
  Linkedin,
  Mail,
  Send,
} from "lucide-react";
import type { Profile, SocialLink } from "@/types/database";

const LanyardIdCard = dynamic(
  () =>
    import("@/components/three/LanyardIdCard").then((m) => m.LanyardIdCard),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center">
        <div className="h-10 w-10 rounded-full border-2 border-blue-500/30 border-t-blue-500 animate-spin" />
      </div>
    ),
  }
);

interface HeroSectionProps {
  profile: Profile;
  socialLinks: SocialLink[];
  chatbotEnabled: boolean;
}

function useTypewriter(phrases: string[]) {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!phrases.length) return;
    const current = phrases[index % phrases.length];

    if (!deleting && subIndex === current.length) {
      const pause = setTimeout(() => setDeleting(true), 1900);
      return () => clearTimeout(pause);
    }

    if (deleting && subIndex === 0) {
      setDeleting(false);
      setIndex((i) => (i + 1) % phrases.length);
      return;
    }

    const speed = deleting ? 36 : 64;
    const timer = setTimeout(() => {
      setSubIndex((prev) => prev + (deleting ? -1 : 1));
    }, speed);

    return () => clearTimeout(timer);
  }, [subIndex, deleting, index, phrases]);

  return phrases[index % phrases.length]?.slice(0, subIndex) ?? "";
}

function SocialGlyph({ icon }: { icon: string }) {
  switch (icon.toLowerCase()) {
    case "github":
      return <Github className="h-4 w-4" />;
    case "linkedin":
      return <Linkedin className="h-4 w-4" />;
    default:
      return <Globe className="h-4 w-4" />;
  }
}

export function HeroSection({
  profile,
  socialLinks,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const orbParallaxY = useTransform(scrollYProgress, [0, 1], [0, 60]);
  const orbParallaxYAlt = useTransform(scrollYProgress, [0, 1], [0, -45]);

  const typewriterPhrases = useMemo(
    () => [
      profile.headline || "BS Artificial Intelligence Student",
      "Python & Machine Learning Developer",
      "NumPy, Pandas & Scikit-learn Enthusiast",
      profile.availability_text || "Seeking AI / ML Internship Opportunities",
    ],
    [profile.headline, profile.availability_text]
  );
  const typed = useTypewriter(typewriterPhrases);

  const githubLink = socialLinks.find((l) =>
    l.platform.toLowerCase().includes("github")
  );

  return (
    <section
      ref={sectionRef}
      id="hero"
      className="relative min-h-screen flex items-center pt-20 pb-12 overflow-hidden"
    >
      {/* Subtle electric-blue cosmic glow behind Hero */}
      <motion.div
        aria-hidden="true"
        style={reducedMotion ? undefined : { y: orbParallaxY }}
        className="pointer-events-none absolute -top-20 left-1/4 h-[420px] w-[420px] rounded-full bg-blue-600/15 blur-[130px]"
      />
      <motion.div
        aria-hidden="true"
        style={reducedMotion ? undefined : { y: orbParallaxYAlt }}
        className="pointer-events-none absolute top-28 right-12 h-[380px] w-[380px] rounded-full bg-sky-500/10 blur-[130px]"
      />

      <div className="section-container relative z-10 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* Left Hero Copy (exact video hierarchy) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="lg:col-span-6 space-y-6 pt-8 lg:pt-0"
          >
            <div className="space-y-2">
              <h1 className="font-display text-5xl sm:text-6xl lg:text-[64px] font-bold tracking-tight leading-[1.06]">
                <span className="block text-[#2b7fff]">Welcome to</span>
                <span className="block text-foreground">My Portfolio</span>
              </h1>

              {/* Typewriter subtitle with blinking bar */}
              <div className="pt-2 h-8 flex items-center">
                <p className="text-base sm:text-lg font-medium text-foreground/90">
                  {typed}
                  <span className="ml-0.5 inline-block h-5 w-[2px] translate-y-0.5 bg-blue-500 animate-pulse" />
                </p>
              </div>
            </div>

            <p className="max-w-lg text-sm sm:text-base text-muted-foreground leading-relaxed">
              {profile.short_bio}
            </p>

            {/* Primary & Secondary Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#portfolio"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_30px_-6px_rgba(37,99,235,0.8)] transition hover:bg-blue-500"
              >
                View Projects
                <ArrowRight className="h-4 w-4" />
              </a>

              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/15 bg-surface/70 dark:bg-white/[0.04] px-5 py-3 text-sm font-semibold text-foreground backdrop-blur-md transition hover:border-blue-500/50 hover:bg-white/[0.08]"
              >
                Contact Me
                <Send className="h-3.5 w-3.5" />
              </a>

              <a
                href={profile.cv_url}
                download={profile.cv_filename}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border dark:border-white/10 bg-transparent px-4 py-3 text-xs font-semibold text-muted-foreground transition hover:border-blue-500/50 hover:text-foreground"
              >
                <Download className="h-3.5 w-3.5" />
                CV
              </a>
            </div>

            {/* FIND ME Row */}
            <div className="flex items-center gap-4 pt-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                FIND ME
              </span>
              <div className="flex items-center gap-3">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.platform}
                    title={link.platform}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 dark:border-white/10 bg-surface/60 dark:bg-white/[0.03] text-muted-foreground transition hover:border-blue-500/60 hover:text-blue-400"
                  >
                    <SocialGlyph icon={link.icon} />
                  </a>
                ))}
                <a
                  href={`mailto:${profile.contact_email}`}
                  aria-label="Email"
                  title={profile.contact_email}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/70 dark:border-white/10 bg-surface/60 dark:bg-white/[0.03] text-muted-foreground transition hover:border-blue-500/60 hover:text-blue-400"
                >
                  <Mail className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* Right 3D Swinging Hanging Lanyard ID Badge */}
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1 }}
            className="lg:col-span-6 -mt-6 lg:-mt-24"
          >
            <LanyardIdCard
              fullName={profile.full_name}
              headline={profile.headline}
              avatarUrl={profile.avatar_url}
              email={profile.contact_email}
              location={profile.location}
              githubLabel={githubLink?.label || "github.com/Anfal-04"}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
