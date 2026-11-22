import { ReactNode } from "react";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";

interface AppShellProps {
  children: ReactNode;
  mealType?: string;
  dateStr?: string;
}

/**
 * CalTracker App Shell (per UI Design Spec 3):
 * - Mobile-first column (390px, centered with max-width ~430px on larger screens)
 * - 20px padding left/right/top, 96px bottom padding to clear the 76px nav bar
 * - 16px flex gap between sections
 */
export function AppShell({ children, mealType, dateStr }: AppShellProps) {
  return (
    <div className="flex min-h-screen w-full justify-center bg-bg">
      <div className="flex min-h-screen w-full max-w-[430px] flex-col px-5 pt-5 pb-[96px]">
        <Header mealType={mealType} dateStr={dateStr} />
        <main className="mt-4 flex flex-1 flex-col gap-4">{children}</main>
        <BottomNav />
      </div>
    </div>
  );
}
