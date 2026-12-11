"use client";

import { useCallback, useState } from "react";
import { useMutation, type ApolloCache } from "@apollo/client";
import { toast } from "sonner";
import { MARK_ACHIEVEMENT_COMPLETE, SET_RUN_ACHIEVEMENT, UNMARK_ACHIEVEMENT_COMPLETE } from "@/graphql/mutations";

// What every tick mutation selects at the top level
interface TickResult {
  __typename?: string;
  success: boolean;
  error: { code: string; message: string; field: string | null } | null;
}

// A tick waits for the server. Apollo stores the run and trophy from its
// answer, so earnedAt and progress are the server's, never the browser clock's.
// A refused or failed tick shows a toast and leaves the cache as it was.
export function useRunTick(runId: string) {
  const [setRunAchievement] = useMutation<{ setRunAchievement: TickResult | null }>(SET_RUN_ACHIEVEMENT);
  const [pending, setPending] = useState<Set<string>>(() => new Set());

  const tick = useCallback(
    async (achievementId: string, earned: boolean) => {
      setPending((ids) => new Set(ids).add(achievementId));
      try {
        const { data } = await setRunAchievement({ variables: { runId, achievementId, earned } });
        const result = data?.setRunAchievement;
        if (!result?.success) toast.error(result?.error?.message || "Couldn’t update the trophy.");
      } catch (error) {
        toast.error((error as Error).message || "Couldn’t update the trophy.");
      } finally {
        setPending((ids) => {
          const next = new Set(ids);
          next.delete(achievementId);
          return next;
        });
      }
    },
    [runId, setRunAchievement]
  );

  return { tick, pending };
}

// shortcut: the old per-user tick, kept so games/[id] and dlcs/[id] still build;
// delete it, and the two mutations it uses, once Tasks 3 and 7 move them to useRunTick

interface MarkCompleteData {
  markAchievementComplete: TickResult & {
    userAchievement: {
      id: string;
      createdAt: string;
      achievement: { id: string; title: string; isCompleted: boolean; earnedAt: string | null; earnedPercent: number | null };
    } | null;
  };
}

interface UnmarkCompleteData {
  unmarkAchievementComplete: TickResult;
}

// A tick shows at once: the cache flips isCompleted ahead of the server and
// rolls back if the server refuses it. onSaved runs once the server agrees.
export function useTrophyTick() {
  const [markComplete] = useMutation<MarkCompleteData>(MARK_ACHIEVEMENT_COMPLETE);
  const [unmarkComplete] = useMutation<UnmarkCompleteData>(UNMARK_ACHIEVEMENT_COMPLETE);

  return (achievement: { id: string; isCompleted?: boolean }, onSaved?: () => void) => {
    const achievementId = achievement.id;
    const earned = !achievement.isCompleted;
    const writeTick = (cache: ApolloCache<unknown>, succeeded = false) => {
      if (!succeeded) return;
      cache.modify({
        id: cache.identify({ __typename: "Achievement", id: achievementId }),
        fields: {
          isCompleted: () => earned,
          earnedAt: () => (earned ? new Date().toISOString() : null),
        },
      });
    };
    const settle = (result: TickResult) => {
      if (!result.success) toast.error(result.error?.message || "Couldn’t update the trophy.");
      else onSaved?.();
    };
    const onError = (error: Error) => toast.error(error.message || "Couldn’t update the trophy.");

    if (earned) {
      markComplete({
        variables: { achievementId },
        optimisticResponse: {
          markAchievementComplete: {
            __typename: "UserAchievementMutationResult",
            success: true,
            error: null,
            userAchievement: null,
          },
        },
        update: (cache, { data }) => writeTick(cache, data?.markAchievementComplete.success),
        onCompleted: (data) => settle(data.markAchievementComplete),
        onError,
      });
    } else {
      unmarkComplete({
        variables: { achievementId },
        optimisticResponse: {
          unmarkAchievementComplete: { __typename: "DeleteResult", success: true, error: null },
        },
        update: (cache, { data }) => writeTick(cache, data?.unmarkAchievementComplete.success),
        onCompleted: (data) => settle(data.unmarkAchievementComplete),
        onError,
      });
    }
  };
}
