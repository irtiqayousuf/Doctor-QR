import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";

/** DESIGN 5.2. One Primary per screen. Labels name the action. */
type Variant = "primary" | "secondary" | "quiet" | "danger" | "danger-confirm";

const variants: Record<Variant, string> = {
  primary: "bg-primary-gradient text-white active:bg-primary-pressed",
  secondary: "bg-paper text-ink-blue border-2 border-ink-blue active:bg-paper-shade",
  quiet: "bg-transparent text-ink-blue active:bg-paper-shade",
  danger: "bg-paper text-red border-2 border-red active:bg-red-wash",
  "danger-confirm": "bg-red text-on-strong active:opacity-90",
};

/** Same look as Button, for links (e.g. "Get directions", "Book again"). */
export function buttonClasses(variant: Variant = "primary", fullWidth = true, className?: string) {
  return cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-4",
    "text-body font-semibold transition-colors",
    fullWidth && "w-full",
    variants[variant],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", loading = false, fullWidth = true, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-4",
        "text-body font-semibold transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-50",
        fullWidth && "w-full",
        variants[variant],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 aria-hidden className="size-5 animate-spin" />}
      {children}
    </button>
  );
});
