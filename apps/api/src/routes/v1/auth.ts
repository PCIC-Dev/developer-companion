import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";

const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  studentId: z.string().trim().min(3, "Enter your student ID."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must contain a letter.")
    .regex(/\d/, "Password must contain a number."),
});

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
  const { fullName, email, studentId, password } = parsed.data;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, student_id: studentId },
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

  const { error: memberErr } = await admin.from("members").insert({
    id: user.id,
    email,
    full_name: fullName,
    student_id: studentId,
    status: "active",
  });
  if (memberErr) {
    const { error: deleteErr } = await admin.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      throw new AppError(
        500,
        "signup_cleanup_failed",
        "Could not complete account creation. Please contact support.",
      );
    }
    if (memberErr.code === "23505") {
      throw new AppError(
        409,
        "already_registered",
        "This student ID or email is already registered.",
      );
    }
    throw new AppError(500, "signup_failed", "Could not save your details. Please try again.");
  }

  res.status(201).json({
    status: "registered",
    message: "Your account has been created. You can now sign in.",
  });
});
