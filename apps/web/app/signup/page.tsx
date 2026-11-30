"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FieldError,
  Input,
  Label,
} from "@pcic/ui";
import { createClient } from "../../lib/supabase/client";

const DOMAINS = [
  {
    slug: "code_crafters",
    name: "Code Crafters",
    description: "Web and mobile application engineering",
  },
  {
    slug: "cyber_security",
    name: "Cyber Security",
    description: "Security fundamentals, tooling, defensive practice",
  },
  {
    slug: "data_science",
    name: "Data Science",
    description: "Data analysis, machine learning & visualisation",
  },
] as const;

export default function SignUpPage() {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [studentId, setStudentId] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("1");
  const [domain, setDomain] = useState<string>("code_crafters");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSignUp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    if (!fullName.trim() || !email.trim() || !studentId.trim() || !password) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            student_id: studentId.trim(),
            year_of_study: parseInt(yearOfStudy, 10),
            requested_domain: domain,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setLoading(false);
        return;
      }

      // Check if session was immediately established or email confirmation is needed
      if (data.session) {
        router.push("/");
        router.refresh();
      } else {
        setSuccess(true);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top nav bar — same as login */}
      <header className="border-b border-border bg-card px-6 py-4">
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-hero font-heading text-lg font-bold text-white">
            P
          </span>
          <div className="text-left">
            <span className="block font-heading text-base font-bold text-foreground">PCIC</span>
            <span className="block font-mono text-[0.6rem] uppercase tracking-wider text-muted-foreground">
              Developer Companion
            </span>
          </div>
        </Link>
      </header>

      <main className="flex flex-1 items-start justify-center px-4 py-12">
        <div className="w-full max-w-[520px]">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
          >
            ← Back to dashboard
          </Link>

          <Card className="border border-border/80 shadow-md">
            <CardHeader className="text-center">
              <CardTitle className="font-heading text-2xl">Apply for Membership</CardTitle>
              <CardDescription>
                Join the club, pick your learning domain, and start building your portfolio.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {success ? (
                <div className="rounded-2xl border border-primary/30 bg-primary/10 p-6 text-center">
                  <span className="mb-3 inline-grid size-12 place-items-center rounded-full bg-primary/20 text-2xl">
                    ✉️
                  </span>
                  <h3 className="font-heading text-xl font-semibold text-foreground">
                    Check your email
                  </h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    We sent a confirmation link to{" "}
                    <strong className="text-foreground">{email}</strong>. Please click the link in
                    your email to verify your address and activate your account.
                  </p>
                  <div className="mt-6">
                    <Link href="/login">
                      <Button variant="alt" className="w-full">
                        Return to Sign In
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {errorMessage && (
                    <div className="mb-5">
                      <FieldError>{errorMessage}</FieldError>
                    </div>
                  )}

                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div>
                      <Label htmlFor="fullName" className="mt-0">
                        Full Name *
                      </Label>
                      <Input
                        id="fullName"
                        placeholder="Jane Doe"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="email" className="mt-0">
                          Email Address *
                        </Label>
                        <Input
                          id="email"
                          type="email"
                          placeholder="jane@university.edu"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={loading}
                        />
                      </div>

                      <div>
                        <Label htmlFor="studentId" className="mt-0">
                          Student ID *
                        </Label>
                        <Input
                          id="studentId"
                          placeholder="U1234567"
                          required
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="yearOfStudy" className="mt-0">
                        Year of Study
                      </Label>
                      <select
                        id="yearOfStudy"
                        value={yearOfStudy}
                        onChange={(e) => setYearOfStudy(e.target.value)}
                        disabled={loading}
                        className="mt-2 flex min-h-11 w-full rounded-[12px] border-[1.5px] border-input bg-background px-[14px] py-2 text-base transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-[3px] focus-visible:ring-offset-background"
                      >
                        <option value="1">1st Year (Freshman)</option>
                        <option value="2">2nd Year (Sophomore)</option>
                        <option value="3">3rd Year (Junior)</option>
                        <option value="4">4th Year (Senior)</option>
                        <option value="5">5th Year+</option>
                        <option value="6">Postgraduate / Masters</option>
                      </select>
                    </div>

                    <div>
                      <Label className="mt-0">Primary Domain Track *</Label>
                      <div className="mt-2 grid grid-cols-1 gap-2.5">
                        {DOMAINS.map((d) => {
                          const isSelected = domain === d.slug;
                          return (
                            <div
                              key={d.slug}
                              onClick={() => !loading && setDomain(d.slug)}
                              className={`cursor-pointer rounded-xl border p-3.5 transition-all ${
                                isSelected
                                  ? "border-primary bg-primary/10 shadow-sm"
                                  : "border-border hover:bg-secondary/50"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-heading font-semibold text-foreground">
                                  {d.name}
                                </span>
                                {isSelected && (
                                  <span className="font-mono text-xs font-bold text-primary">
                                    ✓ Selected
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {d.description}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <Label htmlFor="password" className="mt-0">
                          Password *
                        </Label>
                        <Input
                          id="password"
                          type="password"
                          placeholder="At least 8 characters"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          disabled={loading}
                        />
                      </div>

                      <div>
                        <Label htmlFor="confirmPassword" className="mt-0">
                          Confirm Password *
                        </Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          placeholder="Re-enter password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                    </div>

                    <Button type="submit" className="mt-6 w-full" disabled={loading}>
                      {loading ? "Submitting application..." : "Submit Application"}
                    </Button>
                  </form>

                  <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-bold text-foreground underline underline-offset-4 hover:text-primary"
                    >
                      Sign in here
                    </Link>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
