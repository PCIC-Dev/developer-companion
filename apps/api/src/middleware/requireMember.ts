import type { RequestHandler } from "express";

import { AppError } from "./error";
import { admin } from "../lib/supabase";

/**
 * Authentication middleware.
 * Verifies the Supabase access token and identifies the member.
 */
export const requireMember: RequestHandler = async (req, _res, next) => {
  try {
    // 1. Read the access token from the Authorization header.
    const authorization = req.headers.authorization;
    const token = authorization?.replace(/^Bearer\s+/i, "");

    if (!token || token === authorization) {
      throw new AppError(401, "unauthenticated", "A valid access token is required.");
    }

    // 2. Ask Supabase to verify the access token.
    const { data, error } = await admin.auth.getUser(token);

    if (error || !data.user) {
      console.error("Supabase token verification failed:", {
        message: error?.message,
        status: error?.status,
        code: error?.code,
      });

      throw new AppError(401, "unauthenticated", "Invalid access token.");
    }

    // 3. Find the member in the database.
    const { data: member, error: memberError } = await admin
      .from("members")
      .select("id, status, is_admin")
      .eq("id", data.user.id)
      .maybeSingle();

    if (memberError) {
      throw new AppError(500, "database_error", "Could not verify member.");
    }

    if (!member) {
      throw new AppError(403, "forbidden", "Member account not found.");
    }

    if (member.status !== "active") {
      throw new AppError(403, "forbidden", "Your member account is not active.");
    }

    // 4. Attach the authenticated member to the request.
    req.member = { id: member.id };
    req.role = member.is_admin ? "admin" : "member";

    next();
  } catch (error) {
    next(error);
  }
};
