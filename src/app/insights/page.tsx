import { AppShell } from "@/components/AppShell";
import { BarChart2 } from "lucide-react";

export default function InsightsPage() {
  return (
    <AppShell mealType="Insights">
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-card shadow-sm text-ink">
          <BarChart2 className="h-8 w-8 text-ink" />
        </div>
        <div className="max-w-xs">
          <h2 className="text-[20px] font-bold text-ink">Insights Placeholder</h2>
          <p className="mt-2 text-[14px] text-muted">
            Weekly and monthly calorie trends, macro balances, and intake averages will be built in Phase 3.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
