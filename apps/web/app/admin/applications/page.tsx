"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

interface Application {
  id: string;
  motivation: string | null;
  status: string;
  created_at: string;
  applicant: {
    id: string;
    full_name: string;
    email: string;
    student_id: string;
    year_of_study: number | null;
  } | null;
  domain: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export default function AdminApplicationsPage() {
  const router = useRouter();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadApplications() {
    setLoading(true);
    setErrorMessage("");

    try {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch("http://localhost:4000/api/v1/applications", {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.status === 401 || response.status === 403) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        throw new Error("Could not load applications.");
      }

      const result = (await response.json()) as {
        applications: Application[];
      };

      setApplications(result.applications);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadApplications();
  }, []);

  async function decideApplication(applicationId: string, decision: "approve" | "reject") {
    setBusyId(applicationId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const supabase = createClient();

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const body =
        decision === "approve" ? { applicationId } : { applicationId, reason: reason.trim() };

      const response = await fetch(`http://localhost:4000/api/v1/applications/${decision}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(body),
      });

      const result = (await response.json()) as {
        message?: string;
      };

      if (!response.ok) {
        throw new Error(result.message ?? `Could not ${decision} application.`);
      }

      setSuccessMessage(
        decision === "approve"
          ? "Application approved successfully."
          : "Application rejected successfully.",
      );

      setRejectingId(null);
      setReason("");

      await loadApplications();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  }

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Application Reviews</h1>
            <p className="mt-2 text-slate-600">Review and manage pending member applications.</p>
          </div>

          <button
            onClick={logout}
            className="rounded-md border bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Log out
          </button>
        </header>

        {errorMessage && (
          <div className="mb-4 rounded-md bg-red-50 p-4 text-red-700">{errorMessage}</div>
        )}

        {successMessage && (
          <div className="mb-4 rounded-md bg-green-50 p-4 text-green-700">{successMessage}</div>
        )}

        {loading ? (
          <p className="text-slate-600">Loading applications...</p>
        ) : applications.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center">
            <h2 className="text-xl font-semibold text-slate-900">No pending applications</h2>
            <p className="mt-2 text-slate-600">
              New applications will appear here when students apply.
            </p>
            <button
              onClick={() => void loadApplications()}
              className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-white"
            >
              Refresh
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {applications.map((application) => (
              <article key={application.id} className="rounded-xl border bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      {application.applicant?.full_name ?? "Unknown applicant"}
                    </h2>
                    <p className="text-sm text-slate-600">{application.applicant?.email}</p>
                  </div>

                  <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-medium text-amber-800">
                    Pending
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-sm text-slate-500">Student ID</p>
                    <p className="font-medium text-slate-900">
                      {application.applicant?.student_id ?? "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Year of study</p>
                    <p className="font-medium text-slate-900">
                      {application.applicant?.year_of_study ?? "Not provided"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Requested domain</p>
                    <p className="font-medium text-slate-900">
                      {application.domain?.name ?? "Not specified"}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Application date</p>
                    <p className="font-medium text-slate-900">
                      {new Date(application.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm font-medium text-slate-500">Motivation</p>
                  <p className="mt-1 whitespace-pre-wrap text-slate-800">
                    {application.motivation || "No motivation provided."}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    disabled={busyId !== null}
                    onClick={() => void decideApplication(application.id, "approve")}
                    className="rounded-md bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800 disabled:opacity-50"
                  >
                    {busyId === application.id ? "Processing..." : "Approve"}
                  </button>

                  <button
                    disabled={busyId !== null}
                    onClick={() => {
                      setRejectingId(application.id);
                      setReason("");
                    }}
                    className="rounded-md border border-red-300 px-4 py-2 font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>

                {rejectingId === application.id && (
                  <div className="mt-4 rounded-lg bg-slate-50 p-4">
                    <label
                      htmlFor={`reason-${application.id}`}
                      className="mb-2 block text-sm font-medium text-slate-700"
                    >
                      Reason for rejection
                    </label>

                    <textarea
                      id={`reason-${application.id}`}
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      rows={3}
                      className="w-full rounded-md border p-3"
                      placeholder="Explain why this application is being rejected..."
                    />

                    <div className="mt-3 flex gap-3">
                      <button
                        disabled={!reason.trim() || busyId !== null}
                        onClick={() => void decideApplication(application.id, "reject")}
                        className="rounded-md bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-50"
                      >
                        Confirm rejection
                      </button>

                      <button
                        onClick={() => {
                          setRejectingId(null);
                          setReason("");
                        }}
                        className="rounded-md border px-4 py-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
