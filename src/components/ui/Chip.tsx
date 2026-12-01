"use client";

import { cn } from "@/lib/utils";

/**
 * Filter chip (IMPLEMENTATION_SPEC §2.7). Active = inverted (`text` bg / `bg` fg).
 * Render inside a horizontally scrollable row with 8px gaps.
 */
export function Chip({
  active,
  children,
  className,
  ...rest
}: {
  active?: boolean;
  children: React.ReactNode;
  className?: string;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-[var(--radius-pill)] px-4 text-[13px] font-semibold transition-colors",
        active
          ? "bg-text text-bg"
          : "border border-border bg-surface text-text-muted hover:text-text",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
