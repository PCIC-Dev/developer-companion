import { z } from "zod";

// Registration details submitted by a student.
export const CompleteRegistrationSchema = z.object({
  fullName: z.string().trim().min(2).max(120),

  studentId: z.string().trim().min(1).max(50),

  domainSlug: z.enum(["code_crafters", "cyber_security", "data_science"]),

  motivation: z.string().trim().max(1000).optional(),
});

export type CompleteRegistration = z.infer<typeof CompleteRegistrationSchema>;
