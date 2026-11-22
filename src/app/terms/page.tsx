import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function TermsPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[768px] space-y-6 pb-12 pt-2 text-ink">
        <div className="rounded-2xl border border-amber/40 bg-amber/10 p-4 text-xs font-medium text-amber">
          ⚠️ <strong>LEGAL NOTICE:</strong> DRAFT DOCUMENT — Terms of Service draft requiring formal legal review prior to production availability.
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
          <p className="mt-1 text-xs text-muted">Last updated: 22 November 2026</p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-ink/90">
          <h2 className="text-base font-semibold text-ink">1. Acceptance of Terms</h2>
          <p className="text-xs text-muted">
            By accessing or using CalTracker, you agree to be bound by these Terms of Service. If you do not agree, please do not use the application.
          </p>

          <h2 className="text-base font-semibold text-ink">2. Medical & Nutrition Disclaimer</h2>
          <p className="text-xs text-muted">
            CalTracker is an informational tool for tracking personal dietary intake. <strong>Nutrition values, portion sizes, and calorie counts are computer-generated approximations and are NOT medical advice.</strong> CalTracker is not intended to diagnose, treat, cure, or prevent any health condition or eating disorder.
          </p>

          <h2 className="text-base font-semibold text-ink">3. User Conduct & Content</h2>
          <p className="text-xs text-muted">
            You agree only to capture or upload images of food or meals that you have the right to photograph. You must not upload offensive, illegal, or infringing content.
          </p>

          <h2 className="text-base font-semibold text-ink">4. Limitation of Liability</h2>
          <p className="text-xs text-muted">
            To the maximum extent permitted by applicable law, CalTracker and its developers shall not be liable for any direct, indirect, incidental, or consequential damages resulting from dietary decisions or reliance on estimated values.
          </p>

          <div className="pt-2">
            <Link
              href="/about-estimates"
              className="text-xs font-semibold text-accent underline underline-offset-4"
            >
              Read more about our Nutrition Estimation Methodology →
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
