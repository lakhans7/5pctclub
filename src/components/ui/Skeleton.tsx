import { cn } from "@/lib/utils";

/**
 * Skeleton placeholder. Loading states use skeletons matching each card's
 * shape — never a spinner on the whole screen (IMPLEMENTATION_SPEC §3.1).
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "anim-skeleton rounded-[var(--radius-md)] bg-border-soft",
        className,
      )}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className,
}: {
  lines?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn("h-3", i === lines - 1 ? "w-2/3" : "w-full")}
        />
      ))}
    </div>
  );
}
