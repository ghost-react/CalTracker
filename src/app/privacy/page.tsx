import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function PrivacyPolicyPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[768px] space-y-6 pb-12 pt-2 text-ink">
        <div className="rounded-2xl border border-amber/40 bg-amber/10 p-4 text-xs font-medium text-amber">
          ⚠️ <strong>LEGAL NOTICE:</strong> DRAFT DOCUMENT — This policy reflects CalTracker&apos;s actual technical architecture and data flows. It requires formal legal counsel review prior to public launch.
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
          <p className="mt-1 text-xs text-muted">Last updated: 22 November 2026</p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-ink/90">
          <h2 className="text-base font-semibold text-ink">1. Overview</h2>
          <p>
            CalTracker (&ldquo;we&rdquo;, &ldquo;our&rdquo;) provides a mobile-first calorie and macronutrient tracking service. We treat food photos and personal nutrition logs as sensitive private information.
          </p>

          <h2 className="text-base font-semibold text-ink">2. Information We Collect</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-xs text-muted">
            <li><strong>Account Data:</strong> Email address and profile authentication credentials via Supabase Auth.</li>
            <li><strong>Meal Photos:</strong> Images uploaded or captured for food recognition. Photos have all EXIF and GPS location metadata stripped before analysis.</li>
            <li><strong>Nutrition Logs:</strong> Logged food items, portion estimates, custom food entries, and daily targets.</li>
          </ul>

          <h2 className="text-base font-semibold text-ink">3. Third-Party Data Processors</h2>
          <p className="text-xs text-muted">
            To provide the service, we share strictly necessary data with trusted infrastructure providers:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs text-muted">
            <li><strong>Vision AI (Google Gemini / Anthropic):</strong> Processes image buffers to detect food items. In production, we operate on paid-tier commercial agreements where customer images are <em>never</em> used to train public models.</li>
            <li><strong>Database & Storage (Supabase):</strong> Encrypted PostgreSQL storage and private media buckets.</li>
            <li><strong>Hosting (Vercel):</strong> Serverless application delivery and edge caching.</li>
            <li><strong>Error Monitoring (Sentry):</strong> Application error telemetry with PII and image data stripped.</li>
            <li><strong>Analytics (PostHog):</strong> Optional product telemetry loaded only after explicit user consent.</li>
          </ul>

          <h2 className="text-base font-semibold text-ink">4. Image Retention & Minimization</h2>
          <p className="text-xs text-muted">
            By default, original high-resolution photos are deleted once a meal entry is confirmed; only the transparent sticker cutout and an optimized 400px thumbnail are retained in your private folder. Unsaved draft photos are automatically deleted after 24 hours.
          </p>

          <h2 className="text-base font-semibold text-ink">5. Your Data Rights (Export & Deletion)</h2>
          <p className="text-xs text-muted">
            You maintain full ownership of your data. You may download a complete JSON export of your records at any time, or permanently delete your account, meal logs, and stored photos from our servers with immediate effect.
          </p>

          <div className="flex flex-col gap-2 pt-2">
            <a
              href="/api/account/export"
              className="inline-flex h-11 items-center justify-center rounded-full bg-track px-4 text-xs font-semibold text-ink hover:opacity-80"
            >
              Export My Data (JSON)
            </a>
            <Link
              href="/settings"
              className="inline-flex h-11 items-center justify-center rounded-full border border-red-500/30 text-xs font-semibold text-red-500 hover:bg-red-500/10"
            >
              Manage Account & Deletion
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
