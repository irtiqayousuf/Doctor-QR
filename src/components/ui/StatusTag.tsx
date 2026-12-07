import { AlertTriangle, Check, Clock, Hourglass, Slash, X, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

/** DESIGN 5.7. Always text plus icon; color never carries meaning alone. */
export type Status = "booked" | "late" | "done" | "no_show" | "cancelled" | "emergency";

const map: Record<Status, { cls: string; Icon: LucideIcon; label: string }> = {
  booked: { cls: "bg-paper-shade text-ink-muted", Icon: Clock, label: "Booked" },
  late: { cls: "bg-amber-wash text-amber", Icon: Hourglass, label: "Late" },
  done: { cls: "bg-green-wash text-green", Icon: Check, label: "Done" },
  no_show: { cls: "bg-paper-shade text-ink-muted", Icon: Slash, label: "No-show" },
  cancelled: { cls: "bg-paper-shade text-ink-muted", Icon: X, label: "Cancelled" },
  emergency: { cls: "bg-red-wash text-red", Icon: AlertTriangle, label: "Emergency" },
};

export function StatusTag({ status, label }: { status: Status; label?: string }) {
  const { cls, Icon, label: fallback } = map[status];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-control px-2 py-1 text-body-small font-semibold", cls)}>
      <Icon aria-hidden className="size-4" />
      {label ?? fallback}
    </span>
  );
}

/** DESIGN 5.6 */
export function TokenBadge({ token, size = "md" }: { token: number; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-control bg-token-yellow font-extrabold text-on-token nums ltr-island",
        size === "lg" ? "size-16 text-display" : "size-12 text-title",
      )}
    >
      {token}
    </span>
  );
}
