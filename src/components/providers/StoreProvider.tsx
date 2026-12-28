"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CartItem } from "@/types/store";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";

const CART_STORAGE_KEY = "authors-edition-cart-v1";

interface StoreContextValue {
  cart: CartItem[];
  itemCount: number;
  subtotal: number;
  currency: string;
  currencySymbol: string;
  isCartOpen: boolean;
  isSearchOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  openSearch: () => void;
  closeSearch: () => void;
  addToCart: (item: CartItem, openDrawer?: boolean) => void;
  removeFromCart: (bookId: string, formatId: string) => void;
  updateQuantity: (bookId: string, formatId: string, quantity: number) => void;
  clearCart: () => void;
  notify: (message: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({
  children,
  initialCurrency = "USD",
  initialCurrencySymbol = "$",
}: {
  children: React.ReactNode;
  initialCurrency?: string;
  initialCurrencySymbol?: string;
}) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart, hydrated]);

  const notify = useCallback((message: string) => {
    setToast(message);
    const id = window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
    return () => window.clearTimeout(id);
  }, []);

  const addToCart = useCallback(
    (incoming: CartItem, openDrawer = true) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.bookId === incoming.bookId && i.formatId === incoming.formatId
        );
        if (idx >= 0) {
          const next = [...prev];
          const maxQty = incoming.isDigital ? 1 : Math.max(1, incoming.maxStock);
          const newQty = Math.min(maxQty, next[idx].quantity + incoming.quantity);
          next[idx] = { ...next[idx], quantity: newQty };
          return next;
        }
        return [
          ...prev,
          {
            ...incoming,
            quantity: incoming.isDigital
              ? 1
              : Math.min(Math.max(1, incoming.maxStock), incoming.quantity),
          },
        ];
      });
      notify(`Added “${incoming.title}” (${incoming.formatLabel}) to your bag`);
      if (openDrawer) setIsCartOpen(true);
    },
    [notify]
  );

  const removeFromCart = useCallback((bookId: string, formatId: string) => {
    setCart((prev) =>
      prev.filter((i) => !(i.bookId === bookId && i.formatId === formatId))
    );
  }, []);

  const updateQuantity = useCallback(
    (bookId: string, formatId: string, quantity: number) => {
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.bookId !== bookId || item.formatId !== formatId) return item;
            if (quantity <= 0) return null;
            const capped = item.isDigital
              ? 1
              : Math.min(Math.max(1, item.maxStock), quantity);
            return { ...item, quantity: capped };
          })
          .filter((item): item is CartItem => item !== null)
      );
    },
    []
  );

  const clearCart = useCallback(() => setCart([]), []);

  const itemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      itemCount,
      subtotal,
      currency: initialCurrency,
      currencySymbol: initialCurrencySymbol,
      isCartOpen,
      isSearchOpen,
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
      openSearch: () => setIsSearchOpen(true),
      closeSearch: () => setIsSearchOpen(false),
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      notify,
    }),
    [
      cart,
      itemCount,
      subtotal,
      initialCurrency,
      initialCurrencySymbol,
      isCartOpen,
      isSearchOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      notify,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-6 left-1/2 z-[90] -translate-x-1/2 px-4 w-full max-w-md flex justify-center"
      >
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-center gap-2.5 bg-[#20201E] text-[#F8F6F1] px-4 py-3 text-xs tracking-wide shadow-xl border border-[#F8F6F1]/10"
            >
              <Check className="w-3.5 h-3.5 text-[#B59A72] shrink-0" aria-hidden="true" />
              <span className="truncate">{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
