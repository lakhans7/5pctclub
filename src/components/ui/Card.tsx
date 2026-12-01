import { cn } from "@/lib/utils";

/**
 * Container primitive (IMPLEMENTATION_SPEC §2.1). `surface` bg, 1px `border`
 * outline, no shadow. `primary` → radius 2xl, `list` → radius xl.
 */
export function Card({
  as: Tag = "div",
  variant = "primary",
  className,
  children,
  ...rest
}: {
  as?: React.ElementType;
  variant?: "primary" | "list";
  className?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={cn(
        "border border-border bg-surface",
        variant === "primary"
          ? "rounded-[var(--radius-2xl)] p-5"
          : "rounded-[var(--radius-xl)] p-4",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
