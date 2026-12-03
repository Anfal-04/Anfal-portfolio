"use client";

import Link from "next/link";
import { ArrowUp, Code2, Github, Globe, Linkedin, Mail } from "lucide-react";
import type { Profile, SocialLink } from "@/types/database";

interface FooterProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

export function Footer({ profile, socialLinks }: FooterProps) {
  const brandShort = profile.full_name.split(" ").at(-1) || "Anfal";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="relative z-10 border-t border-border/70 dark:border-white/10 bg-surface/60 dark:bg-[#040711]/90 backdrop-blur-xl pt-14 pb-8">
      <div className="section-container space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold">
              <Code2 className="h-5 w-5 text-[#2b7fff]" />
              <span>{brandShort}.Dev</span>
            </div>
            <p className="max-w-sm text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {profile.tagline}
            </p>
          </div>

          {/* Navigation Column */}
          <div className="md:col-span-4 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              NAVIGATION
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-muted-foreground">
              <li>
                <Link href="/#hero" className="hover:text-foreground transition">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-foreground transition">
                  About Me
                </Link>
              </li>
              <li>
                <Link
                  href="/#portfolio"
                  className="hover:text-foreground transition"
                >
                  Portfolio
                </Link>
              </li>
              <li>
                <Link
                  href="/#contact"
                  className="hover:text-foreground transition"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect Column */}
          <div className="md:col-span-3 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              CONNECT
            </p>
            <div className="flex items-center gap-2.5">
              {socialLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.platform}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-border dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-muted-foreground transition hover:border-blue-500/60 hover:text-blue-400"
                >
                  {link.icon.toLowerCase() === "github" ? (
                    <Github className="h-4 w-4" />
                  ) : link.icon.toLowerCase() === "linkedin" ? (
                    <Linkedin className="h-4 w-4" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                </a>
              ))}
              <a
                href={`mailto:${profile.contact_email}`}
                aria-label="Email"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border dark:border-white/10 bg-background/70 dark:bg-white/[0.04] text-muted-foreground transition hover:border-blue-500/60 hover:text-blue-400"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Back to Top Pill (Exact Video 00:50) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/60 dark:border-white/10 pt-6 text-xs text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {profile.full_name}. All rights
            reserved.
          </p>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 rounded-full border border-border dark:border-white/15 bg-surface/80 dark:bg-white/[0.04] px-4 py-1.5 text-xs font-medium text-foreground transition hover:border-blue-500/60 hover:text-blue-400"
          >
            Back to Top
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
