import { Skeleton } from "@/components/ui/Skeleton";

/** Loading state (IMPLEMENTATION_SPEC §3.1): skeletons matching each card's
 *  shape, not a spinner over the whole screen. */
export default function DashboardLoading() {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-8">
      <div className="mb-7 space-y-2">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="space-y-8">
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-32" />
          <Skeleton className="h-40 w-full rounded-[var(--radius-2xl)]" />
        </div>
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-24" />
          <Skeleton className="h-24 w-full rounded-[var(--radius-2xl)]" />
        </div>
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-28" />
          <div className="flex gap-3">
            <Skeleton className="h-28 w-52 rounded-[var(--radius-xl)]" />
            <Skeleton className="h-28 w-52 rounded-[var(--radius-xl)]" />
          </div>
        </div>
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-44 w-full rounded-[var(--radius-2xl)]" />
        </div>
      </div>
    </main>
  );
}
