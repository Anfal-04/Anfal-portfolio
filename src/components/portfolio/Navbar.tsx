"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Bot, Moon, Sun } from "lucide-react";

interface NavbarProps {
  ownerName: string;
  chatbotEnabled: boolean;
}

const NAV_ITEMS = [
  { id: "hero", label: "Home", href: "/#hero" },
  { id: "about", label: "About", href: "/#about" },
  { id: "portfolio", label: "Portfolio", href: "/#portfolio" },
  { id: "contact", label: "Contact", href: "/#contact" },
];

export function Navbar({ chatbotEnabled }: NavbarProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [activeId, setActiveId] = useState("hero");

  useEffect(() => {
    setMounted(true);
    const ids = NAV_ITEMS.map((i) => i.id);
    const onScroll = () => {
      const y = window.scrollY + 260;
      for (let i = ids.length - 1; i >= 0; i--) {
        const el = document.getElementById(ids[i]);
        if (el && el.offsetTop <= y) {
          setActiveId(ids[i]);
          break;
        }
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const openAssistant = () => {
    window.dispatchEvent(new CustomEvent("open-portfolio-chatbot"));
  };

  return (
    <header className="fixed top-5 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto inline-flex items-center gap-1 sm:gap-1.5 rounded-full border border-border/80 dark:border-white/15 bg-surface/85 dark:bg-[#0a1022]/75 px-2 sm:px-2.5 py-1.5 backdrop-blur-2xl shadow-[0_10px_35px_rgba(0,0,0,0.45)]"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeId === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => setActiveId(item.id)}
              className={`rounded-full px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                active
                  ? "bg-blue-600/15 dark:bg-white/15 text-blue-600 dark:text-white shadow-inner"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </Link>
          );
        })}

        <span
          aria-hidden="true"
          className="mx-1 h-4 w-px bg-border dark:bg-white/15"
        />

        {chatbotEnabled && (
          <button
            type="button"
            onClick={openAssistant}
            title="Ask AI Assistant"
            aria-label="Ask AI Assistant"
            className="flex h-8 w-8 items-center justify-center rounded-full text-blue-500 transition hover:bg-blue-500/15"
          >
            <Bot className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          aria-label="Toggle color theme"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
        >
          {mounted ? (
            theme === "dark" ? (
              <Sun className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-blue-600" />
            )
          ) : (
            <Sun className="h-3.5 w-3.5 opacity-50" />
          )}
        </button>
      </nav>
    </header>
  );
}
