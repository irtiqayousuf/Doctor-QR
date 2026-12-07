"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { BottomSheet, LanguageButton, TopBar } from "@/components/ui";
import { cn } from "@/lib/cn";

/**
 * DESIGN 6.1 and 5.11. Top bar with the doctor's name and the language
 * switch, single column, Privacy and Terms footer on every patient page.
 */
const LANGS = [
  { code: "en", label: "English", dir: "ltr" },
  { code: "hi", label: "हिन्दी", dir: "ltr" },
  { code: "ur", label: "اردو", dir: "rtl" },
] as const;
type Lang = (typeof LANGS)[number]["code"];
const LANG_KEY = "dq-lang";

export function PatientShell({
  title,
  children,
  actionBar,
}: {
  title: string;
  children: ReactNode;
  actionBar?: ReactNode;
}) {
  const [lang, setLang] = useState<Lang>("en");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(LANG_KEY) as Lang | null;
    if (saved) apply(saved);
  }, []);

  function apply(code: Lang) {
    const l = LANGS.find((x) => x.code === code)!;
    setLang(code);
    localStorage.setItem(LANG_KEY, code);
    document.documentElement.lang = code;
    document.documentElement.dir = l.dir;
  }

  const current = LANGS.find((l) => l.code === lang)!;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <TopBar title={title} action={<LanguageButton current={current.label} onClick={() => setOpen(true)} />} />

      <main className="mx-auto w-full max-w-patient flex-1">{children}</main>

      <footer className="mx-auto flex w-full max-w-patient gap-6 px-4 py-6 text-body-small">
        <Link href="/privacy" className="text-ink-blue underline underline-offset-4">Privacy</Link>
        <Link href="/terms" className="text-ink-blue underline underline-offset-4">Terms</Link>
      </footer>

      {actionBar}

      <BottomSheet open={open} onOpenChange={setOpen} title="Language">
        <div role="radiogroup" aria-label="Language" className="-mx-4 -my-4">
          {LANGS.map((l) => (
            <button
              key={l.code}
              role="radio"
              aria-checked={l.code === lang}
              lang={l.code}
              dir={l.dir}
              onClick={() => {
                apply(l.code);
                setOpen(false);
              }}
              className={cn(
                "flex min-h-14 w-full items-center justify-between border-b border-rule px-4 text-body last:border-b-0 active:bg-paper-shade",
                l.code === lang && "font-semibold",
              )}
            >
              {l.label}
              {l.code === lang && <Check aria-hidden className="size-5 text-ink-blue" />}
            </button>
          ))}
        </div>
        <p className="mt-6 text-body-small text-ink-muted">
          Hindi and Urdu text is not added yet. Choosing Urdu shows the right-to-left layout.
        </p>
      </BottomSheet>
    </div>
  );
}
