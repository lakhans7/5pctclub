import { cn } from "@/lib/utils";

/**
 * StatusPill (ADMIN_SPEC §6.1). Content-workflow state. Always shows the
 * status word — never colour alone.
 */
export type ContentStatus = "DRAFT" | "REVIEW" | "PUBLISHED" | "ARCHIVED";

const styles: Record<ContentStatus, { cls: string; label: string }> = {
  DRAFT: { cls: "bg-border-soft text-text-muted", label: "Draft" },
  REVIEW: { cls: "bg-amber-soft text-amber", label: "In Review" },
  PUBLISHED: { cls: "bg-teal-soft text-teal", label: "Published" },
  ARCHIVED: { cls: "bg-border-soft text-text-faint", label: "Archived" },
};

export function StatusPill({
  status,
  className,
}: {
  status: ContentStatus;
  className?: string;
}) {
  const s = styles[status];
  return (
    <span
      className={cn(
        "t-mono-tag inline-flex items-center rounded-[var(--radius-sm)] px-2 py-[3px]",
        s.cls,
        className,
      )}
    >
      {s.label}
    </span>
  );
}
