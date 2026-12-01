"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [domainSlug, setDomainSlug] = useState("code_crafters");
  const [motivation, setMotivation] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            fullName: fullName.trim(),
            studentId: studentId.trim(),
            domainSlug,
            motivation: motivation.trim(),
          },
        },
      });

      if (error) throw error;

      setSuccessMessage(
        "Account created. Please check your email and click the verification link.",
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg p-6">
      <h1 className="mb-2 text-2xl font-bold">Student Registration</h1>

      <p className="mb-6 text-sm text-gray-600">
        Create your account and verify your email to submit your application.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="fullName">Full name</label>
          <input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            minLength={2}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="email">University email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="studentId">Student ID</label>
          <input
            id="studentId"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            required
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            className="w-full rounded border p-2"
          />
        </div>

        <div>
          <label htmlFor="domain">Choose your domain</label>
          <select
            id="domain"
            value={domainSlug}
            onChange={(e) => setDomainSlug(e.target.value)}
            required
            className="w-full rounded border p-2"
          >
            <option value="code_crafters">Code Crafters</option>
            <option value="cyber_security">Cyber Security</option>
            <option value="data_science">Data Science</option>
          </select>
        </div>

        <div>
          <label htmlFor="motivation">Why do you want to join? (Optional)</label>
          <textarea
            id="motivation"
            value={motivation}
            onChange={(e) => setMotivation(e.target.value)}
            rows={4}
            className="w-full rounded border p-2"
          />
        </div>

        {errorMessage && <p className="text-sm text-red-600">{errorMessage}</p>}
        {successMessage && <p className="text-sm text-green-700">{successMessage}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded bg-blue-700 p-3 text-white disabled:opacity-50"
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
    </main>
  );
}
