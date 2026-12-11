"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client";
import { toast } from "sonner";
import { Bookmark, Gamepad2, Pause, CheckCircle2, X, Plus, ChevronDown, Check, Trash2 } from "lucide-react";
import { DELETE_RUN, UPDATE_RUN } from "@/graphql/mutations";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type RunStatus = "BACKLOG" | "PLAYING" | "PAUSED" | "COMPLETED" | "DROPPED";

export const RUN_STATUS: Record<RunStatus, { label: string; icon: React.ComponentType<{ size?: number }> }> = {
  BACKLOG: { label: "Backlog", icon: Bookmark },
  PLAYING: { label: "Playing", icon: Gamepad2 },
  PAUSED: { label: "Paused", icon: Pause },
  COMPLETED: { label: "Completed", icon: CheckCircle2 },
  DROPPED: { label: "Dropped", icon: X },
};

interface MutationResult {
  success: boolean;
  error: { message: string } | null;
}

// One run's status, changed in place, and deleting the run. With no run it
// offers "Add to library", and picking a status starts one through onStart.
export function RunStatusControl({
  run,
  onStart,
  onDeleted,
  size = "md",
}: {
  run?: { id: string; status: RunStatus };
  onStart?: (status: RunStatus) => Promise<unknown>;
  onDeleted?: () => void;
  size?: "sm" | "md";
}) {
  const [confirming, setConfirming] = useState(false);
  const [starting, setStarting] = useState(false);
  const fail = (error?: { message?: string } | null) => toast.error(error?.message || "Couldn’t update the run.");

  const [updateRun, { loading: updating }] = useMutation<{ updateRun: MutationResult }>(UPDATE_RUN, {
    onCompleted: (data) => {
      if (!data.updateRun.success) fail(data.updateRun.error);
    },
    onError: fail,
  });
  const [deleteRun, { loading: deleting }] = useMutation<{ deleteRun: MutationResult }>(DELETE_RUN, {
    // The run leaves every list that held it
    update: (cache, { data }) => {
      if (!data?.deleteRun.success || !run) return;
      cache.evict({ id: cache.identify({ __typename: "Run", id: run.id }) });
      cache.gc();
    },
    onCompleted: (data) => {
      if (!data.deleteRun.success) return fail(data.deleteRun.error);
      setConfirming(false);
      onDeleted?.();
    },
    onError: fail,
  });

  const busy = updating || deleting || starting;
  const pick = async (status: RunStatus) => {
    if (run) {
      if (status !== run.status) await updateRun({ variables: { id: run.id, input: { status } } });
      return;
    }
    setStarting(true);
    try {
      await onStart?.(status);
    } finally {
      setStarting(false);
    }
  };
  const current = run && RUN_STATUS[run.status];
  const TriggerIcon = current?.icon ?? Plus;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger disabled={busy} render={<Button variant="secondary" size={size} />}>
          <TriggerIcon size={16} />
          <span>{current?.label ?? "Add to library"}</span>
          <ChevronDown size={14} className="text-fg-3" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-48">
          {(Object.keys(RUN_STATUS) as RunStatus[]).map((status) => {
            const { label, icon: Icon } = RUN_STATUS[status];
            return (
              <DropdownMenuItem key={status} disabled={busy} onClick={() => pick(status)}>
                <Icon />
                <span>{label}</span>
                {run?.status === status && <Check className="ml-auto" />}
              </DropdownMenuItem>
            );
          })}
          {run && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" disabled={busy} onClick={() => setConfirming(true)}>
                <Trash2 />
                <span>Delete run</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Delete this run?</DialogTitle>
            <DialogDescription>Its ticks and logged sessions go with it. This can’t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
            <Button
              variant="destructive"
              disabled={deleting}
              onClick={() => run && deleteRun({ variables: { id: run.id } })}
            >
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
