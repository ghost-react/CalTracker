import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export default function NotFound() {
  return (
    <AppShell>
      <div className="mx-auto flex min-h-[60vh] max-w-[480px] flex-col items-center justify-center text-center">
        <h1 className="text-[32px] font-bold text-ink">404</h1>
        <p className="mt-2 text-[15px] font-medium text-ink">Page not found</p>
        <p className="mt-1 text-[13px] text-muted">
          The page you are looking for does not exist or has been moved.
        </p>

        <div className="mt-6 flex w-full max-w-[260px] flex-col gap-2">
          <Link
            href="/"
            className="flex h-11 w-full items-center justify-center rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-xs transition-opacity hover:opacity-90"
          >
            Back to Diary
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
