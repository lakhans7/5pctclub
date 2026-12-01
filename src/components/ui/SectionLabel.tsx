import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Section heading (IMPLEMENTATION_SPEC §2.2): mono, uppercase, `textFaint`,
 * with an optional trailing action link.
 */
export function SectionLabel({
  children,
  action,
  className,
}: {
  children: React.ReactNode;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <div className={cn("mb-2.5 flex items-baseline justify-between gap-3", className)}>
      <span className="t-mono-label text-text-faint">{children}</span>
      {action && (
        <Link
          href={action.href}
          className="text-[12px] font-semibold text-indigo hover:underline"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
