import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AnalyticsTracker } from "@/components/portfolio/AnalyticsTracker";
import { NeuralCursor } from "@/components/portfolio/NeuralCursor";
import { ChatbotWidget } from "@/components/chat/ChatbotWidget";
import { getRepository } from "@/lib/db";
import { Analytics } from "@vercel/analytics/next";

function resolveSafeBaseUrl(candidate?: string | null): URL {
  const vercelUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : null;
  const chosen =
    process.env.NEXT_PUBLIC_SITE_URL ||
    vercelUrl ||
    candidate ||
    "http://localhost:3000";
  try {
    return new URL(chosen);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const repo = getRepository();
  const [settings, profile] = await Promise.all([
    repo.getSiteSettings(),
    repo.getProfile(),
  ]);

  const metadataBase = resolveSafeBaseUrl(settings.canonical_url);
  const baseUrl = metadataBase.toString().replace(/\/+$/, "");

  return {
    metadataBase,
    title: {
      default: settings.site_title,
      template: `%s | ${profile.full_name}`,
    },
    description: settings.site_description,
    keywords: settings.seo_keywords,
    authors: [{ name: profile.full_name }],
    openGraph: {
      type: "website",
      url: baseUrl,
      title: settings.site_title,
      description: settings.site_description,
      siteName: profile.full_name,
      images: settings.og_image_url
        ? [{ url: settings.og_image_url, alt: profile.full_name }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: settings.site_title,
      description: settings.site_description,
      creator: settings.twitter_handle || undefined,
      images: settings.og_image_url ? [settings.og_image_url] : [],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const repo = getRepository();
  const [profile, settings, socialLinks] = await Promise.all([
    repo.getProfile(),
    repo.getSiteSettings(),
    repo.listSocialLinks(false),
  ]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: profile.full_name,
    jobTitle: profile.headline,
    description: profile.short_bio,
    email: `mailto:${profile.contact_email}`,
    url: settings.canonical_url,
    image: profile.avatar_url,
    sameAs: socialLinks.map((s) => s.url),
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans bg-background text-foreground overflow-x-hidden">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider>
          <AnalyticsTracker enabled={settings.analytics_enabled} />
          <NeuralCursor enabled={settings.custom_cursor_enabled} />
          {children}
          <ChatbotWidget
            enabled={settings.chatbot_enabled}
            name={settings.chatbot_name}
            welcomeMessage={settings.chatbot_welcome_message}
            suggestedQuestions={settings.chatbot_suggested_questions}
          />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
