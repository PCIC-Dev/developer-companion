import { Router } from "express";
import { ProfileUpdateSchema } from "@pcic/shared";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";
import { requireMember } from "../../middleware/requireMember";
import { validateBody } from "../../middleware/validate";

export const profileRouter: Router = Router();

profileRouter.put("/me", requireMember, validateBody(ProfileUpdateSchema), async (req, res) => {
  const memberId = req.member?.id;
  if (!memberId) throw new AppError(401, "unauthenticated", "Sign in to continue.");

  const { fullName, displayName, handle, yearOfStudy, bio, avatarUrl } = req.body as {
    fullName: string;
    displayName: string | null;
    handle: string | null;
    yearOfStudy: number | null;
    bio: string | null;
    avatarUrl: string | null;
  };

  const { data, error } = await admin
    .from("members")
    .update({
      full_name: fullName,
      display_name: displayName || null,
      handle: handle || null,
      year_of_study: yearOfStudy,
      bio: bio || null,
      avatar_url: avatarUrl,
    })
    .eq("id", memberId)
    .select("id, full_name, display_name, handle, year_of_study, bio, avatar_url")
    .single();

  if (error?.code === "23505") {
    throw new AppError(409, "handle_taken", "That username is already in use.");
  }
  if (error || !data) {
    throw new AppError(
      500,
      "profile_update_failed",
      "Could not save your profile. Please try again.",
    );
  }

  res.status(200).json({ profile: data });
});
