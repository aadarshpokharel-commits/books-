"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiteSettings } from "@/types/store";
import { Camera, Check, ExternalLink, Plus, Trash2, Upload } from "lucide-react";

async function uploadPortrait(file: File): Promise<string | null> {
  const fd = new FormData();
  fd.append("file", file);
  fd.append("kind", "image");
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  if (!res.ok) return null;
  const data = await res.json();
  return data.url || null;
}

export function AboutProfileEditor({
  siteSettings,
  onChanged,
  onNotify,
}: {
  siteSettings: SiteSettings;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
}) {
  const [draft, setDraft] = useState<SiteSettings>(structuredClone(siteSettings));
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<"about" | "home" | null>(null);

  const aboutPortrait =
    draft.authorProfile.profilePictureUrl || draft.authorPortraitUrl;
  const homePortrait =
    draft.authorIntro.portraitUrl || draft.authorPortraitUrl;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        onNotify("Author profile, bio & portraits saved.");
        await onChanged();
      } else {
        onNotify("Could not save profile changes.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePortraitUpload = async (
    file: File,
    target: "about" | "home"
  ) => {
    setUploadingKey(target);
    try {
      const url = await uploadPortrait(file);
      if (!url) {
        onNotify("Image upload failed. Please use JPG, PNG, or WebP.");
        return;
      }
      if (target === "about") {
        setDraft((prev) => ({
          ...prev,
          authorPortraitUrl: url,
          authorProfile: { ...prev.authorProfile, profilePictureUrl: url },
        }));
        onNotify("Uploaded About Page profile picture — click Save Profile to publish.");
      } else {
        setDraft((prev) => ({
          ...prev,
          authorIntro: { ...prev.authorIntro, portraitUrl: url },
        }));
        onNotify("Uploaded Homepage intro portrait — click Save Profile to publish.");
      }
    } finally {
      setUploadingKey(null);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#20201E]/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-1.5">
            Personal Identity &amp; Portraits
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
            About The Author
          </h2>
          <p className="text-sm text-[#77736D] mt-1">
            Use distinct profile pictures for your About page and Homepage intro, and edit every section of your biography.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/about"
            target="_blank"
            className="inline-flex items-center gap-1.5 border border-[#20201E]/20 bg-white px-4 py-2.5 text-xs uppercase tracking-[0.14em] hover:bg-[#EFEBE3]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Preview /about
          </Link>
          <button
            type="submit"
            disabled={saving || uploadingKey !== null}
            className="inline-flex items-center gap-1.5 bg-[#20201E] text-[#F8F6F1] px-6 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </div>

      {/* Separate Profile Pictures */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* About Page Portrait */}
        <div className="bg-white border border-[#20201E]/10 p-6 flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-32 aspect-[3/4] bg-[#EFEBE3] overflow-hidden shrink-0 relative group border border-[#20201E]/10">
            {aboutPortrait && (
              <img
                src={aboutPortrait}
                alt="About page profile picture"
                className="w-full h-full object-cover object-top"
              />
            )}
            <label className="absolute inset-0 bg-[#20201E]/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[#F8F6F1] text-[10px] uppercase tracking-[0.12em] gap-1 cursor-pointer">
              <Camera className="w-5 h-5" />
              Change
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePortraitUpload(f, "about");
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div className="flex-1 space-y-3 min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#A66B4B]">
              About Page Profile Picture
            </p>
            <h3 className="font-serif text-xl text-[#20201E]">
              Primary Author Portrait
            </h3>
            <p className="text-xs text-[#77736D] leading-relaxed">
              Shown large on <code>/about</code> and as your avatar inside this Author Dashboard. Recommended ratio: 3:4 vertical.
            </p>
            <input
              value={draft.authorProfile.profilePictureUrl ?? draft.authorPortraitUrl}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorPortraitUrl: e.target.value,
                  authorProfile: {
                    ...draft.authorProfile,
                    profilePictureUrl: e.target.value,
                  },
                })
              }
              placeholder="/images/author-portrait.jpg"
              className="editorial-input text-xs"
            />
            <label className="inline-flex items-center gap-2 border border-[#20201E]/25 px-4 py-2 text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-[#EFEBE3]">
              <Upload className="w-3.5 h-3.5" />
              {uploadingKey === "about" ? "Uploading..." : "Upload Portrait"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePortraitUpload(f, "about");
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </div>

        {/* Homepage Intro Portrait (Optionally Different) */}
        <div className="bg-white border border-[#20201E]/10 p-6 flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-32 aspect-[3/4] bg-[#EFEBE3] overflow-hidden shrink-0 relative group border border-[#20201E]/10">
            {homePortrait && (
              <img
                src={homePortrait}
                alt="Homepage introduction portrait"
                className="w-full h-full object-cover object-top"
              />
            )}
            <label className="absolute inset-0 bg-[#20201E]/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[#F8F6F1] text-[10px] uppercase tracking-[0.12em] gap-1 cursor-pointer">
              <Camera className="w-5 h-5" />
              Change
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePortraitUpload(f, "home");
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div className="flex-1 space-y-3 min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#B59A72]">
              Optional Separate Photo
            </p>
            <h3 className="font-serif text-xl text-[#20201E]">
              Homepage Intro Portrait
            </h3>
            <p className="text-xs text-[#77736D] leading-relaxed">
              Can be completely different from your About page portrait. Leave blank to reuse your primary portrait.
            </p>
            <input
              value={draft.authorIntro.portraitUrl || ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorIntro: { ...draft.authorIntro, portraitUrl: e.target.value },
                })
              }
              placeholder="Leave blank to match primary portrait"
              className="editorial-input text-xs"
            />
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-2 border border-[#20201E]/25 px-4 py-2 text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-[#EFEBE3]">
                <Upload className="w-3.5 h-3.5" />
                {uploadingKey === "home" ? "Uploading..." : "Upload Different Photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePortraitUpload(f, "home");
                    e.target.value = "";
                  }}
                />
              </label>
              {draft.authorIntro.portraitUrl && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      authorIntro: { ...draft.authorIntro, portraitUrl: "" },
                    })
                  }
                  className="text-xs text-[#77736D] hover:text-[#9E2A2B] px-2"
                >
                  Reset to match
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Identity Details */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
        <h3 className="font-serif text-2xl text-[#20201E]">
          Identity &amp; Homepage Introduction
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="editorial-label">Author Display Name</label>
            <input
              value={draft.authorName}
              onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Role / Subtitle</label>
            <input
              value={draft.authorProfile.role}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorProfile: { ...draft.authorProfile, role: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Homepage Intro Heading</label>
            <input
              value={draft.authorIntro.heading}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorIntro: { ...draft.authorIntro, heading: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Published Books Count Override</label>
            <input
              type="number"
              min="0"
              value={draft.authorIntro.publishedCountOverride ?? ""}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorIntro: {
                    ...draft.authorIntro,
                    publishedCountOverride: e.target.value
                      ? Number(e.target.value)
                      : null,
                  },
                })
              }
              placeholder="Auto-count from catalogue"
              className="editorial-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="editorial-label">Short Bio (Homepage)</label>
            <textarea
              rows={3}
              value={draft.authorIntro.shortBio}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorIntro: { ...draft.authorIntro, shortBio: e.target.value },
                })
              }
              className="editorial-input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="editorial-label">Pull Quote / Philosophy Line (Homepage)</label>
            <textarea
              rows={2}
              value={draft.authorIntro.philosophy}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorIntro: {
                    ...draft.authorIntro,
                    philosophy: e.target.value,
                  },
                })
              }
              className="editorial-input"
            />
          </div>
        </div>
      </section>

      {/* Full Biography Paragraphs */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-2xl text-[#20201E]">
              Full Biography (/about)
            </h3>
            <p className="text-xs text-[#77736D]">
              Each box renders as an editorial paragraph on your About page.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                authorProfile: {
                  ...draft.authorProfile,
                  fullBio: [...draft.authorProfile.fullBio, ""],
                },
              })
            }
            className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#A66B4B] hover:text-[#20201E]"
          >
            <Plus className="w-3.5 h-3.5" /> Add Paragraph
          </button>
        </div>
        <div className="space-y-3">
          {draft.authorProfile.fullBio.map((para, idx) => (
            <div key={idx} className="flex gap-2 items-start">
              <textarea
                rows={3}
                value={para}
                onChange={(e) => {
                  const next = [...draft.authorProfile.fullBio];
                  next[idx] = e.target.value;
                  setDraft({
                    ...draft,
                    authorProfile: { ...draft.authorProfile, fullBio: next },
                  });
                }}
                className="editorial-input flex-1 text-sm"
              />
              <button
                type="button"
                aria-label={`Remove paragraph ${idx + 1}`}
                onClick={() =>
                  setDraft({
                    ...draft,
                    authorProfile: {
                      ...draft.authorProfile,
                      fullBio: draft.authorProfile.fullBio.filter(
                        (_, i) => i !== idx
                      ),
                    },
                  })
                }
                className="p-2.5 border border-[#20201E]/15 text-[#77736D] hover:text-[#9E2A2B]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 pt-4 border-t border-[#20201E]/10">
          <div>
            <label className="editorial-label">Writing Philosophy Heading</label>
            <input
              value={draft.authorProfile.philosophyHeading}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorProfile: {
                    ...draft.authorProfile,
                    philosophyHeading: e.target.value,
                  },
                })
              }
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label">Writing Philosophy Body</label>
            <textarea
              rows={3}
              value={draft.authorProfile.philosophyBody}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  authorProfile: {
                    ...draft.authorProfile,
                    philosophyBody: e.target.value,
                  },
                })
              }
              className="editorial-input"
            />
          </div>
        </div>
      </section>

      {/* Education, Achievements, Media */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Education */}
        <section className="bg-white border border-[#20201E]/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#20201E]">Education</h3>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  authorProfile: {
                    ...draft.authorProfile,
                    education: [
                      ...draft.authorProfile.education,
                      { institution: "", degree: "", period: "", note: "" },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#A66B4B]"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {draft.authorProfile.education.map((edu, idx) => (
            <div
              key={idx}
              className="p-4 bg-[#F8F6F1] border border-[#20201E]/10 space-y-2.5"
            >
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="Degree"
                  value={edu.degree}
                  onChange={(e) => {
                    const next = [...draft.authorProfile.education];
                    next[idx] = { ...edu, degree: e.target.value };
                    setDraft({
                      ...draft,
                      authorProfile: { ...draft.authorProfile, education: next },
                    });
                  }}
                  className="editorial-input text-xs"
                />
                <input
                  placeholder="Period"
                  value={edu.period}
                  onChange={(e) => {
                    const next = [...draft.authorProfile.education];
                    next[idx] = { ...edu, period: e.target.value };
                    setDraft({
                      ...draft,
                      authorProfile: { ...draft.authorProfile, education: next },
                    });
                  }}
                  className="editorial-input text-xs"
                />
              </div>
              <input
                placeholder="Institution"
                value={edu.institution}
                onChange={(e) => {
                  const next = [...draft.authorProfile.education];
                  next[idx] = { ...edu, institution: e.target.value };
                  setDraft({
                    ...draft,
                    authorProfile: { ...draft.authorProfile, education: next },
                  });
                }}
                className="editorial-input text-xs"
              />
              <textarea
                rows={2}
                placeholder="Notes"
                value={edu.note}
                onChange={(e) => {
                  const next = [...draft.authorProfile.education];
                  next[idx] = { ...edu, note: e.target.value };
                  setDraft({
                    ...draft,
                    authorProfile: { ...draft.authorProfile, education: next },
                  });
                }}
                className="editorial-input text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    authorProfile: {
                      ...draft.authorProfile,
                      education: draft.authorProfile.education.filter(
                        (_, i) => i !== idx
                      ),
                    },
                  })
                }
                className="text-[11px] text-[#9E2A2B] hover:underline"
              >
                Remove entry
              </button>
            </div>
          ))}
        </section>

        {/* Achievements */}
        <section className="bg-white border border-[#20201E]/10 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#20201E]">
              Milestones &amp; Achievements
            </h3>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  authorProfile: {
                    ...draft.authorProfile,
                    achievements: [
                      ...draft.authorProfile.achievements,
                      { year: String(new Date().getFullYear()), title: "", detail: "" },
                    ],
                  },
                })
              }
              className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#A66B4B]"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          {draft.authorProfile.achievements.map((item, idx) => (
            <div
              key={idx}
              className="p-4 bg-[#F8F6F1] border border-[#20201E]/10 space-y-2.5"
            >
              <div className="grid grid-cols-4 gap-2">
                <input
                  placeholder="Year"
                  value={item.year}
                  onChange={(e) => {
                    const next = [...draft.authorProfile.achievements];
                    next[idx] = { ...item, year: e.target.value };
                    setDraft({
                      ...draft,
                      authorProfile: {
                        ...draft.authorProfile,
                        achievements: next,
                      },
                    });
                  }}
                  className="editorial-input text-xs"
                />
                <input
                  placeholder="Milestone title"
                  value={item.title}
                  onChange={(e) => {
                    const next = [...draft.authorProfile.achievements];
                    next[idx] = { ...item, title: e.target.value };
                    setDraft({
                      ...draft,
                      authorProfile: {
                        ...draft.authorProfile,
                        achievements: next,
                      },
                    });
                  }}
                  className="editorial-input text-xs col-span-3"
                />
              </div>
              <input
                placeholder="Short detail"
                value={item.detail}
                onChange={(e) => {
                  const next = [...draft.authorProfile.achievements];
                  next[idx] = { ...item, detail: e.target.value };
                  setDraft({
                    ...draft,
                    authorProfile: {
                      ...draft.authorProfile,
                      achievements: next,
                    },
                  });
                }}
                className="editorial-input text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    authorProfile: {
                      ...draft.authorProfile,
                      achievements: draft.authorProfile.achievements.filter(
                        (_, i) => i !== idx
                      ),
                    },
                  })
                }
                className="text-[11px] text-[#9E2A2B] hover:underline"
              >
                Remove milestone
              </button>
            </div>
          ))}
        </section>
      </div>

      {/* Social Links */}
      <section className="bg-white border border-[#20201E]/10 p-6 sm:p-7 space-y-4">
        <h3 className="font-serif text-xl text-[#20201E]">Social Links</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(
            [
              ["instagram", "Instagram URL"],
              ["twitter", "X / Twitter URL"],
              ["linkedin", "LinkedIn URL"],
              ["goodreads", "Goodreads URL"],
              ["youtube", "YouTube URL"],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label className="editorial-label">{label}</label>
              <input
                value={draft.socialLinks[key]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialLinks: { ...draft.socialLinks, [key]: e.target.value },
                  })
                }
                placeholder="https://..."
                className="editorial-input text-xs"
              />
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
