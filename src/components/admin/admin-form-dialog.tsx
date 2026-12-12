"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/**
 * An admin form in a dialog. onSubmit resolves true when the write went
 * through, which closes the dialog; it stays open while saving and after a
 * refusal, so nothing typed is lost. Mount it only while open, so its fields
 * start from the row being edited each time.
 */
export function AdminFormDialog({
  title,
  submitLabel = "Save",
  submitDisabled = false,
  destructive = false,
  finalFocus,
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  // For a submit that removes something, like a merge
  destructive?: boolean;
  /** Where focus goes when it closes; the trigger by default */
  finalFocus?: React.ComponentProps<typeof DialogContent>["finalFocus"];
  onClose: () => void;
  onSubmit: () => Promise<boolean>;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-[560px]" finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            const done = await onSubmit().finally(() => setBusy(false));
            if (done) onClose();
          }}
        >
          <DialogBody className="flex flex-col gap-5">{children}</DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant={destructive ? "destructive" : "primary"} loading={busy} disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Focus after a row is deleted or merged away: the button that opened the
 * dialog went with the row, so focus goes to the list around it instead. Put
 * `target` on that list (with tabIndex -1), call `removed()` once the write
 * went through, and pass `finalFocus` to the dialog.
 */
export function useFocusAfterRemove<T extends HTMLElement = HTMLDivElement>() {
  const target = useRef<T>(null);
  const done = useRef(false);
  return {
    target,
    removed: () => {
      done.current = true;
    },
    finalFocus: () => {
      if (!done.current) return true;
      done.current = false;
      // Base UI would move focus to the list's first tabbable child, which can be
      // the removed row until the refetch lands, so the list itself takes it
      window.setTimeout(() => target.current?.focus());
      return false;
    },
  };
}
