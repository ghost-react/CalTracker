import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function AboutEstimatesPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-[768px] space-y-6 pb-12 pt-2 text-ink">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">About Nutrition Estimates</h1>
          <p className="mt-1 text-xs text-muted">Transparency on how CalTracker calculates calories & macros</p>
        </div>

        <div className="rounded-2xl border border-accent/40 bg-accent/10 p-4 text-xs font-medium text-ink">
          💡 <strong>Core Principle:</strong> AI recognizes the food; verified nutritional tables calculate the numbers.
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-ink/90">
          <div>
            <h2 className="text-base font-semibold text-ink">1. How CalTracker Works</h2>
            <p className="mt-1 text-xs text-muted">
              Unlike apps that ask artificial intelligence to invent calorie counts directly (which frequently hallucinate), CalTracker uses a hybrid two-stage pipeline:
            </p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-xs text-muted">
              <li><strong>Visual Recognition:</strong> Our vision model identifies candidate foods and estimates portion weight in grams based on plate geometry.</li>
              <li><strong>Database Lookup:</strong> Each item is matched against verified nutritional composition tables (USDA FoodData Central and the Indian Food Composition Tables).</li>
              <li><strong>Deterministic Calculation:</strong> Calories and macronutrients are strictly calculated as <code>per_100g_value × grams / 100</code>.</li>
            </ol>
          </div>

          <div>
            <h2 className="text-base font-semibold text-ink">2. Why Estimates Differ from Lab Values</h2>
            <p className="mt-1 text-xs text-muted">
              Home-cooked meals and restaurant dishes naturally vary in oil, butter, sodium, and specific ingredient proportions. A bowl of Dal Tadka cooked with one tablespoon of ghee has a different caloric profile than one prepared with three tablespoons. CalTracker provides baseline estimates based on standard standardized recipes.
            </p>
          </div>

          <div>
            <h2 className="text-base font-semibold text-ink">3. Easy Portions Adjustment</h2>
            <p className="mt-1 text-xs text-muted">
              You are always in control. On every scan result screen, you can tap &ldquo;Edit portion&rdquo; to adjust grams, or select &ldquo;Enter manually&rdquo; if the preparation differs from what was identified.
            </p>
          </div>

          <div className="rounded-2xl border border-track bg-card p-4 text-xs text-muted">
            <h3 className="font-semibold text-ink">Important Medical Note</h3>
            <p className="mt-1">
              CalTracker is not a medical device. Individuals with diabetes, renal conditions, clinical allergies, or specific therapeutic diets should always consult their physician or registered dietitian.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/"
              className="inline-flex h-11 w-full items-center justify-center rounded-full bg-btn-bg text-xs font-semibold text-btn-fg"
            >
              Back to Diary
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
