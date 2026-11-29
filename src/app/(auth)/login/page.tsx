"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirectTo") || "/";
  const callbackError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(
    callbackError === "auth_callback_failed"
      ? "Authentication link expired or invalid. Please sign in again."
      : null
  );
  const [isError, setIsError] = useState(Boolean(callbackError));

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    setIsError(false);

    try {
      const supabase = createClient();
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";

      // In local demo mode if credentials are placeholder
      if (supabaseUrl.includes("placeholder") || !supabaseUrl) {
        setMessage("Demo Mode: Supabase credentials are placeholder in .env.local. Redirecting...");
        setTimeout(() => {
          router.push(redirectTo);
          router.refresh();
        }, 600);
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw error;
      }

      if (data.user) {
        router.push(redirectTo);
        router.refresh();
      }
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to sign in");
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setOauthLoading(true);
    setMessage(null);
    setIsError(false);

    try {
      const supabase = createClient();
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";

      if (supabaseUrl.includes("placeholder") || !supabaseUrl) {
        setMessage("Demo Mode: Supabase credentials are placeholder in .env.local.");
        setIsError(true);
        setOauthLoading(false);
        return;
      }

      const callbackUrl = new URL("/auth/callback", window.location.origin);
      if (redirectTo && redirectTo !== "/") {
        callbackUrl.searchParams.set("next", redirectTo);
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl.toString(),
        },
      });

      if (error) throw error;
    } catch (err: unknown) {
      setMessage(err instanceof Error ? err.message : "Failed to initialize Google sign in");
      setIsError(true);
      setOauthLoading(false);
    }
  };

  return (
    <div className="relative rounded-glass bg-card p-6 sm:p-8 shadow-sm border border-track">
      <h1 className="text-[22px] font-bold text-ink">Welcome back</h1>
      <p className="mt-1 text-[13px] text-muted">Sign in to track your meals and macros</p>

      {/* Google OAuth Button */}
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading || oauthLoading}
          className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-pill border border-track bg-bg text-[14px] font-medium text-ink transition-colors hover:bg-track/30 disabled:opacity-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{oauthLoading ? "Connecting..." : "Continue with Google"}</span>
        </button>

        <div className="relative my-1 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-track" />
          </div>
          <span className="relative bg-card px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
            or email
          </span>
        </div>
      </div>

      <form onSubmit={handleLogin} className="mt-3 flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-email" className="text-[13px] font-medium text-ink">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-[44px] rounded-pill border border-track bg-bg px-4 text-[14px] text-ink focus:border-ink focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="login-password" className="text-[13px] font-medium text-ink">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="h-[44px] rounded-pill border border-track bg-bg px-4 text-[14px] text-ink focus:border-ink focus:outline-none"
          />
        </div>

        {message && (
          <div
            className={`rounded-[12px] p-2.5 text-center text-[13px] font-medium ${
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
          disabled={loading || oauthLoading}
          className="mt-2 flex min-h-[48px] items-center justify-center rounded-pill bg-btn-bg text-[15px] font-bold text-btn-fg transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <div className="mt-6 text-center text-[13px] text-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-ink underline">
          Sign up
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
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

        <Suspense
          fallback={
            <div className="rounded-glass bg-card p-8 text-center text-muted border border-track">
              Loading sign in...
            </div>
          }
        >
          <LoginForm />
        </Suspense>
      </div>
    </AppShell>
  );
}
