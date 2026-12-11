"use client";

import { useRef } from "react";
import { useMutation } from "@apollo/client";
import { toast } from "sonner";
import { CREATE_RUN } from "@/graphql/mutations";
import { GET_GAME_RUNS } from "@/graphql/queries";
import type { RunStatus } from "@/components/RunStatusControl";
import type { RunFields } from "@/components/RunDialog";

interface CreateRunData {
  createRun: { success: boolean; run: { id: string } | null; error: { message: string } | null };
}

/**
 * Starts a run of the release, by default on its own platform, which makes the
 * method native. One start at a time: a tick, "Add to library" or the run
 * dialog meanwhile get the same run. Resolves with its id, after onStarted
 * gets it, or undefined if it failed; a refused or failed start shows a toast.
 */
export function useStartRun(
  gameId: string | undefined,
  release: { id: string; platform: { id: string } } | undefined,
  onStarted: (runId: string) => void
) {
  const [createRun] = useMutation<CreateRunData>(CREATE_RUN, {
    // The answer is the whole run, so it joins the game's runs at the top, as myRuns orders them
    update: (cache, { data }) => {
      const newRun = data?.createRun.run;
      if (!data?.createRun.success || !newRun) return;
      cache.updateQuery<{ myRuns: unknown[] }>({ query: GET_GAME_RUNS, variables: { gameId } }, (current) =>
        current ? { myRuns: [newRun, ...current.myRuns] } : undefined
      );
    },
  });
  const create = async (fields: Partial<RunFields> & { status: RunStatus }) => {
    if (!release) return undefined;
    try {
      const { data } = await createRun({
        variables: { input: { releaseId: release.id, deviceId: release.platform.id, method: "NATIVE", ...fields } },
      });
      const id = data?.createRun.run?.id;
      if (data?.createRun.success && id) {
        onStarted(id);
        return id;
      }
      toast.error(data?.createRun.error?.message || "Couldn’t start a run.");
    } catch (error) {
      toast.error((error as Error).message || "Couldn’t start a run.");
    }
    return undefined;
  };
  const starting = useRef<Promise<string | undefined>>(undefined);
  return (fields: Partial<RunFields> & { status: RunStatus }) => {
    starting.current ??= create(fields).finally(() => {
      starting.current = undefined;
    });
    return starting.current;
  };
}
