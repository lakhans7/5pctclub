import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Button primitive (IMPLEMENTATION_SPEC §2.3).
 * - primary: `text` bg / `bg` fg, inverts in dark, full-width by default
 * - outline: transparent, 1.5px border, `text` fg
 * - ghost:   text-only (used in nav / landing)
 * All: press-scale 0.97, min 44px target, 40% disabled opacity, loading state
 * that swaps the label for a spinner and blocks repeat activation.
 */
type Variant = "primary" | "outline" | "ghost" | "secondary";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-semibold transition-[transform,background-color,border-color,color] duration-100 ease-[var(--ease-press)] rounded-[var(--radius-md)] select-none active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo";

const variants: Record<Variant, string> = {
  primary:
    "bg-text text-bg hover:opacity-90 border border-transparent",
  outline:
    "bg-transparent text-text border-[1.5px] border-border hover:border-border-strong",
  secondary:
    "bg-transparent text-text border-[1.5px] border-border hover:border-border-strong",
  ghost: "text-text-muted hover:text-text hover:bg-border-soft border border-transparent",
};

const sizes: Record<Size, string> = {
  sm: "text-[13px] px-4 py-2 min-h-[36px]",
  md: "text-[14.5px] px-4 py-2.5 min-h-[44px]",
  lg: "text-[15px] px-5 py-3 min-h-[48px]",
};

interface CommonProps {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  loading?: boolean;
  className?: string;
  children: React.ReactNode;
}

type ButtonProps = CommonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & { href?: undefined };

type LinkButtonProps = CommonProps & { href: string } & Omit<
    React.AnchorHTMLAttributes<HTMLAnchorElement>,
    "href"
  >;

function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
    />
  );
}

export function Button(props: ButtonProps | LinkButtonProps) {
  const {
    variant = "primary",
    size = "md",
    fullWidth,
    loading,
    className,
    children,
    href,
    ...rest
  } = props as CommonProps & { href?: string } & Record<string, unknown>;

  const classes = cn(
    base,
    variants[variant],
    sizes[size],
    fullWidth && "w-full",
    className,
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-disabled={loading || undefined}
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {loading ? <Spinner /> : children}
      </Link>
    );
  }

  const { disabled, ...buttonRest } = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...buttonRest}
    >
      {loading ? <Spinner /> : children}
    </button>
  );
}
