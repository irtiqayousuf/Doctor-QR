"use client";

import { useEffect, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, Phone, WifiOff } from "lucide-react";
import { cn } from "@/lib/cn";

/** DESIGN 5.8. Never collapsed, never dismissible. */
export function SafetyNotice({ text, numbers }: { text: string; numbers: { label: string; tel: string }[] }) {
  return (
    <div role="note" className="mx-4 rounded-control border-2 border-red p-4">
      <div className="flex gap-2">
        <AlertTriangle aria-hidden className="size-6 shrink-0 text-red" />
        <p className="text-body">{text}</p>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        {numbers.map((n) => (
          <a
            key={n.tel}
            href={`tel:${n.tel}`}
            className="flex min-h-12 items-center justify-center gap-2 rounded-control border-2 border-red text-body font-semibold text-red active:bg-red-wash"
          >
            <Phone aria-hidden className="size-5" />
            {n.label} <span className="nums ltr-island">{n.tel}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** DESIGN 5.10 Banner: full width, under the top bar. */
type Tone = "info" | "warning" | "error" | "success";
const tones: Record<Tone, { cls: string; Icon: typeof Info }> = {
  info: { cls: "bg-paper-shade", Icon: Info },
  warning: { cls: "bg-amber-wash [&_svg]:text-amber", Icon: WifiOff },
  error: { cls: "bg-red-wash [&_svg]:text-red", Icon: AlertTriangle },
  success: { cls: "bg-green-wash [&_svg]:text-green", Icon: CheckCircle2 },
};

export function Banner({ tone = "info", children }: { tone?: Tone; children: ReactNode }) {
  const { cls, Icon } = tones[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-2 px-4 py-3 text-body", cls)}>
      <Icon aria-hidden className="size-5 shrink-0 translate-y-0.5" />
      <div>{children}</div>
    </div>
  );
}

/** DESIGN 5.10 Toast: 5 seconds, one optional action (usually Undo). */
export function Toast({
  message,
  action,
  onClose,
}: {
  message: string;
  action?: { label: string; onClick: () => void };
  onClose: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-patient animate-fade-in items-center gap-3 rounded-control bg-ink px-4 py-3 text-body text-paper shadow-raised"
    >
      <span className="flex-1">{message}</span>
      {action && (
        <button
          onClick={() => {
            action.onClick();
            onClose();
          }}
          className="min-h-12 px-2 font-semibold text-paper underline underline-offset-4"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

/** DESIGN 5.11 Status page block: empty, error, 404. */
export function StatusBlock({ icon, heading, text, action }: { icon: ReactNode; heading: string; text: string; action?: ReactNode }) {
  return (
    <div className="mx-auto flex max-w-patient flex-col items-center gap-4 px-4 pt-12 text-center">
      <span aria-hidden className="text-ink-muted [&_svg]:size-12">{icon}</span>
      <h1 className="text-title">{heading}</h1>
      <p className="text-body text-ink-muted">{text}</p>
      {action && <div className="w-full pt-2">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-control bg-paper-shade", className)} />;
}
