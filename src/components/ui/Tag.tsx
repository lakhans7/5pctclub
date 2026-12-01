import { cn } from "@/lib/utils";

/**
 * Tag (IMPLEMENTATION_SPEC §2.6). Mono, uppercase, always carries text —
 * never colour alone (§8).
 */
type TagTone = "done" | "easy" | "warning" | "medium" | "error" | "hard" | "info" | "neutral";

const tones: Record<TagTone, string> = {
  done: "bg-teal-soft text-teal",
  easy: "bg-teal-soft text-teal",
  warning: "bg-amber-soft text-amber",
  medium: "bg-amber-soft text-amber",
  error: "bg-danger-soft text-danger",
  hard: "bg-danger-soft text-danger",
  info: "bg-indigo-soft text-indigo",
  neutral: "bg-border-soft text-text-muted",
};

export function Tag({
  tone = "neutral",
  children,
  className,
}: {
  tone?: TagTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "t-mono-tag inline-flex items-center rounded-[var(--radius-sm)] px-2 py-[3px]",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Map a difficulty string to a Tag tone. */
export function difficultyTone(d: string): TagTone {
  const v = d.toLowerCase();
  if (v === "beginner" || v === "easy") return "easy";
  if (v === "advanced" || v === "hard") return "hard";
  return "medium";
}
