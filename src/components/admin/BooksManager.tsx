"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Book, BookFormat, Genre } from "@/types/store";
import { BookCover } from "@/components/ui/BookCover";
import {
  Plus,
  Trash2,
  Upload,
  Edit3,
  Check,
  X,
  Pin,
  Star,
  DollarSign,
  Eye,
  EyeOff,
  ExternalLink,
  Camera,
} from "lucide-react";
import { formatCurrency, slugify } from "@/lib/format";

function makeEmptyBook(defaultGenreId: string | null, authorName: string): Book {
  const id = `book-${Date.now().toString(36)}`;
  return {
    id,
    slug: "",
    title: "",
    subtitle: "",
    author: authorName || "Author's Edition",
    genreId: defaultGenreId,
    shortDescription: "",
    fullDescription: "",
    coverImageUrl: "",
    coverHasTypography: false,
    galleryImages: [],
    currency: "USD",
    isbn: "",
    pages: 240,
    language: "English",
    publishedDate: new Date().toISOString().slice(0, 10),
    publisher: "Author's Edition Press",
    dimensions: "5.5 × 8.5 in",
    weight: "320 g",
    keyThemes: [],
    whatToExpect: [],
    featured: false,
    heroFeatured: false,
    status: "published",
    sortOrder: 10,
    visualTheme: {
      mode: "light",
      accentColor: "#A66B4B",
      backgroundColor: "#F8F6F1",
      surfaceColor: "#EFEBE3",
      textColor: "#20201E",
      mutedTextColor: "#77736D",
      decorativeStyle: "minimal",
      layoutPreference: "editorial",
      heroImageUrl: "",
      spineColor: "#2B2927",
    },
    formats: [
      {
        id: `fmt-${Date.now().toString(36)}-pb`,
        bookId: id,
        formatType: "paperback",
        label: "Paperback",
        price: 1800,
        compareAtPrice: null,
        sku: "",
        inventoryCount: 50,
        isDigital: false,
        isAvailable: true,
        sortOrder: 1,
      },
      {
        id: `fmt-${Date.now().toString(36)}-eb`,
        bookId: id,
        formatType: "ebook",
        label: "Digital Edition (EPUB & PDF)",
        price: 900,
        compareAtPrice: null,
        sku: "",
        inventoryCount: 9999,
        isDigital: true,
        digitalFilePath: "",
        isAvailable: true,
        sortOrder: 2,
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

const THEME_PRESETS = [
  {
    name: "Minimal Ivory (Psychology)",
    theme: {
      mode: "light" as const,
      accentColor: "#A66B4B",
      backgroundColor: "#F5F2EC",
      surfaceColor: "#EAE5DC",
      textColor: "#20201E",
      mutedTextColor: "#6B6760",
      decorativeStyle: "minimal" as const,
      layoutPreference: "editorial" as const,
      spineColor: "#3D3A36",
    },
  },
  {
    name: "Warm Linen (Relationships)",
    theme: {
      mode: "light" as const,
      accentColor: "#A66B4B",
      backgroundColor: "#F6EFE7",
      surfaceColor: "#ECE1D4",
      textColor: "#26211D",
      mutedTextColor: "#72655A",
      decorativeStyle: "warm" as const,
      layoutPreference: "classic" as const,
      spineColor: "#8E5A3E",
    },
  },
  {
    name: "Epic Charcoal (Mythology)",
    theme: {
      mode: "dark" as const,
      accentColor: "#B59A72",
      backgroundColor: "#1B1B19",
      surfaceColor: "#262522",
      textColor: "#F3EFE8",
      mutedTextColor: "#B2ACA1",
      decorativeStyle: "atmospheric" as const,
      layoutPreference: "immersive" as const,
      spineColor: "#2F2C27",
    },
  },
  {
    name: "Crimson Dawn (Literary)",
    theme: {
      mode: "dark" as const,
      accentColor: "#C87D5A",
      backgroundColor: "#241917",
      surfaceColor: "#31221F",
      textColor: "#F6EFE9",
      mutedTextColor: "#BFAEA2",
      decorativeStyle: "atmospheric" as const,
      layoutPreference: "immersive" as const,
      spineColor: "#6B2E26",
    },
  },
  {
    name: "Clean Slate (Business)",
    theme: {
      mode: "light" as const,
      accentColor: "#465868",
      backgroundColor: "#F4F6F8",
      surfaceColor: "#E5EBEF",
      textColor: "#1B242C",
      mutedTextColor: "#5F6B75",
      decorativeStyle: "geometric" as const,
      layoutPreference: "editorial" as const,
      spineColor: "#2E3C49",
    },
  },
];

export function BooksManager({
  books,
  genres,
  authorName,
  currency,
  currencySymbol,
  onChanged,
  onNotify,
  initialCreate = false,
  onConsumeCreate,
}: {
  books: Book[];
  genres: Genre[];
  authorName: string;
  currency: string;
  currencySymbol: string;
  onChanged: () => Promise<void>;
  onNotify: (msg: string) => void;
  initialCreate?: boolean;
  onConsumeCreate?: () => void;
}) {
  const [editing, setEditing] = useState<Book | null>(() =>
    initialCreate ? makeEmptyBook(genres[0]?.id || null, authorName) : null
  );
  const [themesText, setThemesText] = useState("");
  const [expectText, setExpectText] = useState("");
  const [galleryText, setGalleryText] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyBookId, setBusyBookId] = useState<string | null>(null);
  const [pricingBookId, setPricingBookId] = useState<string | null>(null);
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  React.useEffect(() => {
    if (initialCreate && !editing) {
      openEditor(makeEmptyBook(genres[0]?.id || null, authorName));
      onConsumeCreate?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCreate]);

  const sortedBooks = useMemo(
    () =>
      [...books].sort((a, b) => {
        if (a.heroFeatured !== b.heroFeatured) return a.heroFeatured ? -1 : 1;
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return a.sortOrder - b.sortOrder;
      }),
    [books]
  );

  const openEditor = (book: Book) => {
    setEditing(structuredClone(book));
    setThemesText(book.keyThemes.join("\n"));
    setExpectText(book.whatToExpect.join("\n"));
    setGalleryText(book.galleryImages.join("\n"));
    setPricingBookId(null);
  };

  const handleUpload = async (
    file: File,
    kind: "image" | "ebook",
    onSuccess: (urlOrPath: string) => void | Promise<void>
  ) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("kind", kind);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Upload failed.");
      } else {
        await onSuccess(kind === "ebook" ? data.path : data.url);
      }
    } finally {
      setUploading(false);
    }
  };

  const patchBookQuick = async (
    book: Book,
    patch: Partial<Book>,
    successMsg: string
  ) => {
    setBusyBookId(book.id);
    try {
      const res = await fetch(`/api/admin/books/${book.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        onNotify(err.error || "Unable to update book.");
      } else {
        onNotify(successMsg);
        await onChanged();
      }
    } finally {
      setBusyBookId(null);
    }
  };

  const openQuickPricing = (book: Book) => {
    if (pricingBookId === book.id) {
      setPricingBookId(null);
      return;
    }
    const drafts: Record<string, string> = {};
    book.formats.forEach((f) => {
      drafts[f.id] = (f.price / 100).toFixed(2);
    });
    setPriceDrafts(drafts);
    setPricingBookId(book.id);
  };

  const saveQuickPricing = async (book: Book) => {
    const updatedFormats = book.formats.map((f) => ({
      ...f,
      price: Math.max(0, Math.round((parseFloat(priceDrafts[f.id] ?? "") || 0) * 100)),
    }));
    await patchBookQuick(
      book,
      { formats: updatedFormats },
      `Updated pricing for “${book.title}”.`
    );
    setPricingBookId(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const payload: Book = {
        ...editing,
        slug: editing.slug.trim() || slugify(editing.title),
        keyThemes: themesText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        whatToExpect: expectText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        galleryImages: galleryText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      };
      const res = await fetch("/api/admin/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Failed to save book.");
      } else {
        onNotify(`Saved “${payload.title}”.`);
        setEditing(null);
        await onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Delete “${book.title}”? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/books/${book.id}`, { method: "DELETE" });
    if (res.ok) {
      onNotify(`Deleted “${book.title}”.`);
      await onChanged();
    }
  };

  const updateFormat = (index: number, patch: Partial<BookFormat>) => {
    if (!editing) return;
    const next = [...editing.formats];
    next[index] = { ...next[index], ...patch };
    setEditing({ ...editing, formats: next });
  };

  const addFormat = () => {
    if (!editing) return;
    setEditing({
      ...editing,
      formats: [
        ...editing.formats,
        {
          id: `fmt-${Date.now().toString(36)}`,
          bookId: editing.id,
          formatType: "hardcover",
          label: "Hardcover",
          price: 2800,
          compareAtPrice: null,
          inventoryCount: 25,
          isDigital: false,
          isAvailable: true,
          sortOrder: editing.formats.length + 1,
        },
      ],
    });
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#20201E]/12">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A66B4B]">
              Book Editor
            </p>
            <h2 className="font-serif text-3xl text-[#20201E]">
              {editing.title || "New Publication"}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="inline-flex items-center gap-1.5 border border-[#20201E]/25 bg-white px-4 py-2 text-xs uppercase tracking-[0.14em]"
            >
              <X className="w-3.5 h-3.5" />
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center gap-1.5 bg-[#20201E] text-[#F8F6F1] px-6 py-2.5 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? "Saving..." : "Save Book"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
          <div className="xl:col-span-8 space-y-6">
            {/* Core Metadata */}
            <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#20201E]">Book Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="editorial-label">Title *</label>
                  <input
                    required
                    value={editing.title}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        title: e.target.value,
                        slug: editing.slug || slugify(e.target.value),
                      })
                    }
                    className="editorial-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="editorial-label">Subtitle</label>
                  <input
                    value={editing.subtitle}
                    onChange={(e) =>
                      setEditing({ ...editing, subtitle: e.target.value })
                    }
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">URL Slug</label>
                  <input
                    value={editing.slug}
                    onChange={(e) =>
                      setEditing({ ...editing, slug: slugify(e.target.value) })
                    }
                    className="editorial-input font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="editorial-label">Author</label>
                  <input
                    value={editing.author}
                    onChange={(e) =>
                      setEditing({ ...editing, author: e.target.value })
                    }
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">Genre / Category</label>
                  <select
                    value={editing.genreId || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        genreId: e.target.value || null,
                      })
                    }
                    className="editorial-input"
                  >
                    <option value="">Uncategorized</option>
                    {genres.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="editorial-label">Status</label>
                  <select
                    value={editing.status}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        status: e.target.value as Book["status"],
                      })
                    }
                    className="editorial-input"
                  >
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden)</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex flex-wrap gap-6 pt-1 text-sm">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.featured}
                      onChange={(e) =>
                        setEditing({ ...editing, featured: e.target.checked })
                      }
                      className="accent-[#A66B4B]"
                    />
                    Pin as Featured Book
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.heroFeatured}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          heroFeatured: e.target.checked,
                        })
                      }
                      className="accent-[#A66B4B]"
                    />
                    Pin to Homepage Hero
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editing.coverHasTypography}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          coverHasTypography: e.target.checked,
                        })
                      }
                      className="accent-[#A66B4B]"
                    />
                    Thumbnail already has title text
                  </label>
                </div>
              </div>

              <div>
                <label className="editorial-label">Short Description</label>
                <textarea
                  rows={2}
                  value={editing.shortDescription}
                  onChange={(e) =>
                    setEditing({ ...editing, shortDescription: e.target.value })
                  }
                  className="editorial-input"
                />
              </div>
              <div>
                <label className="editorial-label">
                  Full Description (blank line for new paragraphs)
                </label>
                <textarea
                  rows={6}
                  value={editing.fullDescription}
                  onChange={(e) =>
                    setEditing({ ...editing, fullDescription: e.target.value })
                  }
                  className="editorial-input"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="editorial-label">ISBN</label>
                  <input
                    value={editing.isbn || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, isbn: e.target.value })
                    }
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">Pages</label>
                  <input
                    type="number"
                    value={editing.pages || ""}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        pages: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">Published Date</label>
                  <input
                    type="date"
                    value={editing.publishedDate || ""}
                    onChange={(e) =>
                      setEditing({ ...editing, publishedDate: e.target.value })
                    }
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">Sort Order</label>
                  <input
                    type="number"
                    value={editing.sortOrder}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sortOrder: Number(e.target.value) || 0,
                      })
                    }
                    className="editorial-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-label">Key Themes (one per line)</label>
                  <textarea
                    rows={4}
                    value={themesText}
                    onChange={(e) => setThemesText(e.target.value)}
                    className="editorial-input"
                  />
                </div>
                <div>
                  <label className="editorial-label">
                    What Readers Can Expect (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={expectText}
                    onChange={(e) => setExpectText(e.target.value)}
                    className="editorial-input"
                  />
                </div>
              </div>
            </div>

            {/* Formats, Pricing & Inventory */}
            <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-xl text-[#20201E]">
                  Formats, Pricing &amp; Inventory
                </h3>
                <button
                  type="button"
                  onClick={addFormat}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#A66B4B] hover:text-[#20201E]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Format
                </button>
              </div>
              <div className="space-y-3">
                {editing.formats.map((fmt, idx) => (
                  <div
                    key={fmt.id}
                    className="p-4 border border-[#20201E]/12 bg-[#F8F6F1]/60 space-y-3"
                  >
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                      <div>
                        <label className="editorial-label">Type</label>
                        <select
                          value={fmt.formatType}
                          onChange={(e) => {
                            const type = e.target.value as BookFormat["formatType"];
                            updateFormat(idx, {
                              formatType: type,
                              isDigital: type === "ebook" || type === "audiobook",
                            });
                          }}
                          className="editorial-input text-xs"
                        >
                          <option value="paperback">Paperback</option>
                          <option value="hardcover">Hardcover</option>
                          <option value="ebook">Ebook</option>
                          <option value="audiobook">Audiobook</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="editorial-label">Label</label>
                        <input
                          value={fmt.label}
                          onChange={(e) =>
                            updateFormat(idx, { label: e.target.value })
                          }
                          className="editorial-input text-xs"
                        />
                      </div>
                      <div>
                        <label className="editorial-label">Price ({currencySymbol})</label>
                        <input
                          type="number"
                          step="0.01"
                          value={(fmt.price / 100).toFixed(2)}
                          onChange={(e) =>
                            updateFormat(idx, {
                              price: Math.round(
                                (parseFloat(e.target.value) || 0) * 100
                              ),
                            })
                          }
                          className="editorial-input text-xs tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="editorial-label">Stock</label>
                        <input
                          type="number"
                          disabled={fmt.isDigital}
                          value={fmt.isDigital ? 9999 : fmt.inventoryCount}
                          onChange={(e) =>
                            updateFormat(idx, {
                              inventoryCount: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="editorial-input text-xs tabular-nums disabled:opacity-50"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={fmt.isAvailable}
                          onChange={(e) =>
                            updateFormat(idx, { isAvailable: e.target.checked })
                          }
                          className="accent-[#A66B4B]"
                        />
                        Available for sale
                      </label>

                      {fmt.isDigital && (
                        <div className="flex items-center gap-2">
                          <span className="text-[#77736D] truncate max-w-[180px]">
                            {fmt.digitalFilePath || "No file uploaded"}
                          </span>
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#20201E]/20 cursor-pointer hover:bg-[#EFEBE3]">
                            <Upload className="w-3 h-3" />
                            Upload PDF/EPUB
                            <input
                              type="file"
                              accept=".pdf,.epub,.txt"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  handleUpload(f, "ebook", (filePath) => {
                                    updateFormat(idx, { digitalFilePath: filePath });
                                    onNotify("Ebook uploaded securely.");
                                  });
                                }
                              }}
                            />
                          </label>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            formats: editing.formats.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-[#9E2A2B] hover:underline"
                      >
                        Remove format
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cover & Gallery Uploads */}
            <div className="bg-white border border-[#20201E]/10 p-6 space-y-4">
              <h3 className="font-serif text-xl text-[#20201E]">
                Thumbnail / Cover &amp; Gallery
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  value={editing.coverImageUrl}
                  onChange={(e) =>
                    setEditing({ ...editing, coverImageUrl: e.target.value })
                  }
                  placeholder="/images/... or uploaded URL"
                  className="editorial-input flex-1"
                />
                <label className="inline-flex items-center justify-center gap-2 border border-[#20201E]/25 px-5 py-2.5 text-xs uppercase tracking-[0.14em] cursor-pointer hover:bg-[#EFEBE3] shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Cover
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUpload(f, "image", (url) => {
                          setEditing({
                            ...editing,
                            coverImageUrl: url,
                            coverHasTypography: true,
                          });
                          onNotify("Cover thumbnail uploaded (duplicate text overlay disabled automatically).");
                        });
                      }
                    }}
                  />
                </label>
              </div>
              <div>
                <label className="editorial-label">
                  Gallery Image URLs (one per line)
                </label>
                <textarea
                  rows={2}
                  value={galleryText}
                  onChange={(e) => setGalleryText(e.target.value)}
                  className="editorial-input text-xs"
                />
              </div>
            </div>
          </div>

          {/* Right: Genre-Adaptive Design Engine Customizer + Live Preview */}
          <div className="xl:col-span-4 space-y-6">
            <div className="bg-white border border-[#20201E]/10 p-6 space-y-5 sticky top-6">
              <div>
                <h3 className="font-serif text-xl text-[#20201E]">
                  Live Book Identity Preview
                </h3>
                <p className="text-xs text-[#77736D] mt-1">
                  Customize this book&apos;s individual visual mood without changing the master brand.
                </p>
              </div>

              <div
                className="p-6 flex items-center justify-center border border-[#20201E]/10"
                style={{ backgroundColor: editing.visualTheme.surfaceColor }}
              >
                <div className="w-44">
                  <BookCover book={editing} size="md" />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        visualTheme: {
                          ...editing.visualTheme,
                          ...preset.theme,
                        },
                      })
                    }
                    className="text-[10px] px-2.5 py-1 border border-[#20201E]/15 bg-[#F8F6F1] hover:bg-[#20201E] hover:text-[#F8F6F1] transition-colors"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="editorial-label">Mood</label>
                  <select
                    value={editing.visualTheme.mode}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        visualTheme: {
                          ...editing.visualTheme,
                          mode: e.target.value as "light" | "dark",
                        },
                      })
                    }
                    className="editorial-input text-xs"
                  >
                    <option value="light">Light Editorial</option>
                    <option value="dark">Dark Atmospheric</option>
                  </select>
                </div>
                <div>
                  <label className="editorial-label">Decorative Style</label>
                  <select
                    value={editing.visualTheme.decorativeStyle}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        visualTheme: {
                          ...editing.visualTheme,
                          decorativeStyle: e.target
                            .value as Book["visualTheme"]["decorativeStyle"],
                        },
                      })
                    }
                    className="editorial-input text-xs"
                  >
                    <option value="minimal">Minimal</option>
                    <option value="editorial">Editorial</option>
                    <option value="atmospheric">Atmospheric</option>
                    <option value="geometric">Geometric</option>
                    <option value="warm">Warm</option>
                  </select>
                </div>

                {(
                  [
                    ["accentColor", "Accent"],
                    ["backgroundColor", "Background"],
                    ["surfaceColor", "Stage Surface"],
                    ["textColor", "Text"],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="editorial-label">{label}</label>
                    <div className="flex items-center gap-2 border border-[#20201E]/18 px-2 py-1.5 bg-white">
                      <input
                        type="color"
                        value={editing.visualTheme[key]}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            visualTheme: {
                              ...editing.visualTheme,
                              [key]: e.target.value,
                            },
                          })
                        }
                        className="w-6 h-6 cursor-pointer border-0 bg-transparent"
                      />
                      <span className="font-mono text-[11px]">
                        {editing.visualTheme[key]}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#20201E]/10 pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A66B4B] mb-1.5">
            Catalogue Management
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#20201E]">
            Books &amp; Editions
          </h2>
          <p className="text-sm text-[#77736D] mt-1">
            Add or delete titles, change cover thumbnails, adjust prices inline, and pin books to the hero or top of the bookshelf.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor(makeEmptyBook(genres[0]?.id || null, authorName))}
          className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add New Book
        </button>
      </div>

      <div className="space-y-4">
        {sortedBooks.map((book) => {
          const genre = genres.find((g) => g.id === book.genreId);
          const isBusy = busyBookId === book.id;
          const isPricing = pricingBookId === book.id;

          return (
            <div
              key={book.id}
              className={`bg-white border transition-colors ${
                book.heroFeatured
                  ? "border-[#A66B4B]/60 shadow-[0_6px_24px_-18px_rgba(166,107,75,0.6)]"
                  : book.featured
                  ? "border-[#B59A72]/60"
                  : "border-[#20201E]/10"
              }`}
            >
              <div className="p-5 flex flex-col lg:flex-row lg:items-center gap-5">
                {/* Clickable Cover Thumbnail with instant upload overlay */}
                <label
                  className="group relative w-20 shrink-0 cursor-pointer block"
                  title="Click to replace book cover thumbnail"
                >
                  <BookCover book={book} size="sm" showSpine={false} />
                  <span className="absolute inset-0 bg-[#20201E]/65 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-[#F8F6F1] text-[9px] uppercase tracking-[0.12em] gap-1">
                    <Camera className="w-4 h-4" />
                    Change
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={isBusy || uploading}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        handleUpload(f, "image", async (url) => {
                          await patchBookQuick(
                            book,
                            { coverImageUrl: url, coverHasTypography: true },
                            `Updated cover thumbnail for “${book.title}”.`
                          );
                        });
                      }
                      e.target.value = "";
                    }}
                  />
                </label>

                {/* Book Info */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-2xl text-[#20201E] leading-tight">
                      {book.title}
                    </h3>
                    {book.heroFeatured && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] px-2.5 py-0.5 bg-[#A66B4B] text-[#F8F6F1]">
                        <Pin className="w-2.5 h-2.5" /> Pinned to Hero
                      </span>
                    )}
                    {book.featured && (
                      <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] px-2.5 py-0.5 bg-[#EFEBE3] text-[#8B563A] border border-[#B59A72]/50">
                        <Star className="w-2.5 h-2.5 fill-current" /> Featured
                      </span>
                    )}
                    <span
                      className={`text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 ${
                        book.status === "published"
                          ? "bg-[#5C6F63]/15 text-[#3F5347]"
                          : "bg-[#EFEBE3] text-[#77736D]"
                      }`}
                    >
                      {book.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#77736D]">
                    {genre?.name || "Uncategorized"} ·{" "}
                    {book.formats
                      .map(
                        (f) =>
                          `${f.formatType}: ${formatCurrency(
                            f.price,
                            currencySymbol,
                            currency
                          )}`
                      )
                      .join("  ·  ")}
                  </p>

                  {/* Quick Author Controls */}
                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        patchBookQuick(
                          book,
                          { heroFeatured: !book.heroFeatured },
                          book.heroFeatured
                            ? `Unpinned “${book.title}” from homepage hero.`
                            : `Pinned “${book.title}” to the homepage hero.`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border transition-colors ${
                        book.heroFeatured
                          ? "bg-[#A66B4B] text-[#F8F6F1] border-[#A66B4B]"
                          : "bg-[#F8F6F1] text-[#4F4C46] border-[#20201E]/15 hover:border-[#A66B4B] hover:text-[#A66B4B]"
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                      {book.heroFeatured ? "Unpin Hero" : "Pin to Hero"}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        patchBookQuick(
                          book,
                          { featured: !book.featured },
                          book.featured
                            ? `Removed “${book.title}” from featured.`
                            : `Pinned “${book.title}” as featured.`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border transition-colors ${
                        book.featured
                          ? "bg-[#20201E] text-[#F8F6F1] border-[#20201E]"
                          : "bg-[#F8F6F1] text-[#4F4C46] border-[#20201E]/15 hover:border-[#20201E]"
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      {book.featured ? "Featured" : "Pin Featured"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openQuickPricing(book)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border transition-colors ${
                        isPricing
                          ? "bg-[#EFEBE3] border-[#20201E] text-[#20201E]"
                          : "bg-[#F8F6F1] text-[#4F4C46] border-[#20201E]/15 hover:border-[#20201E]"
                      }`}
                    >
                      <DollarSign className="w-3 h-3" />
                      Quick Price
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border border-[#20201E]/15 bg-[#F8F6F1] text-[#4F4C46] hover:border-[#20201E] cursor-pointer">
                      <Camera className="w-3 h-3" />
                      Thumbnail
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={isBusy || uploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            handleUpload(f, "image", async (url) => {
                              await patchBookQuick(
                                book,
                                { coverImageUrl: url, coverHasTypography: true },
                                `Updated cover thumbnail for “${book.title}”.`
                              );
                            });
                          }
                          e.target.value = "";
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        patchBookQuick(
                          book,
                          {
                            status:
                              book.status === "published" ? "draft" : "published",
                          },
                          book.status === "published"
                            ? `Moved “${book.title}” to drafts.`
                            : `Published “${book.title}” live.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] border border-[#20201E]/15 bg-[#F8F6F1] text-[#4F4C46] hover:border-[#20201E]"
                    >
                      {book.status === "published" ? (
                        <>
                          <EyeOff className="w-3 h-3" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3" /> Publish
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Right Primary Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/books/${book.slug}`}
                    target="_blank"
                    title="Preview live book page"
                    className="p-2.5 border border-[#20201E]/15 text-[#77736D] hover:text-[#20201E] hover:bg-[#EFEBE3]"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openEditor(book)}
                    className="inline-flex items-center gap-1.5 border border-[#20201E]/25 px-4 py-2 text-xs uppercase tracking-[0.12em] hover:bg-[#EFEBE3]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Full Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(book)}
                    aria-label={`Delete ${book.title}`}
                    className="p-2.5 border border-[#20201E]/15 text-[#77736D] hover:text-[#9E2A2B] hover:border-[#9E2A2B]/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Inline Quick Price Drawer */}
              {isPricing && (
                <div className="border-t border-[#20201E]/10 bg-[#F8F6F1] px-5 py-4 flex flex-wrap items-end gap-4">
                  {book.formats.map((fmt) => (
                    <div key={fmt.id} className="w-36">
                      <label className="editorial-label text-[10px]">
                        {fmt.formatType} ({currencySymbol})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={priceDrafts[fmt.id] ?? ""}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [fmt.id]: e.target.value,
                          }))
                        }
                        className="editorial-input text-sm tabular-nums"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={() => setPricingBookId(null)}
                      className="border border-[#20201E]/20 px-4 py-2.5 text-xs uppercase tracking-[0.12em] bg-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => saveQuickPricing(book)}
                      className="bg-[#20201E] text-[#F8F6F1] px-5 py-2.5 text-xs uppercase tracking-[0.14em] hover:bg-[#A66B4B]"
                    >
                      Save Prices
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
