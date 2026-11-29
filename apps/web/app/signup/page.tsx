"use client";

import { useState } from "react";
import Link from "next/link";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function SignUpPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function onSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch(`${API}/api/v1/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: f.get("fullName"),
          email: f.get("email"),
          studentId: f.get("studentId"),
          password: f.get("password"),
        }),
      });
      const body = (await res.json()) as { message?: string };
      if (!res.ok) setError(body.message ?? "Something went wrong. Please try again.");
      else setDone(body.message ?? "Your account has been created. You can now sign in.");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const input =
    "w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-neutral-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

  if (done) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="mb-3 text-2xl font-semibold">Account created</h1>
        <p>{done}</p>
        <Link className="mt-4 inline-block font-medium text-blue-600 hover:underline" href="/login">
          Go to login
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="mb-4 text-2xl font-semibold">Join PCIC</h1>
      <p className="mb-5 text-sm text-neutral-600 dark:text-neutral-300">
        Already have an account?{" "}
        <Link className="font-medium text-blue-600 hover:underline" href="/login">
          Log in
        </Link>
      </p>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm">Full name</span>
          <input name="fullName" required autoComplete="name" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Email address</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Student ID</span>
          <input name="studentId" required autoComplete="off" className={input} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">Password</span>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className={input}
          />
          <span className="text-xs opacity-70">
            At least 8 characters, with letters and numbers.
          </span>
        </label>
        {error && (
          <p
            role="alert"
            className="rounded-md bg-red-100 p-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Sign up"}
        </button>
      </form>
    </main>
  );
}
