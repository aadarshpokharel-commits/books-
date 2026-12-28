"use client";

import React, { useState } from "react";
import { Mail, MapPin, Check, Send } from "lucide-react";

export function ContactClient({
  contactEmail,
  location,
  brandName,
}: {
  contactEmail: string;
  location: string;
  brandName: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    setFeedback("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Please double-check your details.");
      } else {
        setStatus("sent");
        setFeedback(
          "Your message has been received. We respond to reader notes, press inquiries, and order questions directly."
        );
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      }
    } catch {
      setStatus("error");
      setFeedback("Network error. Please try again.");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-start">
      <div className="lg:col-span-5 space-y-8">
        <div className="space-y-4">
          <p className="text-base text-[#5C5852] leading-relaxed">
            Reach out regarding book orders, bulk academic copies, speaking
            invitations, media features, foreign rights, or simply to share a
            note about something you read.
          </p>
        </div>

        <div className="space-y-5 pt-4 border-t border-[#20201E]/10 text-sm">
          <div className="flex items-start gap-3.5">
            <Mail className="w-4 h-4 text-[#A66B4B] mt-1 shrink-0" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
                Editorial &amp; Orders
              </p>
              <a
                href={`mailto:${contactEmail}`}
                className="text-[#20201E] hover:text-[#A66B4B] transition-colors font-medium"
              >
                {contactEmail}
              </a>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <MapPin className="w-4 h-4 text-[#A66B4B] mt-1 shrink-0" />
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#77736D]">
                Publishing Base
              </p>
              <p className="text-[#20201E] font-medium">
                {brandName} · {location}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 bg-[#EFEBE3]/70 border border-[#20201E]/10 p-7 sm:p-10 space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="contact-name" className="editorial-label">
              Full Name *
            </label>
            <input
              id="contact-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="editorial-input"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="editorial-label">
              Email Address *
            </label>
            <input
              id="contact-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="editorial-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-subject" className="editorial-label">
            Subject *
          </label>
          <input
            id="contact-subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Reader note, order help, press inquiry..."
            className="editorial-input"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="editorial-label">
            Message *
          </label>
          <textarea
            id="contact-message"
            rows={6}
            required
            minLength={10}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="editorial-input"
          />
        </div>

        <button
          type="submit"
          disabled={status === "sending"}
          className="inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] px-8 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
        >
          {status === "sent" ? (
            <>
              <Check className="w-4 h-4" />
              Message Sent
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              {status === "sending" ? "Sending..." : "Send Message"}
            </>
          )}
        </button>

        {feedback && (
          <p
            role="status"
            className={`text-sm ${
              status === "error" ? "text-[#9E2A2B]" : "text-[#4F4C46]"
            }`}
          >
            {feedback}
          </p>
        )}
      </form>
    </div>
  );
}
