"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { DEMO_ACCOUNTS } from "@/lib/demo-accounts";
import { getInitials } from "@/lib/format";

export function LoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function signIn(targetEmail: string, targetPassword: string, viaQuickCard = false) {
    setError(null);
    if (viaQuickCard) {
      setLoadingEmail(targetEmail);
    } else {
      setSubmitting(true);
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
    } finally {
      setLoadingEmail(null);
      setSubmitting(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void signIn(email, password, false);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8FC] px-4 py-12">
      <div className="w-full max-w-4xl">
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Ajaia Docs</h1>
            <p className="text-xs text-slate-500">Lightweight collaborative document workspace</p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Quick demo login cards */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-1 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">Reviewer Demo Accounts</h2>
            </div>
            <p className="mb-5 text-xs text-slate-500">
              Click any seeded account to sign in immediately and test owned vs. shared document workflows. Password for all accounts:{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                password123
              </code>
            </p>

            <div className="space-y-2.5">
              {DEMO_ACCOUNTS.map((acct) => {
                const isBusy = loadingEmail === acct.email;
                return (
                  <button
                    key={acct.email}
                    type="button"
                    disabled={loadingEmail !== null || submitting}
                    onClick={() => signIn(acct.email, acct.password, true)}
                    className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-60"
                  >
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                      style={{ backgroundColor: acct.avatarColor }}
                    >
                      {getInitials(acct.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">{acct.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {acct.email} · {acct.roleHint}
                      </p>
                    </div>
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                    ) : (
                      <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Standard credentials form */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Sign in with email</h2>
            <p className="mb-5 text-xs text-slate-500">
              Sessions are stored in a signed <code className="font-mono">HttpOnly</code> cookie.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Email address
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@ajaia.dev"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || loadingEmail !== null}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign in
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
