"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Github,
  Globe,
  Linkedin,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
} from "lucide-react";
import type { Profile, SocialLink } from "@/types/database";

interface ContactSectionProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

interface GuestbookComment {
  id: string;
  author_name: string;
  content: string;
  is_owner: boolean;
  created_at: string;
}

function SocialBadgeIcon({ icon }: { icon: string }) {
  switch (icon.toLowerCase()) {
    case "github":
      return <Github className="h-5 w-5 text-white" />;
    case "linkedin":
      return <Linkedin className="h-5 w-5 text-sky-400" />;
    default:
      return <Globe className="h-5 w-5 text-blue-400" />;
  }
}

export function ContactSection({ profile, socialLinks }: ContactSectionProps) {
  // Left Contact Form
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypotWebsite, setHoneypotWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    sender_name?: string;
    sender_email?: string;
    message?: string;
  }>({});

  // Right Live Comments Guestbook
  const [comments, setComments] = useState<GuestbookComment[]>([]);
  const [commentName, setCommentName] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/comments", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setComments(d.comments || []))
      .catch(() => {
        // Non-blocking
      });
  }, []);

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setContactError(null);

    const trimmedName = senderName.trim();
    const trimmedEmail = senderEmail.trim();
    const trimmedMessage = message.trim();
    const nextErrors: {
      sender_name?: string;
      sender_email?: string;
      message?: string;
    } = {};

    if (trimmedName.length < 2) {
      nextErrors.sender_name = "Please enter your name (at least 2 characters).";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.sender_email = "Please enter a valid email address.";
    }
    if (trimmedMessage.length < 10) {
      nextErrors.message = "Please enter a message (at least 10 characters).";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setContactError("Please fix the highlighted fields before sending.");
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sender_name: trimmedName,
          sender_email: trimmedEmail,
          subject: `Portfolio Inquiry from ${trimmedName}`,
          inquiry_type: "hiring",
          message: trimmedMessage,
          website: honeypotWebsite,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.issues) {
          setFieldErrors({
            sender_name: data.issues.sender_name?.[0],
            sender_email: data.issues.sender_email?.[0],
            message: data.issues.message?.[0],
          });
        }
        setContactError(
          data.error || "Please enter a valid name, email, and message (10+ chars)."
        );
      } else {
        setContactSent(true);
        setSenderName("");
        setSenderEmail("");
        setMessage("");
        setHoneypotWebsite("");
        setFieldErrors({});
      }
    } catch {
      setContactError("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setCommentError(null);
    setPostingComment(true);
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author_name: commentName,
          content: commentBody,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error || "Could not post comment.");
      } else {
        setComments((prev) => [data.comment, ...prev]);
        setCommentName("");
        setCommentBody("");
      }
    } catch {
      setCommentError("Network error while posting comment.");
    } finally {
      setPostingComment(false);
    }
  };

  return (
    <section id="contact" className="py-24 relative z-10">
      <div className="section-container space-y-12">
        {/* Centered Heading (Exact Video 00:44) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            Contact Me
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT COLUMN: Contact Form + FIND ME Social Cards */}
          <div className="lg:col-span-5 space-y-6">
            <div className="glass-card p-6 sm:p-7 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-bold text-[#2b7fff]">
                  Contact
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Have an internship opportunity or project to discuss? Send me
                  a direct message.
                </p>
              </div>

              {contactSent ? (
                <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-6 text-center space-y-3">
                  <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
                  <p className="font-semibold text-sm">
                    Message sent to Muhammad Anfal!
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-blue-500"
                  >
                    Send Another
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} noValidate className="space-y-4">
                  {/* Anti-spam honeypot field (hidden from real visitors) */}
                  <div
                    aria-hidden="true"
                    className="absolute -left-[9999px] h-0 w-0 overflow-hidden opacity-0"
                  >
                    <label htmlFor="contact-website">Website</label>
                    <input
                      id="contact-website"
                      name="website"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={honeypotWebsite}
                      onChange={(e) => setHoneypotWebsite(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-name"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        id="contact-name"
                        required
                        minLength={2}
                        aria-invalid={Boolean(fieldErrors.sender_name)}
                        value={senderName}
                        onChange={(e) => {
                          setSenderName(e.target.value);
                          if (fieldErrors.sender_name) {
                            setFieldErrors((prev) => ({ ...prev, sender_name: undefined }));
                          }
                        }}
                        placeholder="Your Name"
                        className="w-full rounded-xl border border-border dark:border-white/10 bg-background/80 dark:bg-[#060b18] pl-10 pr-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500"
                      />
                    </div>
                    {fieldErrors.sender_name && (
                      <p className="text-[11px] text-red-400">{fieldErrors.sender_name}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-email"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <input
                        id="contact-email"
                        type="email"
                        required
                        aria-invalid={Boolean(fieldErrors.sender_email)}
                        value={senderEmail}
                        onChange={(e) => {
                          setSenderEmail(e.target.value);
                          if (fieldErrors.sender_email) {
                            setFieldErrors((prev) => ({ ...prev, sender_email: undefined }));
                          }
                        }}
                        placeholder="your@email.com"
                        className="w-full rounded-xl border border-border dark:border-white/10 bg-background/80 dark:bg-[#060b18] pl-10 pr-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500"
                      />
                    </div>
                    {fieldErrors.sender_email && (
                      <p className="text-[11px] text-red-400">{fieldErrors.sender_email}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-msg"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-msg"
                      required
                      minLength={10}
                      rows={4}
                      aria-invalid={Boolean(fieldErrors.message)}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (fieldErrors.message) {
                          setFieldErrors((prev) => ({ ...prev, message: undefined }));
                        }
                      }}
                      placeholder="Write your message..."
                      className="w-full rounded-xl border border-border dark:border-white/10 bg-background/80 dark:bg-[#060b18] px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 resize-y"
                    />
                    {fieldErrors.message && (
                      <p className="text-[11px] text-red-400">{fieldErrors.message}</p>
                    )}
                  </div>

                  {contactError && (
                    <p className="text-xs text-red-400">{contactError}</p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3 text-sm font-semibold text-white shadow-[0_0_25px_-5px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 disabled:opacity-60"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {submitting ? "Sending..." : "Send Message"}
                  </button>
                </form>
              )}
            </div>

            {/* FIND ME Card Stack (Exact Video 00:46 Layout) */}
            <div className="glass-card p-6 space-y-3">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                FIND ME
              </p>

              <div className="space-y-2.5">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center justify-between rounded-xl border border-border/80 dark:border-white/10 bg-background/70 dark:bg-[#060b18]/90 px-4 py-3 transition hover:border-blue-500/60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] border border-white/10">
                        <SocialBadgeIcon icon={link.icon} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">{link.platform}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {link.label}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-blue-400" />
                  </a>
                ))}

                <a
                  href={`mailto:${profile.contact_email}`}
                  className="group flex items-center justify-between rounded-xl border border-border/80 dark:border-white/10 bg-background/70 dark:bg-[#060b18]/90 px-4 py-3 transition hover:border-blue-500/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
                      <Mail className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Email</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {profile.contact_email}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground transition group-hover:text-blue-400" />
                </a>

                {profile.phone && (
                  <div className="flex items-center gap-3 rounded-xl border border-border/80 dark:border-white/10 bg-background/70 dark:bg-[#060b18]/90 px-4 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                      <Phone className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Phone</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        {profile.phone} · {profile.location}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Live Guestbook Comments (Exact Video 00:45-00:48 Layout) */}
          <div className="lg:col-span-7 glass-card p-6 sm:p-7 space-y-6">
            <div className="flex items-center gap-2.5 border-b border-border/60 dark:border-white/10 pb-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/15 text-blue-400">
                <MessageSquare className="h-4 w-4" />
              </span>
              <h3 className="font-display text-lg font-bold">
                Comments ({comments.length})
              </h3>
            </div>

            <form onSubmit={handleCommentSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="comment-name"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Name
                </label>
                <input
                  id="comment-name"
                  required
                  minLength={2}
                  value={commentName}
                  onChange={(e) => setCommentName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-border dark:border-white/10 bg-background/80 dark:bg-[#060b18] px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="comment-body"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Comment
                </label>
                <textarea
                  id="comment-body"
                  required
                  minLength={2}
                  rows={4}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder="Write your comment here..."
                  className="w-full rounded-xl border border-border dark:border-white/10 bg-background/80 dark:bg-[#060b18] px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-500 resize-y"
                />
              </div>

              {commentError && (
                <p className="text-xs text-red-400">{commentError}</p>
              )}

              <button
                type="submit"
                disabled={postingComment}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563eb] py-3 text-sm font-semibold text-white shadow-[0_0_25px_-5px_rgba(37,99,235,0.8)] transition hover:bg-blue-500 disabled:opacity-60"
              >
                {postingComment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {postingComment ? "Posting..." : "Post Comment"}
              </button>
            </form>

            {/* Live Comment Stream */}
            <div className="space-y-3 pt-2 max-h-96 overflow-y-auto pr-1">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-border/70 dark:border-white/[0.08] bg-background/70 dark:bg-[#060b18]/85 p-4 flex items-start gap-3.5"
                >
                  {c.is_owner ? (
                    <img
                      src={profile.avatar_url || "/images/profile.jpg"}
                      alt={c.author_name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover border border-blue-500/50"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600/20 border border-blue-500/30 font-display text-sm font-bold text-blue-400">
                      {c.author_name.slice(0, 1).toUpperCase()}
                    </span>
                  )}

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold">
                          {c.author_name}
                        </span>
                        {c.is_owner && (
                          <span className="rounded bg-blue-600/20 px-1.5 py-0.5 font-mono text-[10px] text-blue-400">
                            Author
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {new Date(c.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                      {c.content}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
