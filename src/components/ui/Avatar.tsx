import { cn } from "@/lib/utils";

/**
 * Avatar (IMPLEMENTATION_SPEC §2.11). Square-rounded, `text` bg / `bg` fg,
 * initials in the display face. Falls back to initials when no image is set.
 */
export function Avatar({
  name,
  src,
  size = 38,
  className,
}: {
  name?: string | null;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const initials = (name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";

  const radius = size >= 56 ? 18 : 10;

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name ?? "Profile"}
        width={size}
        height={size}
        className={cn("shrink-0 object-cover", className)}
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center bg-text font-[var(--font-display)] font-semibold text-bg",
        className,
      )}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        fontSize: Math.round(size * 0.38),
      }}
    >
      {initials}
    </span>
  );
}
