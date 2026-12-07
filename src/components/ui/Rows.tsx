import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { StatusTag, TokenBadge, type Status } from "./StatusTag";

/** DESIGN 5.5. Rows, not cards: full width, hairline below. */
export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex items-center gap-3 border-b border-rule px-4 py-3", className)}>{children}</div>;
}

export interface QueueRowProps {
  token: number;
  name: string;
  time: string;
  status: Status;
  next?: boolean;
  emergency?: boolean;
  actions?: ReactNode;
}

export function QueueRow({ token, name, time, status, next, emergency, actions }: QueueRowProps) {
  return (
    <div
      className={cn(
        "border-b border-rule px-4 py-3",
        next && "bg-paper-shade",
        emergency && "border-s-4 border-s-red bg-red-wash",
      )}
    >
      <div className="flex items-center gap-3">
        <TokenBadge token={token} size={next ? "lg" : "md"} />
        <div className="min-w-0 flex-1">
          <p className={cn(next ? "text-title-small" : "text-body font-semibold", status === "cancelled" && "line-through")}>
            {name}
          </p>
          <p className="text-body-small text-ink-muted nums ltr-island">{time}</p>
        </div>
        <StatusTag status={emergency ? "emergency" : status} />
      </div>
      {actions && <div className={cn("mt-3 grid gap-2", next ? "grid-cols-3" : "grid-cols-2")}>{actions}</div>}
    </div>
  );
}

export function SettingRow({ label, value, onClick }: { label: string; value?: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center gap-3 border-b border-rule px-4 py-3 text-start active:bg-paper-shade"
    >
      <span className="flex-1 text-body">{label}</span>
      {value && <span className="text-body-small text-ink-muted">{value}</span>}
      <ChevronRight aria-hidden className="size-5 text-ink-muted rtl:-scale-x-100" />
    </button>
  );
}

export function DetailRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <Row>
      <span aria-hidden className="text-ink-muted">{icon}</span>
      <div>
        <p className="text-body-small text-ink-muted">{label}</p>
        <div className="text-body">{children}</div>
      </div>
    </Row>
  );
}
