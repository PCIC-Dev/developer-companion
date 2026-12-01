import { Router } from "express";

import { healthRouter } from "./health";
import { applicationsRouter } from "./applications";
import { eligibilityRouter } from "./eligibility";
import { registrationRouter } from "./registration";

/**
 * API v1 router, mounted at /api/v1 by src/index.ts.
 */
export const v1Router: Router = Router();

v1Router.use("/health", healthRouter);
v1Router.use("/applications", applicationsRouter);
v1Router.use("/eligibility", eligibilityRouter);
v1Router.use("/registration", registrationRouter);
