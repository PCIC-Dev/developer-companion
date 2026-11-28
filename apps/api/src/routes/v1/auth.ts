import { createClient } from "@supabase/supabase-js";
import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";

const ALLOWED_DOMAIN = "hu.edu.et";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  studentId: z.string().trim().min(3, "Enter your student ID."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must contain a letter.")
    .regex(/\d/, "Password must contain a number."),
  requestedDomainId: z.string().uuid().optional(),
  motivation: z.string().trim().max(1000).optional(),
});

// Anon client: signUp must go through it so Supabase sends the verification email.
function anonClient() {
  const key = process.env.SUPABASE_ANON_KEY;
  if (!key) throw new Error("SUPABASE_ANON_KEY is required for sign-up.");
  return createClient(process.env.SUPABASE_URL ?? "http://127.0.0.1:54321", key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export const authRouter: Router = Router();

authRouter.use(rateLimit({ windowMs: 60 * 60 * 1000, limit: 20 }));

authRouter.post("/signup", async (req, res) => {
  const parsed = signupSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new AppError(
      422,
      "validation_error",
      parsed.error.issues[0]?.message ?? "Invalid input.",
    );
  }
  const { fullName, email, studentId, password, requestedDomainId, motivation } = parsed.data;

  // Server-side university email check
  const domain = email.split("@")[1] ?? "";
  if (domain !== ALLOWED_DOMAIN && !domain.endsWith(`.${ALLOWED_DOMAIN}`)) {
    throw new AppError(
      422,
      "email_domain_not_allowed",
      `Please use your university email (ending in @${ALLOWED_DOMAIN}).`,
    );
  }

  const { data, error } = await anonClient().auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, student_id: studentId } },
  });

  if (error) {
    if (error.code === "weak_password") {
      throw new AppError(
        422,
        "weak_password",
        "Password is too weak. Use at least 8 characters with letters and numbers.",
      );
    }
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      throw new AppError(409, "email_taken", "An account with this email already exists.");
    }
    throw new AppError(502, "signup_failed", "Could not create the account. Please try again.");
  }

  const user = data.user;
  if (!user) throw new AppError(502, "signup_failed", "Could not create the account.");
  // With email confirmation on, Supabase hides duplicates by returning no identities.
  if (user.identities?.length === 0) {
    throw new AppError(409, "email_taken", "An account with this email already exists.");
  }

  const rollback = async () => {
    await admin.from("applications").delete().eq("member_id", user.id);
    await admin.from("members").delete().eq("id", user.id);
    await admin.auth.admin.deleteUser(user.id);
  };

  const { error: memberErr } = await admin.from("members").insert({
    id: user.id,
    email,
    full_name: fullName,
    student_id: studentId,
  });
  if (memberErr) {
    await rollback();
    if (memberErr.code === "23505") {
      throw new AppError(
        409,
        "already_registered",
        "This student ID or email is already registered.",
      );
    }
    throw new AppError(500, "signup_failed", "Could not save your details. Please try again.");
  }

  const { error: appErr } = await admin.from("applications").insert({
    member_id: user.id,
    requested_domain_id: requestedDomainId ?? null,
    motivation: motivation ?? null,
  });
  if (appErr) {
    await rollback();
    throw new AppError(500, "signup_failed", "Could not save your application. Please try again.");
  }

  res.status(201).json({
    status: "pending_verification",
    message:
      "Check your university email and click the verification link. An admin will then review your application.",
  });
});
