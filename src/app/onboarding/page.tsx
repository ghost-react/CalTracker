"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import {
  calculateDietaryGoals,
  lbsToKg,
  inchesToCm,
  MIN_CALORIE_TARGET,
  MINIMUM_AGE,
  ActivityLevel,
  WeightGoal,
} from "@/lib/nutrition/goals";
import { AlertCircle, Check, ArrowRight } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);

  // Form state
  const [units, setUnits] = useState<"metric" | "imperial">("metric");
  const [age, setAge] = useState<number>(26);
  const [sex, setSex] = useState<"male" | "female" | "prefer_not_to_say">("female");
  const [weight, setWeight] = useState<number>(65); // kg or lbs
  const [height, setHeight] = useState<number>(168); // cm or inches
  const [activityLevel, setActivityLevel] = useState<"sedentary" | "light" | "moderate" | "active" | "very_active">("moderate");
  const [goal, setGoal] = useState<"lose" | "maintain" | "gain">("lose");

  // Custom manual overrides
  const [customKcal, setCustomKcal] = useState<number | null>(null);

  // Normalized metric values
  const weightKg = units === "metric" ? weight : lbsToKg(weight);
  const heightCm = units === "metric" ? height : inchesToCm(height);

  // Calculate results live
  const calculated = calculateDietaryGoals({
    age,
    sex,
    heightCm,
    weightKg,
    activityLevel,
    goal,
    units,
  });

  const finalKcal = calculated.isUnder18 ? 0 : (customKcal ?? calculated.targetKcal);
  const finalProtein = calculated.isUnder18 ? 0 : calculated.targetProtein;
  const finalCarbs = calculated.isUnder18 ? 0 : calculated.targetCarbs;
  const finalFat = calculated.isUnder18 ? 0 : calculated.targetFat;

  const handleFinish = async () => {
    try {
      await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          age,
          kcal: finalKcal,
          protein: finalProtein,
          carbs: finalCarbs,
          fat: finalFat,
          units,
          isUnder18: age < MINIMUM_AGE,
        }),
      });
      router.push("/");
    } catch (err) {
      console.error(err);
      router.push("/");
    }
  };

  return (
    <AppShell mealType="Welcome">
      <div className="relative mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-between py-2">
        {/* Decorative glass blobs behind card on desktop */}
        <div
          className="pointer-events-none absolute -left-12 -top-8 hidden h-[190px] w-[190px] rounded-full bg-accent blur-[32px] lg:block"
          style={{ opacity: "var(--blob-opacity)" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-8 -right-8 hidden h-[170px] w-[170px] rounded-full bg-amber blur-[32px] lg:block"
          style={{ opacity: "var(--blob-opacity)" }}
          aria-hidden="true"
        />

        {/* Progress Dots */}
        <div className="flex items-center justify-between pb-4">
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all duration-300 ${
                  step === i
                    ? "w-8 bg-ink"
                    : step > i
                    ? "w-2 bg-accent"
                    : "w-2 bg-track"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="text-[13px] text-muted hover:text-ink underline"
          >
            Skip for now
          </button>
        </div>

        {/* STEP 1: Units & Age */}
        {step === 1 && (
          <div className="flex flex-col gap-6">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-muted">Step 1 of 5</span>
              <h1 className="text-[24px] font-bold text-ink mt-1">Let&apos;s personalize your goals</h1>
              <p className="text-[14px] text-muted mt-1">Select your unit system and enter your age.</p>
            </div>

            {/* Units Toggle */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUnits("metric")}
                className={`flex-1 rounded-pill py-3 text-[14px] font-bold transition-colors ${
                  units === "metric"
                    ? "bg-btn-bg text-btn-fg shadow-xs"
                    : "bg-card text-muted hover:text-ink border border-track"
                }`}
              >
                Metric (kg / cm)
              </button>
              <button
                type="button"
                onClick={() => setUnits("imperial")}
                className={`flex-1 rounded-pill py-3 text-[14px] font-bold transition-colors ${
                  units === "imperial"
                    ? "bg-btn-bg text-btn-fg shadow-xs"
                    : "bg-card text-muted hover:text-ink border border-track"
                }`}
              >
                Imperial (lbs / in)
              </button>
            </div>

            {/* Age Input */}
            <div className="rounded-item bg-card p-4 shadow-xs border border-track">
              <label htmlFor="onboarding-age" className="text-[13px] font-medium text-ink block">
                How old are you?
              </label>
              <div className="flex items-center gap-2 mt-2">
                <input
                  id="onboarding-age"
                  type="number"
                  min="1"
                  max="120"
                  value={age}
                  onChange={(e) => setAge(parseInt(e.target.value) || 0)}
                  className="h-[48px] w-full rounded-pill border border-track bg-bg px-4 text-[18px] font-bold text-ink focus:border-ink focus:outline-none"
                />
                <span className="text-[14px] text-muted font-medium pr-2">years</span>
              </div>

              {/* Safety notice for minors */}
              {age < MINIMUM_AGE && (
                <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber/15 p-3 text-[12px] text-ink border border-amber/30">
                  <AlertCircle className="h-4 w-4 text-amber flex-none mt-0.5" />
                  <span>
                    CalTracker does not automate calorie restriction goals for minors under 18. You can log meals freely without calorie targets.
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Sex & Body Metrics */}
        {step === 2 && (
          <div className="flex flex-col gap-5">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-muted">Step 2 of 5</span>
              <h1 className="text-[24px] font-bold text-ink mt-1">Height & Weight</h1>
              <p className="text-[14px] text-muted mt-1">Used to compute basal metabolic rate (Mifflin-St Jeor).</p>
            </div>

            {/* Biological Sex */}
            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-medium text-ink">Biological Sex (for metabolic rate)</label>
              <div className="grid grid-cols-3 gap-2">
                {(["female", "male", "prefer_not_to_say"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`rounded-pill py-2.5 px-2 text-[12px] font-bold capitalize transition-colors ${
                      sex === s
                        ? "bg-btn-bg text-btn-fg shadow-xs"
                        : "bg-card text-muted hover:text-ink border border-track"
                    }`}
                  >
                    {s === "prefer_not_to_say" ? "Decline" : s}
                  </button>
                ))}
              </div>
            </div>

            {/* Height & Weight Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-item bg-card p-3 shadow-xs border border-track">
                <label className="text-[12px] font-medium text-muted">Height ({units === "metric" ? "cm" : "inches"})</label>
                <input
                  type="number"
                  min="50"
                  max="250"
                  value={height}
                  onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
                  className="mt-1 h-[44px] w-full rounded-pill border border-track bg-bg px-3 text-[16px] font-bold text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="rounded-item bg-card p-3 shadow-xs border border-track">
                <label className="text-[12px] font-medium text-muted">Weight ({units === "metric" ? "kg" : "lbs"})</label>
                <input
                  type="number"
                  min="20"
                  max="300"
                  value={weight}
                  onChange={(e) => setWeight(parseFloat(e.target.value) || 0)}
                  className="mt-1 h-[44px] w-full rounded-pill border border-track bg-bg px-3 text-[16px] font-bold text-ink focus:border-ink focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Activity Level */}
        {step === 3 && (
          <div className="flex flex-col gap-4">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-muted">Step 3 of 5</span>
              <h1 className="text-[24px] font-bold text-ink mt-1">Activity Level</h1>
              <p className="text-[14px] text-muted mt-1">Estimates your total daily energy expenditure (TDEE).</p>
            </div>

            <div className="flex flex-col gap-2">
              {[
                { id: "sedentary", title: "Sedentary", desc: "Desk job, little to no exercise" },
                { id: "light", title: "Light Activity", desc: "Light exercise or sports 1–3 days/week" },
                { id: "moderate", title: "Moderate Activity", desc: "Moderate workouts 3–5 days/week" },
                { id: "active", title: "Very Active", desc: "Heavy exercise or physical job 6–7 days/week" },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setActivityLevel(lvl.id as ActivityLevel)}
                  className={`flex items-center justify-between rounded-item p-4 text-left transition-all ${
                    activityLevel === lvl.id
                      ? "bg-card border-2 border-accent shadow-sm"
                      : "bg-card border border-track hover:border-ink/50"
                  }`}
                >
                  <div>
                    <h3 className="text-[15px] font-bold text-ink">{lvl.title}</h3>
                    <p className="text-[12px] text-muted mt-0.5">{lvl.desc}</p>
                  </div>
                  {activityLevel === lvl.id && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-fixed-dark">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: Weight Goal */}
        {step === 4 && (
          <div className="flex flex-col gap-4">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-muted">Step 4 of 5</span>
              <h1 className="text-[24px] font-bold text-ink mt-1">What is your goal?</h1>
              <p className="text-[14px] text-muted mt-1">We adjust your daily calories safely and sustainably.</p>
            </div>

            <div className="flex flex-col gap-3">
              {[
                { id: "lose", title: "Lose Weight", desc: "Safe deficit (-500 kcal/day for ~0.5kg/week)" },
                { id: "maintain", title: "Maintain Weight", desc: "Eat at your metabolic maintenance (TDEE)" },
                { id: "gain", title: "Build Muscle", desc: "Clean surplus (+300 kcal/day for progressive gain)" },
              ].map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGoal(g.id as WeightGoal)}
                  className={`flex items-center justify-between rounded-item p-4 text-left transition-all ${
                    goal === g.id
                      ? "bg-card border-2 border-accent shadow-sm"
                      : "bg-card border border-track hover:border-ink/50"
                  }`}
                >
                  <div>
                    <h3 className="text-[15px] font-bold text-ink">{g.title}</h3>
                    <p className="text-[12px] text-muted mt-0.5">{g.desc}</p>
                  </div>
                  {goal === g.id && (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-fixed-dark">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 5: Final Review & Safety Targets */}
        {step === 5 && (
          <div className="flex flex-col gap-4">
            <div>
              <span className="text-[12px] font-bold uppercase tracking-wider text-muted">Step 5 of 5</span>
              <h1 className="text-[24px] font-bold text-ink mt-1">Your Daily Targets</h1>
              <p className="text-[14px] text-muted mt-1">Calculated with Mifflin-St Jeor. Adjust values if desired.</p>
            </div>

            {/* Target Card */}
            {calculated.isUnder18 ? (
              <div className="rounded-glass bg-card p-5 shadow-sm border border-track">
                <div className="flex items-center gap-2 text-amber font-semibold text-[14px]">
                  <AlertCircle className="h-4 w-4" />
                  <span>Calorie targets disabled for users under 18</span>
                </div>
                <p className="mt-2 text-[13px] text-muted leading-relaxed">
                  CalTracker does not recommend restrictive calorie targets for minors under age 18. You can use CalTracker freely to log your meals and discover nutritional composition without calorie constraint goals.
                </p>
              </div>
            ) : (
              <div className="rounded-glass bg-card p-5 shadow-sm border border-track">
                <span className="text-[12px] uppercase text-muted font-bold">Recommended Calorie Target</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <input
                    type="number"
                    min={MIN_CALORIE_TARGET}
                    max="5000"
                    value={finalKcal}
                    onChange={(e) => setCustomKcal(parseInt(e.target.value) || MIN_CALORIE_TARGET)}
                    className="h-[52px] w-32 rounded-pill border border-track bg-bg px-3 text-[28px] font-bold text-ink focus:border-ink focus:outline-none"
                  />
                  <span className="text-[16px] text-muted font-medium">kcal / day</span>
                </div>

                {/* Macro breakdown */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-track">
                  <div>
                    <span className="text-[11px] text-muted font-medium">Protein (25%)</span>
                    <div className="text-[16px] font-bold text-ink mt-0.5">{finalProtein}g</div>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted font-medium">Carbs (45%)</span>
                    <div className="text-[16px] font-bold text-ink mt-0.5">{finalCarbs}g</div>
                  </div>
                  <div>
                    <span className="text-[11px] text-muted font-medium">Fat (30%)</span>
                    <div className="text-[16px] font-bold text-ink mt-0.5">{finalFat}g</div>
                  </div>
                </div>
              </div>
            )}

            <p className="text-[11px] text-muted text-center">
              Nutrition values and calorie targets are approximations and not medical advice. Consult a physician for specific dietary requirements.
            </p>
          </div>
        )}

        {/* Bottom Navigation Buttons */}
        <div className="mt-8 flex gap-3">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-pill border border-track bg-card text-[14px] font-medium text-ink"
            >
              Back
            </button>
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep(step + 1)}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[15px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
            >
              <Check className="h-5 w-5" /> Start Tracking
            </button>
          )}
        </div>
      </div>
    </AppShell>
  );
}
