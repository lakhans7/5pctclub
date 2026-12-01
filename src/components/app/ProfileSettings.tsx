"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useTheme, type ThemeChoice } from "@/components/providers/ThemeProvider";
import { Sheet } from "@/components/ui/Sheet";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

/** Settings list (IMPLEMENTATION_SPEC §3.4): theme choice persisted + re-themed
 *  without reload; log out behind a confirmation. */
export function ProfileSettings() {
  const { choice, setChoice } = useTheme();
  const [confirmOut, setConfirmOut] = useState(false);

  return (
    <div className="divide-y divide-border rounded-[var(--radius-2xl)] border border-border bg-surface">
      <div className="flex items-center justify-between gap-4 p-4">
        <div>
          <p className="t-label-md">Theme</p>
          <p className="t-body-sm text-text-faint">Follow system, or pick one.</p>
        </div>
        <div className="flex gap-1">
          {(["light", "dark", "system"] as ThemeChoice[]).map((c) => (
            <button
              key={c}
              onClick={() => setChoice(c)}
              className={cn(
                "rounded-[var(--radius-sm)] px-2.5 py-1.5 text-[12px] font-semibold capitalize",
                choice === c
                  ? "bg-text text-bg"
                  : "border border-border text-text-muted hover:text-text",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 p-4">
        <div>
          <p className="t-label-md">Notifications</p>
          <p className="t-body-sm text-text-faint">Reminders, streaks, new content.</p>
        </div>
        <span className="t-body-sm text-text-faint">Coming soon</span>
      </div>

      <div className="p-4">
        <button
          onClick={() => setConfirmOut(true)}
          className="text-[13.5px] font-semibold text-danger hover:underline"
        >
          Log out
        </button>
      </div>

      <Sheet
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Log out?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirmOut(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => signOut({ callbackUrl: "/" })}>
              Log out
            </Button>
          </div>
        }
      >
        <p className="t-body text-text-muted">
          You&apos;ll need to sign in again to pick up where you left off.
        </p>
      </Sheet>
    </div>
  );
}
