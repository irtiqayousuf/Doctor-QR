import { cn } from "@/lib/cn";

/** DESIGN 5.1. The signature component. Used on P-3 only. */
export type TicketState =
  | { kind: "live"; from: string; to: string; updated: string; change?: string }
  | { kind: "reconnecting"; from: string; to: string; lastUpdated: string }
  | { kind: "loading" }
  | { kind: "final"; status: string };

export interface TurnTicketProps {
  state: TicketState;
  token: number;
  date: string;
  doctorName: string;
  labels?: { around: string; to: string; token: string; updated: (t: string) => string; reconnecting: (t: string) => string };
}

const defaultLabels: NonNullable<TurnTicketProps["labels"]> = {
  around: "Your turn is around",
  to: "to",
  token: "Token",
  updated: (t) => `Updated ${t}`,
  reconnecting: (t) => `Reconnecting. Last updated ${t}`,
};

export function TurnTicket({ state, token, date, doctorName, labels = defaultLabels }: TurnTicketProps) {
  const final = state.kind === "final";
  const loading = state.kind === "loading";

  return (
    <section
      aria-label={labels.around}
      className={cn(
        "relative mx-auto w-full max-w-patient overflow-hidden rounded-ticket",
        final || loading ? "bg-paper-shade text-ink" : "bg-token-yellow text-on-token",
      )}
    >
      <div className="px-4 pt-6 pb-4 text-center">
        {loading ? (
          <div aria-hidden className="flex flex-col items-center gap-3">
            <div className="h-5 w-40 rounded-control bg-rule" />
            <div className="h-12 w-56 rounded-control bg-rule" />
            <div className="h-4 w-32 rounded-control bg-rule" />
          </div>
        ) : final ? (
          <p className="py-6 text-title">{state.status}</p>
        ) : (
          <>
            <p className="text-body">{labels.around}</p>
            {/* Live region: announce changes politely, once (DESIGN 12) */}
            <p aria-live="polite" className="my-2 text-ticket-time leading-tight nums ltr-island">
              {state.from} <wbr />
              <span className="font-semibold">{labels.to}</span> {state.to}
            </p>
            {state.kind === "live" && state.change && (
              <p className="text-body font-semibold">{state.change}</p>
            )}
            {state.kind === "live" ? (
              <p className="text-body-small">{labels.updated(state.updated)}</p>
            ) : (
              // On yellow, use the light-theme amber so contrast holds in both themes
              <p className="text-body-small font-semibold text-[#9a4f00]">{labels.reconnecting(state.lastUpdated)}</p>
            )}
          </>
        )}
      </div>

      {/* Perforation with notches */}
      <div aria-hidden className="relative h-0 border-t-2 border-dashed border-current/30">
        <span className="absolute -start-3 -top-3 size-6 rounded-full bg-canvas" />
        <span className="absolute -end-3 -top-3 size-6 rounded-full bg-canvas" />
      </div>

      <div className="flex items-start justify-between gap-2 px-6 py-4 text-body">
        <div>
          <p className="font-semibold">
            {labels.token} <span className="nums ltr-island">{token}</span>
          </p>
          <p>{doctorName}</p>
        </div>
        <p className="nums">{date}</p>
      </div>
    </section>
  );
}
