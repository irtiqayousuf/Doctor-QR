import type { ReactNode } from "react";

/** DESIGN 5.11 */
export function TopBar({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-rule bg-paper px-4">
      <p className="text-title-small">{title}</p>
      {action}
    </header>
  );
}

export function LanguageButton({ current, onClick }: { current: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-12 rounded-control px-3 text-body font-semibold text-ink-blue active:bg-paper-shade"
    >
      {current}
    </button>
  );
}

export function DoctorHeader({
  name,
  speciality,
  clinic,
  area,
  photoUrl,
}: {
  name: string;
  speciality: string;
  clinic: string;
  area: string;
  photoUrl?: string;
}) {
  const initials = name
    .replace(/^Dr\.?\s*/i, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <div className="flex items-center gap-4 px-4 py-4">
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photoUrl} alt="" className="size-16 rounded-full object-cover" />
      ) : (
        <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full bg-paper-shade text-title-small text-ink-muted">
          {initials}
        </span>
      )}
      <div>
        <h1 className="text-title-small">{name}</h1>
        <p className="text-body-small text-ink-muted">{speciality}</p>
        <p className="text-body-small text-ink-muted">
          {clinic}, {area}
        </p>
      </div>
    </div>
  );
}
