"use client";

import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "./Button";

/**
 * DESIGN 5.10. Radix handles focus trap, Escape and returning focus (DESIGN 12).
 */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
  primary,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  primary?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-scrim/50" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[90dvh] max-w-patient animate-sheet-up overflow-y-auto rounded-t-sheet bg-paper pb-[env(safe-area-inset-bottom)] shadow-raised"
        >
          <div className="flex items-center justify-between border-b border-rule px-4 py-3">
            <Dialog.Title className="text-title-small">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="flex size-12 items-center justify-center rounded-control active:bg-paper-shade">
              <X aria-hidden className="size-6" />
            </Dialog.Close>
          </div>
          <div className="p-4">{children}</div>
          {primary && <div className="px-4 pb-4">{primary}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Drawer that slides in from the right (end) edge. Full height, footer pinned. */
export function SideSheet({
  open,
  onOpenChange,
  title,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-scrim/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 end-0 z-50 flex w-[min(400px,92vw)] animate-sheet-in-start flex-col bg-paper shadow-[-8px_0_32px_rgb(15_27_61/0.18)]"
        >
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <Dialog.Title className="text-title-small">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="flex size-10 items-center justify-center rounded-full text-ink-muted hover:bg-paper-shade hover:text-ink">
              <X aria-hidden className="size-5" />
            </Dialog.Close>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-3">{children}</div>
          {footer && <div className="border-t border-rule px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Destructive actions only. State the consequence in numbers. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  consequence,
  confirmLabel,
  keepLabel,
  onConfirm,
  loading,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  consequence: string;
  confirmLabel: string;
  keepLabel: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade-in bg-scrim/50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-patient -translate-x-1/2 -translate-y-1/2 animate-fade-in rounded-sheet bg-paper p-6 shadow-raised">
          <Dialog.Title className="text-title-small">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-body">{consequence}</Dialog.Description>
          <div className="mt-6 flex flex-col gap-2">
            <Button variant="danger-confirm" onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </Button>
            <Dialog.Close asChild>
              <Button variant="secondary">{keepLabel}</Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** DESIGN 5.11. Primary action at the bottom, above the safe area. */
export function StickyActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-30 border-t border-rule bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-raised">
      <div className="mx-auto max-w-patient">{children}</div>
    </div>
  );
}
