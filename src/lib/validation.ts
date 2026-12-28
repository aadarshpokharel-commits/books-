import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  name: z.string().trim().max(100).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  subject: z.string().trim().min(3, "Please enter a subject.").max(160),
  message: z
    .string()
    .trim()
    .min(10, "Please share a little more detail (at least 10 characters).")
    .max(4000),
});

export const reviewSchema = z.object({
  bookId: z.string().min(1),
  reviewerName: z.string().trim().min(2, "Please enter your name.").max(100),
  reviewerEmail: z.string().trim().email("Invalid email.").optional().or(z.literal("")),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(140).optional().default(""),
  comment: z
    .string()
    .trim()
    .min(12, "Please write at least 12 characters.")
    .max(2000),
});

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required.").max(120),
  customerEmail: z.string().trim().email("A valid email address is required."),
  customerPhone: z.string().trim().min(6, "Phone number is required.").max(30),
  addressLine1: z.string().trim().max(240).optional().default(""),
  addressLine2: z.string().trim().max(240).optional().default(""),
  city: z.string().trim().max(120).optional().default(""),
  state: z.string().trim().max(120).optional().default(""),
  postalCode: z.string().trim().max(30).optional().default(""),
  country: z.string().trim().max(120).optional().default(""),
  shippingMethod: z.string().min(1),
  paymentMethod: z.string().min(1),
  notes: z.string().trim().max(1000).optional().default(""),
  items: z
    .array(
      z.object({
        bookId: z.string().min(1),
        formatId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, "Your shopping bag is empty."),
});
