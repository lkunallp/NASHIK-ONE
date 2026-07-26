import { z } from "zod";

// ─── Complaint Form ─────────────────────────────────────────────────────────

export const complaintSchema = z.object({
  title: z
    .string()
    .min(10, "Title must be at least 10 characters")
    .max(100, "Title must be under 100 characters"),
  description: z
    .string()
    .min(30, "Please describe the issue in at least 30 characters")
    .max(1000, "Description must be under 1000 characters"),
  category: z.enum([
      "roads",
      "water",
      "electricity",
      "sanitation",
      "parks",
      "drainage",
      "streetlights",
      "encroachment",
      "noise",
      "other",
    ] as const,
    { error: "Please select a category" }
  ),
  ward: z.string().min(1, "Please select your ward"),
  address: z
    .string()
    .min(10, "Please provide a complete address")
    .max(200, "Address must be under 200 characters"),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid Indian mobile number")
    .optional()
    .or(z.literal("")),
  subCategory: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  isDraft: z.boolean().default(false).optional(),
  imageUrls: z.array(z.string()).default([]).optional(),
});

export type ComplaintFormData = z.infer<typeof complaintSchema>;

// ─── Login Form ─────────────────────────────────────────────────────────────

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// ─── Register Form ──────────────────────────────────────────────────────────

export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(60, "Name must be under 60 characters"),
    email: z.string().email("Please enter a valid email address"),
    phone: z
      .string()
      .regex(/^[6-9]\d{9}$/, "Please enter a valid Indian mobile number"),
    ward: z.string().min(1, "Please select your ward"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
        "Password must include uppercase, lowercase and a number"
      ),
    confirmPassword: z.string(),
    acceptTerms: z.literal(true, {
      error: "You must accept the terms to register",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

// ─── Profile Form ───────────────────────────────────────────────────────────

export const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email"),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Please enter a valid Indian mobile number")
    .optional()
    .or(z.literal("")),
  bio: z.string().max(200, "Bio must be under 200 characters").optional(),
  ward: z.string().optional(),
  language: z.enum(["en", "mr", "hi"]).optional(),
});

export type ProfileFormData = z.infer<typeof profileSchema>;
