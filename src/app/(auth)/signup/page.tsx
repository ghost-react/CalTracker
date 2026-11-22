"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      // In production, invoke supabase.auth.signUp({ email, password })
      await new Promise((resolve) => setTimeout(resolve, 500));
      setMessage("Account created! Check your email to confirm.");
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to sign up");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell mealType="Auth">
      <div className="relative mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center py-6">
        {/* Decorative glass blobs behind card on desktop */}
        <div
          className="pointer-events-none absolute -left-10 -top-10 hidden h-[180px] w-[180px] rounded-full bg-accent blur-[30px] lg:block"
          style={{ opacity: "var(--blob-opacity)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-10 -right-8 hidden h-[160px] w-[160px] rounded-full bg-amber blur-[30px] lg:block"
          style={{ opacity: "var(--blob-opacity)" }}
          aria-hidden="true"
        />

        <div className="relative rounded-glass bg-card p-6 sm:p-8 shadow-sm border border-track">
          <h1 className="text-[22px] font-bold text-ink">Create account</h1>
          <p className="mt-1 text-[13px] text-muted">Start tracking calories and macros in seconds</p>

          <form onSubmit={handleSignUp} className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-email" className="text-[13px] font-medium text-ink">
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-[44px] rounded-pill border border-track bg-bg px-4 text-[14px] text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-password" className="text-[13px] font-medium text-ink">
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-[44px] rounded-pill border border-track bg-bg px-4 text-[14px] text-ink focus:border-ink focus:outline-none"
              />
            </div>

            {message && (
              <div className="rounded-[12px] bg-accent/20 p-2 text-center text-[13px] font-medium text-ink">
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-[48px] items-center justify-center rounded-pill bg-btn-bg text-[15px] font-bold text-btn-fg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Sign up"}
            </button>
          </form>

          <div className="mt-6 text-center text-[13px] text-muted">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-ink underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
