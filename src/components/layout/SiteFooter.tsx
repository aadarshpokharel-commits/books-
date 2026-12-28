"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { Genre, SiteSettings } from "@/types/store";

export function SiteFooter({
  siteSettings,
  genres,
}: {
  siteSettings: SiteSettings;
  genres: Genre[];
}) {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  if (pathname?.startsWith("/admin")) return null;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("submitting");
    setMsg("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMsg(data.error || "Could not subscribe. Please try again.");
      } else {
        setStatus("done");
        setMsg(data.message || "Thank you for subscribing.");
        setEmail("");
      }
    } catch {
      setStatus("error");
      setMsg("Network error. Please try again.");
    }
  };

  return (
    <footer className="bg-[#20201E] text-[#F8F6F1] border-t border-[#F8F6F1]/8 pb-24 md:pb-0">
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-10">
          {/* Brand & Author Intro */}
          <div className="lg:col-span-4 space-y-5">
            <Link href="/" className="inline-block">
              <span className="font-serif text-xl tracking-[0.16em] uppercase text-[#F8F6F1]">
                {siteSettings.brandName}
              </span>
            </Link>
            <p className="text-sm text-[#C8C3BA] leading-relaxed max-w-sm">
              {siteSettings.brandTagline}. Independent books and essays by{" "}
              {siteSettings.authorName}, spanning psychology, human behavior,
              relationships, mythology, and contemporary fiction.
            </p>
            <div className="space-y-1 text-xs text-[#9E998F]">
              <p>
                <a
                  href={`mailto:${siteSettings.contactEmail}`}
                  className="hover:text-[#F8F6F1] transition-colors"
                >
                  {siteSettings.contactEmail}
                </a>
              </p>
              <p>{siteSettings.location}</p>
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#B59A72] mb-5">
              Navigation
            </h3>
            <ul className="space-y-3 text-sm text-[#C8C3BA]">
              {[
                { label: "Home", href: "/" },
                { label: "Bookstore", href: "/books" },
                { label: "About the Author", href: "/about" },
                { label: "Journal", href: "/journal" },
                { label: "Contact", href: "/contact" },
                { label: "Reader Account", href: "/account" },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="hover:text-[#F8F6F1] transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Dynamic Categories */}
          <div className="lg:col-span-2">
            <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#B59A72] mb-5">
              Categories
            </h3>
            <ul className="space-y-3 text-sm text-[#C8C3BA]">
              {genres.slice(0, 6).map((genre) => (
                <li key={genre.id}>
                  <Link
                    href={`/books?genre=${genre.slug}`}
                    className="hover:text-[#F8F6F1] transition-colors"
                  >
                    {genre.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter & Socials */}
          <div className="lg:col-span-4 space-y-5">
            <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#B59A72]">
              Newsletter
            </h3>
            <p className="text-sm text-[#C8C3BA] leading-relaxed">
              Quiet dispatches on new publications, essays, and upcoming editions.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-2.5">
              <div className="flex border border-[#F8F6F1]/20 focus-within:border-[#B59A72] transition-colors bg-[#2A2A27]">
                <label htmlFor="footer-newsletter-email" className="visually-hidden">
                  Email address
                </label>
                <input
                  id="footer-newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Your email address"
                  autoComplete="email"
                  className="w-full bg-transparent px-4 py-3 text-sm text-[#F8F6F1] placeholder:text-[#9E998F] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === "submitting"}
                  aria-label="Subscribe to newsletter"
                  className="px-4 text-[#F8F6F1] hover:text-[#B59A72] transition-colors disabled:opacity-50"
                >
                  {status === "done" ? (
                    <Check className="w-4 h-4 text-[#B59A72]" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </button>
              </div>
              {msg && (
                <p
                  role="status"
                  className={`text-xs ${
                    status === "error" ? "text-[#E69C8E]" : "text-[#B59A72]"
                  }`}
                >
                  {msg}
                </p>
              )}
            </form>

            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs uppercase tracking-[0.12em] text-[#9E998F]">
              {siteSettings.socialLinks.instagram && (
                <a
                  href={siteSettings.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F8F6F1] transition-colors"
                >
                  Instagram
                </a>
              )}
              {siteSettings.socialLinks.twitter && (
                <a
                  href={siteSettings.socialLinks.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F8F6F1] transition-colors"
                >
                  X / Twitter
                </a>
              )}
              {siteSettings.socialLinks.linkedin && (
                <a
                  href={siteSettings.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F8F6F1] transition-colors"
                >
                  LinkedIn
                </a>
              )}
              {siteSettings.socialLinks.goodreads && (
                <a
                  href={siteSettings.socialLinks.goodreads}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[#F8F6F1] transition-colors"
                >
                  Goodreads
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-14 pt-7 border-t border-[#F8F6F1]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#9E998F]">
          <p>
            © {new Date().getFullYear()} {siteSettings.brandName}. All rights reserved.
          </p>
          <div className="flex flex-wrap gap-6">
            <Link href="/privacy" className="hover:text-[#F8F6F1] transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[#F8F6F1] transition-colors">
              Terms of Service
            </Link>
            <Link href="/shipping" className="hover:text-[#F8F6F1] transition-colors">
              Shipping &amp; Returns
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
