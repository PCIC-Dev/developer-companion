import { Router } from "express";

import { healthRouter } from "./health";
import { applicationsRouter } from "./applications";

/**
 * API v1 router, mounted at /api/v1 by src/index.ts.
 */
export const v1Router: Router = Router();

v1Router.use("/health", healthRouter);
v1Router.use("/applications", applicationsRouter);
