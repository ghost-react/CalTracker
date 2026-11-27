import { ReactNode } from "react";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";
import { TabletRail } from "./TabletRail";
import { Sidebar } from "./Sidebar";

interface AppShellProps {
  children: ReactNode;
  mealType?: string;
  title?: string;
  dateStr?: string;
}

/**
 * Responsive App Shell (Phone, Tablet, Desktop):
 * - Phone (<640px): 390px-centered fluid column, safe-area insets, fixed BottomNav with raised lime button.
 * - Tablet (640-1023px): Slim 72px left icon rail, content padded left by 72px.
 * - Desktop (>=1024px): 240px fixed left sidebar, content padded left by 240px, top bar inside content area.
 * - Fluid grid layout capped at 1200px max width.
 */
export function AppShell({ children, mealType, title, dateStr }: AppShellProps) {
  return (
    <div className="min-h-[100dvh] w-full bg-bg text-ink antialiased">
      {/* 1. Desktop Left Sidebar (>= 1024px) */}
      <Sidebar />

      {/* 2. Tablet Slim Left Rail (640px to 1023px) */}
      <TabletRail />

      {/* 3. Main Content Container */}
      <div className="flex min-h-[100dvh] flex-col overflow-x-hidden transition-all sm:pl-[72px] lg:pl-[240px]">
        <div className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col overflow-x-hidden px-4 pt-3 pb-[calc(88px+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-6 sm:pb-8 lg:px-10 lg:py-8 lg:gap-6">
          {/* Top Bar / Header */}
          <Header mealType={mealType} title={title} dateStr={dateStr} />

          {/* Page Main Content */}
          <main className="mt-4 flex flex-1 flex-col gap-4 sm:mt-6 sm:gap-6">
            {children}
          </main>
        </div>
      </div>

      {/* 4. Phone Bottom Navigation (<640px) */}
      <BottomNav />
    </div>
  );
}
