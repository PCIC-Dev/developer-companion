import { ApproveApplicationSchema, RejectApplicationSchema } from "@pcic/shared";
import { Router } from "express";

import { admin } from "../../lib/supabase";
import { AppError } from "../../middleware/error";
import { requireAdmin } from "../../middleware/requireAdmin";
import { requireMember } from "../../middleware/requireMember";
import { validateBody } from "../../middleware/validate";

/**
 * API routes for administrator application decisions.
 */
export const applicationsRouter: Router = Router();

// GET /api/v1/applications
applicationsRouter.get("/", requireMember, requireAdmin, async (_req, res) => {
  const { data, error } = await admin
    .from("applications")
    .select(
      `
        id,
        motivation,
        status,
        created_at,
        applicant:members!applications_member_id_fkey (
          id,
          full_name,
          email,
          student_id,
          year_of_study
        ),
        domain:domains!applications_requested_domain_id_fkey (
          id,
          name,
          slug
        )
      `,
    )
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error) {
    throw new AppError(500, "database_error", "Could not retrieve applications.");
  }

  res.status(200).json({ applications: data });
});

// POST /api/v1/applications/approve
applicationsRouter.post(
  "/approve",
  requireMember,
  requireAdmin,
  validateBody(ApproveApplicationSchema),
  async (req, res) => {
    const { applicationId } = req.body as { applicationId: string };

    // Confirm that the authenticated member exists.
    const member = req.member;

    if (!member) {
      throw new AppError(401, "unauthenticated", "Authentication is required.");
    }

    // Call the database function using the backend service_role client.
    const { error } = await admin.schema("public").rpc("approve_application", {
      p_application_id: applicationId,
      p_admin_id: member.id,
    });

    if (error) {
      if (error.code === "P0001") {
        throw new AppError(409, "application_decision_conflict", error.message);
      }

      throw new AppError(500, "database_error", "Could not approve application.");
    }

    res.status(200).json({ status: "approved" });
  },
);

// POST /api/v1/applications/reject
applicationsRouter.post(
  "/reject",
  requireMember,
  requireAdmin,
  validateBody(RejectApplicationSchema),
  async (req, res) => {
    const { applicationId, reason } = req.body as {
      applicationId: string;
      reason: string;
    };

    // Confirm that the authenticated member exists.
    const member = req.member;

    if (!member) {
      throw new AppError(401, "unauthenticated", "Authentication is required.");
    }

    // Call the database rejection function.
    const { error } = await admin.schema("public").rpc("reject_application", {
      p_application_id: applicationId,
      p_admin_id: member.id,
      p_reason: reason,
    });

    if (error) {
      if (error.code === "P0001") {
        throw new AppError(409, "application_decision_conflict", error.message);
      }

      throw new AppError(500, "database_error", "Could not reject application.");
    }

    res.status(200).json({ status: "rejected" });
  },
);
