"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrency } from "@/lib/format";
import { BookCover } from "@/components/ui/BookCover";

export function CartDrawer({
  currency,
  currencySymbol,
}: {
  currency: string;
  currencySymbol: string;
}) {
  const {
    cart,
    itemCount,
    subtotal,
    isCartOpen,
    closeCart,
    removeFromCart,
    updateQuantity,
  } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isCartOpen, closeCart]);

  const hasPhysical = cart.some((item) => !item.isDigital);

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div
          className="fixed inset-0 z-[80] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-[#20201E]/45 backdrop-blur-[2px]"
            onClick={closeCart}
          />

          {/* Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F8F6F1] shadow-2xl border-l border-[#20201E]/10"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-[#20201E]/10">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-[#A66B4B]" aria-hidden="true" />
                <h2 className="font-serif text-xl tracking-tight text-[#20201E]">
                  Your Bag
                </h2>
                <span className="text-xs text-[#77736D] font-sans ml-1">
                  ({itemCount})
                </span>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close shopping bag"
                className="p-2 -mr-2 text-[#20201E]/70 hover:text-[#20201E] transition-colors rounded-sm"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {cart.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center py-12">
                  <div className="w-14 h-14 rounded-full bg-[#EFEBE3] flex items-center justify-center mb-5">
                    <ShoppingBag className="w-6 h-6 text-[#77736D]" aria-hidden="true" />
                  </div>
                  <p className="font-serif text-2xl text-[#20201E] mb-2">
                    Your bookshelf bag is empty.
                  </p>
                  <p className="text-sm text-[#77736D] max-w-xs mb-8 leading-relaxed">
                    Explore our independent catalogue of psychology, literature, relationships, and retellings.
                  </p>
                  <Link
                    href="/books"
                    onClick={closeCart}
                    className="inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-6 py-3 text-xs uppercase tracking-[0.16em] hover:bg-[#A66B4B] transition-colors"
                  >
                    Explore Books
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#20201E]/10">
                  {cart.map((item) => (
                    <li
                      key={`${item.bookId}-${item.formatId}`}
                      className="flex gap-4 py-5 first:pt-1"
                    >
                      <Link
                        href={`/books/${item.bookSlug}`}
                        onClick={closeCart}
                        className="w-16 shrink-0"
                      >
                        <BookCover
                          size="sm"
                          showSpine={false}
                          book={{
                            title: item.title,
                            subtitle: "",
                            author: item.author,
                            coverImageUrl: item.coverImageUrl,
                            coverHasTypography: item.coverHasTypography,
                            visualTheme: {
                              mode: "light",
                              accentColor: item.accentColor,
                              backgroundColor: "#EFEBE3",
                              surfaceColor: "#EFEBE3",
                              textColor: "#20201E",
                              mutedTextColor: "#77736D",
                              decorativeStyle: "minimal",
                              layoutPreference: "editorial",
                              spineColor: item.spineColor,
                            },
                          }}
                        />
                      </Link>
                      <div className="flex flex-1 flex-col min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/books/${item.bookSlug}`}
                              onClick={closeCart}
                              className="font-serif text-base leading-snug text-[#20201E] hover:text-[#A66B4B] transition-colors line-clamp-2"
                            >
                              {item.title}
                            </Link>
                            <p className="text-xs text-[#77736D] mt-0.5">
                              {item.formatLabel}
                              {item.isDigital && " · Digital"}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(item.bookId, item.formatId)
                            }
                            aria-label={`Remove ${item.title} ${item.formatLabel}`}
                            className="p-1 text-[#77736D] hover:text-[#9E2A2B] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-auto pt-3 flex items-center justify-between">
                          {item.isDigital ? (
                            <span className="text-[11px] uppercase tracking-[0.1em] text-[#77736D]">
                              Qty: 1 (Digital license)
                            </span>
                          ) : (
                            <div className="inline-flex items-center border border-[#20201E]/20 bg-white">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.bookId,
                                    item.formatId,
                                    item.quantity - 1
                                  )
                                }
                                aria-label={`Decrease quantity of ${item.title}`}
                                className="px-2.5 py-1.5 text-[#20201E] hover:bg-[#EFEBE3] transition-colors"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-3 text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.bookId,
                                    item.formatId,
                                    item.quantity + 1
                                  )
                                }
                                aria-label={`Increase quantity of ${item.title}`}
                                disabled={item.quantity >= item.maxStock}
                                className="px-2.5 py-1.5 text-[#20201E] hover:bg-[#EFEBE3] disabled:opacity-35 transition-colors"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                          <span className="text-sm font-medium text-[#20201E] tabular-nums">
                            {formatCurrency(
                              item.unitPrice * item.quantity,
                              currencySymbol,
                              currency
                            )}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="border-t border-[#20201E]/10 bg-[#EFEBE3]/70 px-6 py-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#77736D]">Subtotal</span>
                    <span className="font-serif text-xl text-[#20201E] tabular-nums">
                      {formatCurrency(subtotal, currencySymbol, currency)}
                    </span>
                  </div>
                  <p className="text-xs text-[#77736D]">
                    {hasPhysical
                      ? "Shipping fees are calculated at checkout. Digital editions unlock upon verified payment."
                      : "Digital-only order — zero shipping fees. Download links release upon verified payment."}
                  </p>
                </div>

                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="flex w-full items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
