import type { ErrorRequestHandler, RequestHandler } from "express";

/** An error carrying an HTTP status and a machine-readable code. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

/** Reached when no route matched. */
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, "not_found", "Resource not found"));
};

/** Handles and logs API errors. */
export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  console.error("API ERROR DETAILS:", err);

  const status = err instanceof AppError ? err.status : 500;
  const code = err instanceof AppError ? err.code : "internal_error";
  const message = err instanceof AppError ? err.message : "Internal server error";

  res.status(status).json({
    code,
    message,
    requestId: String(req.id),
  });
};
