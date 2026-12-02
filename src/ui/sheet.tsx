"use client";
// Contracts (PLAN §2, §6b step 0): the sheet every panel opens in. Fixed size (full height
// on the right on desktop, 90 % height on phones); content scrolls inside with no native
// scrollbar chrome, so short or long content never changes the sheet. It slides all the way
// in from its edge and fades together with the backdrop (200 ms in, 160 ms out), so a closing
// sheet never hangs on screen. Panels fill the body.
import { X } from "lucide-react";
import { Dialog } from "@base-ui/react/dialog";

type Props = { open: boolean; onClose: () => void; title: string; children: React.ReactNode };

export function Sheet({ open, onClose, title, children }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-ink-deep/25 transition-opacity duration-200 ease-[var(--ease-out)] data-[ending-style]:opacity-0 data-[ending-style]:duration-160 data-[starting-style]:opacity-0" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 z-50 flex h-[90dvh] flex-col rounded-t-[22px] bg-sheet text-sheet-ink shadow-[0_-20px_50px_-20px_rgb(10_12_30/0.6)] will-change-transform transition-[translate,opacity] duration-200 ease-[var(--ease-out)] data-[ending-style]:duration-160 data-[starting-style]:translate-y-full data-[starting-style]:opacity-0 data-[ending-style]:translate-y-full data-[ending-style]:opacity-0 sm:inset-y-0 sm:right-0 sm:left-auto sm:h-full sm:w-[min(400px,100vw)] sm:rounded-none sm:rounded-l-[22px] sm:data-[starting-style]:translate-x-full sm:data-[starting-style]:translate-y-0 sm:data-[ending-style]:translate-x-full sm:data-[ending-style]:translate-y-0">
          <div className="flex items-center justify-between px-5 pt-5 pb-3">
            <Dialog.Title className="m-0 font-display text-[24px] font-bold">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className="grid size-10 place-items-center rounded-full transition-[background-color,scale] duration-150 ease-[var(--ease-out)] hover:bg-ink/8 active:scale-[0.94] active:bg-ink/12">
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 no-scrollbar overflow-y-auto overscroll-contain px-5 pb-6">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Placeholder text for a panel whose feature hasn't landed yet. */
export function Arrives({ children }: { children: React.ReactNode }) {
  return <p className="m-0 max-w-[36ch] text-[15px] leading-relaxed text-sheet-muted">{children}</p>;
}
