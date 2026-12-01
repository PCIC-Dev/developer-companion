import { CompleteRegistrationSchema } from "@pcic/shared";
import { Router } from "express";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";
import { validateBody } from "../../middleware/validate";

export const registrationRouter: Router = Router();

registrationRouter.post("/complete", validateBody(CompleteRegistrationSchema), async (req, res) => {
  // 1. Get the access token sent by the student.
  const authorization = req.header("Authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";

  if (!token) {
    throw new AppError(401, "unauthorized", "Authentication is required.");
  }

  // 2. Verify the token with Supabase.
  const { data: authData, error: authError } = await admin.auth.getUser(token);

  if (authError || !authData.user) {
    throw new AppError(401, "invalid_token", "Your session is invalid.");
  }

  const user = authData.user;

  // 3. Make sure the student verified their email.
  if (!user.email_confirmed_at) {
    throw new AppError(
      403,
      "email_not_verified",
      "Please verify your email before completing registration.",
    );
  }

  const email = user.email?.trim().toLowerCase();

  if (!email) {
    throw new AppError(400, "missing_email", "Your account has no email address.");
  }

  const { fullName, studentId, domainSlug, motivation } = req.body;

  // 4. Prevent duplicate registration.
  const { data: existingMember, error: existingError } = await admin
    .from("members")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (existingError) {
    throw new AppError(500, "database_error", "Could not check your registration.");
  }

  if (existingMember) {
    throw new AppError(409, "already_registered", "Your registration has already been completed.");
  }

  // 5. Find the selected domain.
  const { data: domain, error: domainError } = await admin
    .from("domains")
    .select("id")
    .eq("slug", domainSlug)
    .single();

  if (domainError || !domain) {
    throw new AppError(400, "invalid_domain", "The selected domain does not exist.");
  }

  // 6. Create the pending member.
  const { error: memberError } = await admin.from("members").insert({
    id: user.id,
    email,
    full_name: fullName,
    student_id: studentId,
    status: "pending",
    is_admin: false,
  });

  if (memberError) {
    if (memberError.code === "23505") {
      throw new AppError(
        409,
        "duplicate_registration_details",
        "This student ID or account is already registered.",
      );
    }

    throw new AppError(500, "database_error", "Could not create your member profile.");
  }

  // If a later step fails, remove the member.
  // Related records are removed automatically by the database cascade.
  const cleanupMember = async () => {
    const { error } = await admin.from("members").delete().eq("id", user.id);

    if (error) {
      console.error("Registration cleanup failed:", error);
    }
  };

  // 7. Add the member to their selected domain.
  const { error: membershipError } = await admin.from("member_domains").insert({
    member_id: user.id,
    domain_id: domain.id,
    role: "member",
    is_primary: true,
  });

  if (membershipError) {
    await cleanupMember();
    throw new AppError(500, "database_error", "Could not complete domain registration.");
  }

  // 8. Create the pending application.
  const { error: applicationError } = await admin.from("applications").insert({
    member_id: user.id,
    requested_domain_id: domain.id,
    motivation: motivation ?? null,
    status: "pending",
  });

  if (applicationError) {
    await cleanupMember();
    throw new AppError(500, "database_error", "Could not submit your application.");
  }

  // 9. Confirm successful registration.
  res.status(201).json({
    message: "Registration completed successfully. Your application is pending admin approval.",
    status: "pending",
  });
});
