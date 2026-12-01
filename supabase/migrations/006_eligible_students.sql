-- Store the official PCIC student roster.
-- These students may not have Supabase Auth accounts yet.

CREATE TABLE public.eligible_students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    student_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Prevent duplicate email addresses (case-insensitive).
CREATE UNIQUE INDEX eligible_students_email_lower_uidx
ON public.eligible_students (LOWER(TRIM(email)));

-- Prevent duplicate student IDs (case-insensitive).
CREATE UNIQUE INDEX eligible_students_student_id_lower_uidx
ON public.eligible_students (LOWER(TRIM(student_id)));

-- Protect the official roster.
ALTER TABLE public.eligible_students
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.eligible_students
FROM anon, authenticated;

GRANT ALL ON public.eligible_students
TO service_role;