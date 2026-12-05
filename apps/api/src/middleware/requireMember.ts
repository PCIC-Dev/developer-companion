import type { RequestHandler } from "express";

import { admin } from "../lib/supabase";
import { AppError } from "./error";

export const requireMember: RequestHandler = async (req, _res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) {
    next(new AppError(401, "unauthenticated", "Sign in to continue."));
    return;
  }

  try {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) {
      next(new AppError(401, "unauthenticated", "Your session has expired. Sign in again."));
      return;
    }

    const { data: member, error: memberError } = await admin
      .from("members")
      .select("id, is_admin")
      .eq("id", data.user.id)
      .eq("status", "active")
      .maybeSingle();

    if (memberError) throw memberError;
    if (!member) {
      next(new AppError(403, "member_inactive", "An active member account is required."));
      return;
    }

    req.member = { id: member.id };
    req.role = member.is_admin ? "admin" : "member";
    next();
  } catch (error) {
    next(error);
  }
};
