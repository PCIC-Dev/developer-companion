"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "../../../lib/supabase/client";

export default function CompleteRegistrationPage() {
  const started = useRef(false);
  const [message, setMessage] = useState("Completing your registration...");
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function completeRegistration() {
      try {
        const supabase = createClient();

        // 1. Get the verified student's session.
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (sessionError || !data.session) {
          throw new Error("Your session was not found. Please try signing in.");
        }

        const session = data.session;
        const metadata = session.user.user_metadata;

        // 2. Get the registration details saved during signup.
        const fullName = metadata.fullName;
        const studentId = metadata.studentId;
        const domainSlug = metadata.domainSlug;
        const motivation = metadata.motivation;

        if (!fullName || !studentId || !domainSlug) {
          throw new Error(
            "Your registration details are incomplete. Please contact the administrator.",
          );
        }

        // 3. Submit the registration to the API.
        const response = await fetch("http://localhost:4000/api/v1/registration/complete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            fullName,
            studentId,
            domainSlug,
            motivation,
          }),
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Registration could not be completed.");
        }

        setMessage(
          "Registration completed successfully! Your application is pending admin approval.",
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setMessage("");
      }
    }

    void completeRegistration();
  }, []);

  return (
    <main className="mx-auto max-w-xl p-8 text-center">
      <h1 className="mb-4 text-2xl font-bold">Registration Status</h1>

      {message && <p>{message}</p>}

      {error && <p className="text-red-600">{error}</p>}
    </main>
  );
}
