"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { ArrowLeft, Check, Shield, Download, Trash2, LogOut, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const router = useRouter();
  const [goals, setGoals] = useState({ kcal: 2000, protein: 140, carbs: 200, fat: 65, units: "metric" });
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.goals) setGoals(data.goals);
      })
      .catch(console.error);

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email || null);
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(goals),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <AppShell mealType="Settings">
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 py-2">
        {/* Top Back */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 text-[14px] font-medium text-muted hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to Diary
          </Link>
          <span className="text-[13px] font-bold text-ink">Preferences</span>
        </div>

        {/* Account & Session */}
        <div className="flex items-center justify-between rounded-item bg-card p-4 shadow-xs border border-track">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-[15px] font-bold text-fixed-dark">
              {userEmail ? userEmail.charAt(0).toUpperCase() : <User className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-[15px] font-bold text-ink">Account</h3>
              <p className="text-[12px] text-muted">
                {userEmail ? `Signed in as ${userEmail}` : "Active Session"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 rounded-pill border border-track bg-bg px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-track/40"
          >
            <LogOut className="h-3.5 w-3.5 text-muted" /> Sign out
          </button>
        </div>

        {/* Theme Setting */}
        <div className="flex items-center justify-between rounded-item bg-card p-4 shadow-xs border border-track">
          <div>
            <h3 className="text-[15px] font-bold text-ink">Dark Mode</h3>
            <p className="text-[12px] text-muted">Toggle between light and dark themes</p>
          </div>
          <ThemeSwitch />
        </div>

        {/* Dietary Goals Form */}
        <form onSubmit={handleSave} className="rounded-item bg-card p-5 shadow-xs border border-track flex flex-col gap-4">
          <h2 className="text-[16px] font-bold text-ink">Daily Calorie & Macro Goals</h2>

          <div>
            <label className="text-[12px] font-medium text-muted">Daily Calorie Goal (kcal)</label>
            <input
              type="number"
              min="1200"
              max="6000"
              value={goals.kcal}
              onChange={(e) => setGoals({ ...goals, kcal: parseInt(e.target.value) || 1200 })}
              className="mt-1 h-[44px] w-full rounded-pill border border-track bg-bg px-3 text-[16px] font-bold text-ink focus:border-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-medium text-muted">Protein (g)</label>
              <input
                type="number"
                min="0"
                value={goals.protein}
                onChange={(e) => setGoals({ ...goals, protein: parseInt(e.target.value) || 0 })}
                className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[14px] font-bold text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted">Carbs (g)</label>
              <input
                type="number"
                min="0"
                value={goals.carbs}
                onChange={(e) => setGoals({ ...goals, carbs: parseInt(e.target.value) || 0 })}
                className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[14px] font-bold text-ink focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-medium text-muted">Fat (g)</label>
              <input
                type="number"
                min="0"
                value={goals.fat}
                onChange={(e) => setGoals({ ...goals, fat: parseInt(e.target.value) || 0 })}
                className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[14px] font-bold text-ink focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-2 flex min-h-[44px] items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-xs transition-opacity hover:opacity-90"
          >
            {savedSuccess ? (
              <>
                <Check className="h-4 w-4 text-accent" /> Saved!
              </>
            ) : (
              "Save Goals"
            )}
          </button>
        </form>

        {/* Phase 4: Privacy & Data controls */}
        <div className="rounded-item bg-card p-4 shadow-xs border border-track flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted" />
            <span className="text-[13px] font-bold text-ink">Data & Privacy</span>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-[13px] text-muted">Export my data as CSV</span>
            <a
              href="/api/account/export"
              download
              className="flex items-center gap-1 text-[12px] font-bold text-ink transition-opacity hover:opacity-80"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </a>
          </div>

          <div className="flex items-center justify-between py-1 border-t border-track/60">
            <span className="text-[13px] text-muted">Delete account and food photos</span>
            <button
              type="button"
              onClick={async () => {
                if (confirm("Are you sure you want to permanently delete your account and all meal data?")) {
                  const res = await fetch("/api/account/delete", { method: "POST" });
                  if (res.ok) {
                    await handleSignOut();
                  }
                }
              }}
              className="flex items-center gap-1 text-[12px] font-bold text-red-500 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
