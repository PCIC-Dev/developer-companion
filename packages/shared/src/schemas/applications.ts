import { z } from "zod";

// Data required when an admin approves an application.
export const ApproveApplicationSchema = z.object({
  applicationId: z.string().uuid(),
});

// Data required when an admin rejects an application.
export const RejectApplicationSchema = z.object({
  applicationId: z.string().uuid(),
  reason: z.string().trim().min(1, "Rejection reason is required."),
});

// Data required to check student eligibility.
export const CheckEligibilitySchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

// TypeScript types inferred from the schemas.
export type ApproveApplication = z.infer<typeof ApproveApplicationSchema>;
export type RejectApplication = z.infer<typeof RejectApplicationSchema>;
export type CheckEligibility = z.infer<typeof CheckEligibilitySchema>;
