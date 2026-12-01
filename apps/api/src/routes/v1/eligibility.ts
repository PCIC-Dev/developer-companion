import { CheckEligibilitySchema } from "@pcic/shared";
import { Router } from "express";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";
import { validateBody } from "../../middleware/validate";

export const eligibilityRouter: Router = Router();

// POST /api/v1/eligibility/check
eligibilityRouter.post("/check", validateBody(CheckEligibilitySchema), async (req, res) => {
  const { email } = req.body as { email: string };
  const normalizedEmail = email.trim().toLowerCase();

  const { data, error } = await admin
    .from("eligible_students")
    .select("id")
    .ilike("email", normalizedEmail)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new AppError(500, "database_error", "Could not check student eligibility.");
  }

  res.status(200).json({
    eligibility: data ? "eligible" : "manual_review",
  });
});
