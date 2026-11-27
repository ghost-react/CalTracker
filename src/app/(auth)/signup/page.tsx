"use client";

import { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { KeyRound } from "lucide-react";

export default function SignUpPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeEstimates, setAgreeEstimates] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    // Validate email format requiring domain and TLD (e.g. user@domain.com)
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email || !emailRegex.test(email.trim())) {
      setMessage("Please enter a valid email address with a domain (e.g. you@example.com).");
      setIsError(true);
      setLoading(false);
      return;
    }

    if (!password || password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      setIsError(true);
      setLoading(false);
      return;
    }

    if (!agreeTerms) {
      setMessage("You must agree to the Terms of Service and Privacy Policy to create an account.");
      setIsError(true);
      setLoading(false);
      return;
    }

    if (!agreeEstimates) {
      setMessage("Please acknowledge the nutrition estimates notice before continuing.");
      setIsError(true);
      setLoading(false);
      return;
    }

    if (!inviteCode.trim()) {
      setMessage("CalTracker is currently in invite-only beta. Please enter a beta invite code.");
      setIsError(true);
      setLoading(false);
      return;
    }

    try {
      // 1. Verify Invite Code
      const verifyRes = await fetch("/api/auth/verify-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: inviteCode.trim() }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.valid) {
        throw new Error(verifyData.error || "Invalid or expired beta invite code");
      }

      // 2. Account creation simulation (or Supabase auth call in production)
      await new Promise((resolve) => setTimeout(resolve, 600));
      setMessage("Beta invite verified! Account created successfully. Redirecting...");
      setIsError(false);
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to sign up");
      setIsError(true);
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
          <div className="flex items-center justify-between">
            <h1 className="text-[22px] font-bold text-ink">Join Beta</h1>
            <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink border border-accent/40">
              Invite Only
            </span>
          </div>
          <p className="mt-1 text-[13px] text-muted">
            CalTracker is currently open to invited beta testers.
          </p>

          <form onSubmit={handleSignUp} className="mt-6 flex flex-col gap-4">
            {/* Beta Invite Code Field */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signup-invite" className="flex items-center gap-1.5 text-[13px] font-medium text-ink">
                <KeyRound className="h-3.5 w-3.5 text-muted" />
                Beta Invite Code
              </label>
              <input
                id="signup-invite"
                type="text"
                required
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="BETA-XXXX-XXXX"
                className="h-[44px] rounded-pill border border-track bg-bg px-4 text-[14px] font-mono uppercase text-ink tracking-wider focus:border-ink focus:outline-none"
              />
            </div>

            {/* Email Field */}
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

            {/* Password Field */}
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

            {/* Legal Acceptance Checkbox 1: Terms & Privacy */}
            <div className="mt-2 flex items-start gap-2.5">
              <input
                id="agree-terms"
                type="checkbox"
                required
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-track text-ink focus:ring-ink"
              />
              <label htmlFor="agree-terms" className="text-[12px] leading-snug text-muted">
                I agree to the{" "}
                <Link href="/terms" target="_blank" className="font-semibold text-ink underline">
                  Terms of Service
                </Link>{" "}
                and acknowledge the{" "}
                <Link href="/privacy" target="_blank" className="font-semibold text-ink underline">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>

            {/* Legal Acceptance Checkbox 2: Nutrition Estimates Notice */}
            <div className="flex items-start gap-2.5">
              <input
                id="agree-estimates"
                type="checkbox"
                required
                checked={agreeEstimates}
                onChange={(e) => setAgreeEstimates(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-track text-ink focus:ring-ink"
              />
              <label htmlFor="agree-estimates" className="text-[12px] leading-snug text-muted">
                I understand that nutrition values are{" "}
                <Link href="/about-estimates" target="_blank" className="font-semibold text-ink underline">
                  approximations, not medical advice
                </Link>
                .
              </label>
            </div>

            {message && (
              <div
                className={`rounded-[12px] p-3 text-center text-[13px] font-medium ${
                  isError
                    ? "bg-amber/15 text-ink border border-amber/30"
                    : "bg-accent/20 text-ink border border-accent/40"
                }`}
                role="alert"
              >
                {message}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex min-h-[48px] items-center justify-center rounded-pill bg-btn-bg text-[15px] font-bold text-btn-fg transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Join Beta"}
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
