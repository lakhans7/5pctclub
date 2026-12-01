"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/Progress";

export interface TrackLessonVM {
  slug: string;
  title: string;
  estimatedMinutes: number;
  href: string;
  completed: boolean;
  current: boolean;
}
export interface TrackVM {
  id: string;
  title: string;
  summary: string;
  moduleTitle: string;
  lessons: TrackLessonVM[];
  pct: number;
}

/**
 * Learn accordion (IMPLEMENTATION_SPEC §3.2). Opening one track collapses the
 * others; expansion animates height; the current lesson is emphasised.
 */
export function TrackAccordion({ tracks }: { tracks: TrackVM[] }) {
  const firstOpen = tracks.find((t) => t.pct > 0 && t.pct < 100)?.id ?? tracks[0]?.id ?? null;
  const [openId, setOpenId] = useState<string | null>(firstOpen);

  return (
    <div className="space-y-3">
      {tracks.map((t) => {
        const open = openId === t.id;
        return (
          <div
            key={t.id}
            className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface"
          >
            <button
              onClick={() => setOpenId(open ? null : t.id)}
              aria-expanded={open}
              className="flex w-full items-center gap-3 p-4 text-left"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-indigo-soft font-[var(--font-display)] text-[13px] font-semibold text-indigo">
                {t.title.replace(/^Level (\d+).*/, "$1")}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate t-label-md">
                  {t.title.replace(/^Level \d+ · /, "")}
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <ProgressBar value={t.pct} tone={t.pct === 100 ? "teal" : "indigo"} />
                  <span className="t-mono-data shrink-0 text-text-faint">{t.pct}%</span>
                </span>
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden
                className={cn("shrink-0 text-text-faint transition-transform", open && "rotate-180")}
              >
                <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {open && (
              <ul className="border-t border-border">
                {t.lessons.map((l) => (
                  <li key={l.slug}>
                    <Link
                      href={l.href}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-border-soft"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border",
                          l.completed
                            ? "border-teal bg-teal text-white"
                            : "border-border-strong",
                        )}
                      >
                        {l.completed && (
                          <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="m2 5 2 2 4-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        )}
                      </span>
                      <span
                        className={cn(
                          "min-w-0 flex-1 truncate text-[13.5px]",
                          l.current ? "font-semibold text-indigo" : "text-text",
                        )}
                      >
                        {l.title}
                      </span>
                      <span className="t-mono-data shrink-0 text-text-faint">
                        {l.estimatedMinutes}m
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
