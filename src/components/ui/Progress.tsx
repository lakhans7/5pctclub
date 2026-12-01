"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { skillTone, toneVar, type SkillTone } from "@/lib/skill";

/**
 * ProgressBar (IMPLEMENTATION_SPEC §2.4). Height 6, `borderSoft` track,
 * fill colour derived from value unless `tone` is forced. Animates 0→value
 * once on first appear; reduce-motion renders the final value immediately
 * (handled by the global reduce-motion rule killing the transition).
 */
export function ProgressBar({
  value,
  skillName,
  tone,
  className,
  showValue = false,
  label,
}: {
  value: number;
  skillName?: string;
  tone?: SkillTone;
  className?: string;
  showValue?: boolean;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const resolvedTone = tone ?? skillTone(pct, skillName);
  const [filled, setFilled] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => setFilled(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);

  return (
    <div className={cn("flex w-full items-center gap-2", className)}>
      <div
        ref={barRef}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? (skillName ? `${skillName} ${pct}%` : `${pct}% complete`)}
        className="h-1.5 flex-1 overflow-hidden rounded-[4px] bg-border-soft"
      >
        <div
          className="h-full rounded-[4px] transition-[width] duration-1000 ease-[var(--ease-fill)]"
          style={{ width: `${filled}%`, background: toneVar(resolvedTone) }}
        />
      </div>
      {showValue && (
        <span className="t-mono-data w-9 shrink-0 text-right text-text-muted">
          {pct}%
        </span>
      )}
    </div>
  );
}

/**
 * ProgressRing (IMPLEMENTATION_SPEC §2.5). r=27, stroke 7, starts at 12 o'clock.
 * Centred label shows `current/target`.
 */
export function ProgressRing({
  current,
  target,
  size = 66,
  className,
}: {
  current: number;
  target: number;
  size?: number;
  className?: string;
}) {
  const r = 27;
  const stroke = 7;
  const circumference = 2 * Math.PI * r;
  const ratio = target > 0 ? Math.max(0, Math.min(1, current / target)) : 0;
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const id = requestAnimationFrame(() => setProgress(ratio));
    return () => cancelAnimationFrame(id);
  }, [ratio]);

  const box = (r + stroke) * 2;

  return (
    <div
      className={cn("relative shrink-0", className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(ratio * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`${current} of ${target}`}
    >
      <svg
        viewBox={`0 0 ${box} ${box}`}
        className="h-full w-full -rotate-90"
        aria-hidden
      >
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke="var(--color-border-soft)"
          strokeWidth={stroke}
        />
        <circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          stroke="var(--color-indigo)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
          style={{ transition: "stroke-dashoffset 1100ms var(--ease-fill)" }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-[var(--font-display)] text-[13px] font-semibold text-text">
        {current}/{target}
      </span>
    </div>
  );
}
