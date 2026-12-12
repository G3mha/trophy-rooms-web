"use client";

import { useRef } from "react";
import { useMutation, type ApolloCache } from "@apollo/client";
import { toast } from "sonner";
import { CREATE_RUN } from "@/graphql/mutations";
import { GET_GAME_RUNS, GET_MY_RUNS } from "@/graphql/queries";
import type { RunStatus } from "@/components/RunStatusControl";
import type { RunFields } from "@/components/RunDialog";

// A run as createRun answers with it, which is the whole run
export interface NewRun {
  id: string;
  release: { edition: { game: { id: string } } };
}

interface CreateRunData {
  createRun: { success: boolean; run: NewRun | null; error: { message: string } | null };
}

/**
 * A new run joins the top of both lists that hold it, as myRuns orders them:
 * its game's runs and all the viewer's runs. A list not loaded yet is left alone.
 */
export function addNewRun(cache: ApolloCache<unknown>, run: NewRun) {
  const add = (current?: { myRuns: unknown[] } | null) => (current ? { myRuns: [run, ...current.myRuns] } : undefined);
  cache.updateQuery({ query: GET_GAME_RUNS, variables: { gameId: run.release.edition.game.id } }, add);
  cache.updateQuery({ query: GET_MY_RUNS }, add);
}

/**
 * Starts a run of the release, by default on its own platform, which makes the
 * method native. One start at a time: a tick, "Add to library" or the run
 * dialog meanwhile get the same run. Resolves with its id, after onStarted
 * gets it, or undefined if it failed; a refused or failed start shows a toast.
 */
export function useStartRun(
  release: { id: string; platform: { id: string } } | undefined,
  onStarted: (runId: string) => void
) {
  const [createRun] = useMutation<CreateRunData>(CREATE_RUN, {
    update: (cache, { data }) => {
      if (data?.createRun.success && data.createRun.run) addNewRun(cache, data.createRun.run);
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
