import type { RequestHandler } from "express";

import { AppError } from "./error";

/**
 * Allows only authenticated administrators to continue.
 */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.member) {
    next(new AppError(401, "unauthenticated", "Authentication is required."));
    return;
  }

  if (req.role !== "admin") {
    next(new AppError(403, "forbidden", "Administrator access is required."));
    return;
  }

  next();
};
