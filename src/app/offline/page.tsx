import Link from "next/link";
import { WifiOff } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function OfflinePage() {
  return (
    <AppShell>
      <div className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-track text-muted">
          <WifiOff className="h-8 w-8 text-ink" />
        </div>

        <h1 className="mt-4 text-[22px] font-bold text-ink">You are offline</h1>
        <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-muted">
          AI photo recognition and database searches require an active internet connection.
        </p>

        <div className="mt-6 flex w-full max-w-[300px] flex-col gap-2">
          <Link
            href="/"
            className="flex h-12 w-full items-center justify-center rounded-full bg-btn-bg text-xs font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
          >
            Retry Connection
          </Link>
          <Link
            href="/manual-entry"
            className="flex h-12 w-full items-center justify-center rounded-full border border-track bg-card text-xs font-semibold text-ink"
          >
            Go to Manual Entry
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
