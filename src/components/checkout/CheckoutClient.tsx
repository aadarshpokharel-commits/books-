"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { PaymentMethodConfig, ShippingMethodOption } from "@/types/store";
import { useStore } from "@/components/providers/StoreProvider";
import { formatCurrency } from "@/lib/format";
import { BookCover } from "@/components/ui/BookCover";
import {
  AuthenticatedCustomer,
  CustomerAuthForm,
} from "@/components/account/CustomerAuthForm";

const formSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required."),
  customerEmail: z.string().trim().email("Enter a valid email address."),
  customerPhone: z.string().trim().min(6, "Phone number is required."),
  addressLine1: z.string().trim().optional(),
  addressLine2: z.string().trim().optional(),
  city: z.string().trim().optional(),
  state: z.string().trim().optional(),
  postalCode: z.string().trim().optional(),
  country: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

type CheckoutFormValues = z.infer<typeof formSchema>;

export function CheckoutClient({
  shippingMethods,
  paymentMethods,
  currency,
  currencySymbol,
  initialCustomer,
}: {
  shippingMethods: ShippingMethodOption[];
  paymentMethods: PaymentMethodConfig[];
  currency: string;
  currencySymbol: string;
  initialCustomer: AuthenticatedCustomer | null;
}) {
  const router = useRouter();
  const { cart, subtotal, clearCart } = useStore();
  const [customer, setCustomer] = useState<AuthenticatedCustomer | null>(
    initialCustomer
  );
  const hasPhysical = cart.some((item) => !item.isDigital);

  const enabledShipping = shippingMethods.filter((m) => m.enabled);
  const enabledPayments = useMemo(
    () =>
      paymentMethods.filter(
        (p) => p.enabled && (hasPhysical || p.id !== "cod")
      ),
    [paymentMethods, hasPhysical]
  );

  const [shippingMethodId, setShippingMethodId] = useState(
    enabledShipping[0]?.id || "standard"
  );
  const [paymentMethodId, setPaymentMethodId] = useState(
    enabledPayments[0]?.id || "bank_transfer"
  );
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedShipping = enabledShipping.find((m) => m.id === shippingMethodId);
  const shippingFee = hasPhysical ? selectedShipping?.fee ?? 0 : 0;
  const total = subtotal + shippingFee;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: {
      customerName: initialCustomer?.fullName || "",
      customerEmail: initialCustomer?.email || "",
      customerPhone: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
      notes: "",
    },
  });

  if (cart.length === 0) {
    return (
      <div className="border border-[#20201E]/12 bg-[#EFEBE3]/50 py-20 px-6 text-center max-w-xl mx-auto">
        <ShoppingBag className="w-8 h-8 text-[#77736D] mx-auto mb-4" />
        <h2 className="font-serif text-3xl text-[#20201E]">
          Your bag is currently empty.
        </h2>
        <p className="mt-2 text-sm text-[#5C5852]">
          Choose an edition from the bookstore to continue to checkout.
        </p>
        <Link
          href="/books"
          className="mt-6 inline-flex items-center gap-2 bg-[#20201E] text-[#F8F6F1] px-7 py-3 text-xs uppercase tracking-[0.18em] hover:bg-[#A66B4B] transition-colors"
        >
          Browse Bookstore
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    );
  }

  // STRICT CLIENT GATE (paired with server-side 401 gate on POST /api/orders)
  if (!customer) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7">
          <CustomerAuthForm
            heading="Sign In to Place Your Order"
            subtitle="Customers must sign in or create an account with a valid @gmail.com address before ordering. Your shopping bag is saved right here."
            onSuccess={(loggedIn) => {
              setCustomer(loggedIn);
              setValue("customerName", loggedIn.fullName);
              setValue("customerEmail", loggedIn.email);
            }}
          />
        </div>
        <aside className="lg:col-span-5 bg-white border border-[#20201E]/12 p-7 sm:p-8 space-y-5">
          <h3 className="font-serif text-2xl text-[#20201E]">
            Saved in Your Bag ({cart.length})
          </h3>
          <ul className="divide-y divide-[#20201E]/10 text-sm">
            {cart.map((item) => (
              <li
                key={`${item.bookId}-${item.formatId}`}
                className="py-3 flex justify-between gap-3"
              >
                <span className="truncate">
                  {item.quantity} × <strong>{item.title}</strong> ({item.formatType})
                </span>
                <span className="tabular-nums shrink-0">
                  {formatCurrency(
                    item.unitPrice * item.quantity,
                    currencySymbol,
                    currency
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between pt-3 border-t border-[#20201E]/10 text-sm">
            <span className="text-[#77736D]">Subtotal</span>
            <span className="font-serif text-xl tabular-nums">
              {formatCurrency(subtotal, currencySymbol, currency)}
            </span>
          </div>
        </aside>
      </div>
    );
  }

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitError("");
    if (
      hasPhysical &&
      (!values.addressLine1 || !values.city || !values.country)
    ) {
      setSubmitError(
        "Please complete your street address, city, and country for physical book shipping."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          shippingMethod: hasPhysical ? shippingMethodId : "digital",
          paymentMethod: paymentMethodId,
          items: cart.map((item) => ({
            bookId: item.bookId,
            formatId: item.formatId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Could not place order. Please review your entries.");
        setSubmitting(false);
        return;
      }
      clearCart();
      router.push(
        `/orders/${encodeURIComponent(data.order.orderNumber)}?email=${encodeURIComponent(
          data.order.customerEmail
        )}`
      );
    } catch {
      setSubmitError("Network error while submitting your order.");
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start"
      noValidate
    >
      {/* Left: Customer, Shipping, Payment */}
      <div className="lg:col-span-7 space-y-10">
        {/* Contact Details */}
        <section className="space-y-5">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#20201E] pb-3 border-b border-[#20201E]/12">
            1. Reader Details
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="sm:col-span-2">
              <label htmlFor="customerName" className="editorial-label">
                Full Name *
              </label>
              <input
                id="customerName"
                type="text"
                autoComplete="name"
                required
                aria-invalid={Boolean(errors.customerName)}
                className="editorial-input"
                {...register("customerName")}
              />
              {errors.customerName && (
                <p className="mt-1 text-xs text-[#9E2A2B]">
                  {errors.customerName.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="customerEmail" className="editorial-label">
                Verified Delivery Gmail *
              </label>
              <input
                id="customerEmail"
                type="email"
                autoComplete="email"
                readOnly
                value={customer.email}
                className="editorial-input bg-[#EFEBE3]/70 text-[#4F4C46] cursor-not-allowed"
              />
              <p className="mt-1 text-[11px] text-[#77736D]">
                Digital books and order receipts are delivered to this Gmail.
              </p>
            </div>

            <div>
              <label htmlFor="customerPhone" className="editorial-label">
                Phone Number *
              </label>
              <input
                id="customerPhone"
                type="tel"
                autoComplete="tel"
                required
                aria-invalid={Boolean(errors.customerPhone)}
                className="editorial-input"
                {...register("customerPhone")}
              />
              {errors.customerPhone && (
                <p className="mt-1 text-xs text-[#9E2A2B]">
                  {errors.customerPhone.message}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Shipping Address & Method */}
        {hasPhysical ? (
          <>
            <section className="space-y-5">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#20201E] pb-3 border-b border-[#20201E]/12">
                2. Shipping Address
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="addressLine1" className="editorial-label">
                    Street Address *
                  </label>
                  <input
                    id="addressLine1"
                    type="text"
                    autoComplete="address-line1"
                    required
                    className="editorial-input"
                    {...register("addressLine1")}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="addressLine2" className="editorial-label">
                    Apartment, Suite, or Landmark
                  </label>
                  <input
                    id="addressLine2"
                    type="text"
                    autoComplete="address-line2"
                    className="editorial-input"
                    {...register("addressLine2")}
                  />
                </div>
                <div>
                  <label htmlFor="city" className="editorial-label">
                    City *
                  </label>
                  <input
                    id="city"
                    type="text"
                    autoComplete="address-level2"
                    required
                    className="editorial-input"
                    {...register("city")}
                  />
                </div>
                <div>
                  <label htmlFor="state" className="editorial-label">
                    State / Province
                  </label>
                  <input
                    id="state"
                    type="text"
                    autoComplete="address-level1"
                    className="editorial-input"
                    {...register("state")}
                  />
                </div>
                <div>
                  <label htmlFor="postalCode" className="editorial-label">
                    Postal Code
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    autoComplete="postal-code"
                    className="editorial-input"
                    {...register("postalCode")}
                  />
                </div>
                <div>
                  <label htmlFor="country" className="editorial-label">
                    Country *
                  </label>
                  <input
                    id="country"
                    type="text"
                    autoComplete="country-name"
                    required
                    className="editorial-input"
                    {...register("country")}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl sm:text-3xl text-[#20201E] pb-3 border-b border-[#20201E]/12 flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#A66B4B]" aria-hidden="true" />
                3. Shipping Method
              </h2>
              <div className="space-y-3">
                {enabledShipping.map((method) => {
                  const active = shippingMethodId === method.id;
                  return (
                    <label
                      key={method.id}
                      className={`flex items-start justify-between gap-4 p-4 border cursor-pointer transition-colors ${
                        active
                          ? "border-[#A66B4B] bg-[#EFEBE3]/70"
                          : "border-[#20201E]/16 bg-white hover:border-[#20201E]/35"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="shippingMethod"
                          value={method.id}
                          checked={active}
                          onChange={() => setShippingMethodId(method.id)}
                          className="mt-1 accent-[#A66B4B]"
                        />
                        <div>
                          <p className="text-sm font-medium text-[#20201E]">
                            {method.label}
                          </p>
                          <p className="text-xs text-[#77736D] mt-0.5">
                            {method.estimatedDays} · {method.description}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-medium tabular-nums shrink-0">
                        {formatCurrency(method.fee, currencySymbol, currency)}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <section className="border border-[#20201E]/12 bg-[#EFEBE3]/55 p-6 text-sm text-[#4F4C46]">
            Your order contains only digital editions. No physical shipping
            address or delivery fee is required. Download links are released
            once payment is verified on the server.
          </section>
        )}

        {/* Payment Method */}
        <section className="space-y-4">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#20201E] pb-3 border-b border-[#20201E]/12 flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#A66B4B]" aria-hidden="true" />
            {hasPhysical ? "4. Payment Method" : "2. Payment Method"}
          </h2>
          <p className="text-xs text-[#77736D]">
            Only payment methods verified and enabled by the publisher are
            available. Online card gateways activate automatically once gateway
            credentials are configured in environment settings.
          </p>
          <div className="space-y-3">
            {enabledPayments.map((method) => {
              const active = paymentMethodId === method.id;
              return (
                <label
                  key={method.id}
                  className={`block p-4 border cursor-pointer transition-colors ${
                    active
                      ? "border-[#A66B4B] bg-[#EFEBE3]/70"
                      : "border-[#20201E]/16 bg-white hover:border-[#20201E]/35"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={active}
                      onChange={() => setPaymentMethodId(method.id)}
                      className="mt-1 accent-[#A66B4B]"
                    />
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-[#20201E]">
                        {method.label}
                      </p>
                      <p className="text-xs text-[#5C5852]">
                        {method.description}
                      </p>
                      {active && method.instructions && (
                        <p className="text-xs text-[#77736D] pt-2 border-t border-[#20201E]/10 mt-2 leading-relaxed">
                          {method.instructions}
                        </p>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* Optional Notes */}
        <div>
          <label htmlFor="notes" className="editorial-label">
            Order Notes (Optional)
          </label>
          <textarea
            id="notes"
            rows={3}
            placeholder="Gift inscription request, delivery instructions..."
            className="editorial-input"
            {...register("notes")}
          />
        </div>
      </div>

      {/* Right: Order Summary */}
      <aside className="lg:col-span-5">
        <div className="bg-[#EFEBE3] border border-[#20201E]/12 p-7 sm:p-9 sticky top-28 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#20201E]">Order Summary</h2>
            <Link
              href="/books"
              className="text-xs text-[#77736D] hover:text-[#20201E] inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3 h-3" />
              Add books
            </Link>
          </div>

          <ul className="divide-y divide-[#20201E]/10 max-h-[360px] overflow-y-auto pr-1">
            {cart.map((item) => (
              <li
                key={`${item.bookId}-${item.formatId}`}
                className="flex gap-3.5 py-4 first:pt-1"
              >
                <div className="w-12 shrink-0">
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
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-base leading-snug text-[#20201E] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#77736D]">
                    {item.formatLabel} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium tabular-nums shrink-0">
                  {formatCurrency(
                    item.unitPrice * item.quantity,
                    currencySymbol,
                    currency
                  )}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#20201E]/12 pt-5 space-y-2.5 text-sm">
            <div className="flex justify-between text-[#5C5852]">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {formatCurrency(subtotal, currencySymbol, currency)}
              </span>
            </div>
            <div className="flex justify-between text-[#5C5852]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {hasPhysical
                  ? formatCurrency(shippingFee, currencySymbol, currency)
                  : "Free (Digital)"}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-[#20201E]/12 text-[#20201E]">
              <span className="font-medium">Total Due</span>
              <span className="font-serif text-2xl tabular-nums">
                {formatCurrency(total, currencySymbol, currency)}
              </span>
            </div>
          </div>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 bg-[#9E2A2B]/10 border border-[#9E2A2B]/30 text-xs text-[#7A1E1F]"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#20201E] text-[#F8F6F1] py-4 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#A66B4B] transition-colors disabled:opacity-60"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            {submitting
              ? "Placing Order..."
              : `Place Order · ${formatCurrency(total, currencySymbol, currency)}`}
          </button>

          <p className="text-[11px] text-[#77736D] leading-relaxed text-center">
            Totals and inventory are re-verified on our server before your order
            number is issued.
          </p>
        </div>
      </aside>
    </form>
  );
}
