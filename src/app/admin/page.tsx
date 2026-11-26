"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/AppShell";
import { Users, Camera, ArrowRightLeft, MessageSquare, AlertTriangle, ShieldCheck, RefreshCw } from "lucide-react";
import { AdminMetrics } from "@/app/api/admin/metrics/route";

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<AdminMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/metrics");
      if (!res.ok) throw new Error("Failed to load metrics");
      const data = await res.json();
      setMetrics(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error loading metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  return (
    <AppShell title="Admin Beta Metrics" mealType="Admin">
      <div className="relative mx-auto flex w-full max-w-[960px] flex-col gap-6 py-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                Beta Launch Telemetry
              </h1>
              <span className="rounded-full bg-accent/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink border border-accent/40">
                Phase 5
              </span>
            </div>
            <p className="mt-1 text-[13px] text-muted">
              Live operational health and conversion metrics across beta users.
            </p>
          </div>

          <button
            onClick={fetchMetrics}
            disabled={loading}
            className="flex min-h-[44px] items-center gap-2 self-start sm:self-auto rounded-pill border border-track bg-card px-4 text-[13px] font-semibold text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            aria-label="Refresh metrics"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Privacy Callout */}
        {error && (
          <div className="rounded-[16px] bg-amber/15 border border-amber/30 p-3 text-[13px] text-ink" role="alert">
            {error}
          </div>
        )}
        <div className="flex items-center gap-2.5 rounded-[16px] border border-glass-border bg-card/60 p-3.5 backdrop-blur-md text-[12px] text-muted">
          <ShieldCheck className="h-5 w-5 shrink-0 text-accent" />
          <span>
            <strong className="text-ink">Zero Personal Data Guarantee:</strong> This administrative view aggregates counts only. No emails, names, user identifiers, or meal photos are stored or queryable here.
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Total Signups */}
          <div className="relative rounded-[20px] border border-glass-border bg-card p-5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[13px] font-medium">Beta Signups</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-ink">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[36px] font-bold text-ink">
                {metrics ? metrics.totalSignups : "--"}
              </span>
              <span className="text-[12px] text-muted font-medium">/ 50 capacity</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Active invited beta cohort</p>
          </div>

          {/* 2. Total Scans */}
          <div className="relative rounded-[20px] border border-glass-border bg-card p-5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[13px] font-medium">Total AI Scans</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-ink">
                <Camera className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[36px] font-bold text-ink">
                {metrics ? metrics.totalScans : "--"}
              </span>
              <span className="text-[12px] text-muted font-medium">scans logged</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Meals identified via camera/upload</p>
          </div>

          {/* 3. Fallback Rate */}
          <div className="relative rounded-[20px] border border-glass-border bg-card p-5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[13px] font-medium">Fallback Rate</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-ink">
                <ArrowRightLeft className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[36px] font-bold text-ink">
                {metrics ? metrics.fallbackRate : "--"}
              </span>
              <span className="text-[12px] text-accent font-bold">Target: &le; 25%</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Manual searches vs AI scans</p>
          </div>

          {/* 4. Feedback Received */}
          <div className="relative rounded-[20px] border border-glass-border bg-card p-5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[13px] font-medium">User Feedback</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-ink">
                <MessageSquare className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[36px] font-bold text-ink">
                {metrics ? metrics.feedbackReceived : "--"}
              </span>
              <span className="text-[12px] text-muted font-medium">submissions</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Bug reports & user suggestions</p>
          </div>

          {/* 5. AI Errors */}
          <div className="relative rounded-[20px] border border-glass-border bg-card p-5 shadow-xs backdrop-blur-md">
            <div className="flex items-center justify-between text-muted">
              <span className="text-[13px] font-medium">AI Model Errors</span>
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber/20 text-ink">
                <AlertTriangle className="h-4 w-4 text-amber" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[36px] font-bold text-ink">
                {metrics ? metrics.aiErrorsCount : "--"}
              </span>
              <span className="text-[12px] text-muted font-medium">&lt; 15% ceiling</span>
            </div>
            <p className="mt-1 text-[11px] text-muted">Timeouts & safety policy blocks</p>
          </div>
        </div>

        {/* Beta Checklist Status */}
        <div className="mt-2 rounded-[20px] border border-track bg-card p-6">
          <h2 className="text-[16px] font-bold text-ink">Phase 5 Production Guardrails</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-[13px]">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">Free Daily Scan Limit:</span>
              <span className="text-muted">5 scans / day</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">AI Hard Daily Ceiling:</span>
              <span className="text-muted">20 scans / day</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">Reference Image Gen:</span>
              <span className="text-muted">10 new imgs / day</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-accent" />
              <span className="font-medium text-ink">Rate Limiting (Upstash):</span>
              <span className="text-muted">30 req / min</span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
