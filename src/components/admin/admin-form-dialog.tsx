"use client";

import { useState } from "react";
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
  onClose,
  onSubmit,
  children,
}: {
  title: string;
  submitLabel?: string;
  submitDisabled?: boolean;
  // For a submit that removes something, like a merge
  destructive?: boolean;
  onClose: () => void;
  onSubmit: () => Promise<boolean>;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="sm:max-w-[560px]">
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
