/**
 * PostHog Analytics Event Tracking Utility (Task 4.5)
 * Respects user privacy consent before emitting any analytics events.
 */

export type AnalyticsEvent =
  | { name: "signup_completed"; properties: { method: "email" | "google" } }
  | { name: "onboarding_completed"; properties: { goal: string; hasDeficit: boolean } }
  | { name: "scan_started"; properties: { clientTimestamp: string } }
  | {
      name: "scan_result_shown";
      properties: { confidenceBand: "high" | "medium" | "low"; itemCount: number; isFood: boolean };
    }
  | { name: "result_accepted_without_edit"; properties: { itemCount: number } }
  | { name: "result_edited"; properties: { edits: ("portion" | "alternative" | "delete")[] } }
  | { name: "fallback_to_manual"; properties: { reason: "low_confidence" | "user_choice" | "not_food" } }
  | { name: "entry_saved"; properties: { source: "ai" | "manual"; mealType: string; itemCount: number } }
  | { name: "entry_deleted"; properties: { entryId: string } }
  | { name: "theme_changed"; properties: { newTheme: "light" | "dark" | "system" } };

/**
 * Check if the user has given consent for optional product telemetry
 */
export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("caltracker_analytics_consent") === "true";
}

/**
 * Dispatch an analytics event if user has consented
 */
export function trackEvent(event: AnalyticsEvent) {
  if (!hasAnalyticsConsent()) {
    // Analytics strictly disabled until consent granted
    return;
  }

  if (process.env.NEXT_PUBLIC_POSTHOG_KEY && typeof window !== "undefined") {
    // window.posthog?.capture(event.name, event.properties);
    console.log(`[PostHog Tracked: ${event.name}]`, event.properties);
  }
}
