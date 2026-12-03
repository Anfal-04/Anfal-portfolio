"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
  compact?: boolean;
}

export function MarkdownRenderer({
  content,
  compact = false,
}: MarkdownRendererProps) {
  return (
    <div
      className={`prose dark:prose-invert max-w-none ${
        compact ? "prose-sm" : "prose-base"
      } prose-headings:font-display prose-headings:tracking-tight prose-a:text-cyan-500 prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.85em] prose-code:before:content-none prose-code:after:content-none prose-pre:rounded-xl prose-pre:border prose-pre:border-border prose-pre:bg-[#070a14] prose-pre:text-slate-100`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const safe =
              href &&
              (href.startsWith("/") ||
                href.startsWith("http://") ||
                href.startsWith("https://") ||
                href.startsWith("mailto:"));
            if (!safe) return <span>{children}</span>;
            const external = href.startsWith("http");
            return (
              <a
                href={href}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
