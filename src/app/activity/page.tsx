"use client";

import { useState } from "react";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { Gamepad2, Trophy, Inbox, Play } from "lucide-react";
import {
  GET_ACTIVITY_FEED,
  GET_ME,
  GET_RECENT_RUN_ACTIVITY,
  GET_RECENT_TROPHY_ACTIVITY,
} from "@/graphql/queries";
import {
  PageSkeleton,
  ActivityFeedEntry,
  Button,
  CatalogHero,
  EmptyState,
  FilterTabs,
  PageShell,
  QueryState,
} from "@/components";
import type { ActivityEntry } from "@/components/ActivityFeedEntry";

type ActivityFilter = "all" | "platinums" | "runs";

export default function ActivityPage() {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const { isSignedIn } = useAuth();
  // Feed entries carry the database user id, so match against me.id
  const { data: meData } = useQuery(GET_ME, { skip: !isSignedIn });

  // So "Try again" shows the skeleton while it retries
  const options = { notifyOnNetworkStatusChange: true };
  const all = useQuery<{ activityFeed: ActivityEntry[] }>(GET_ACTIVITY_FEED, {
    ...options,
    variables: { limit: 50 },
    skip: filter !== "all",
  });
  const platinums = useQuery<{ recentTrophyActivity: ActivityEntry[] }>(GET_RECENT_TROPHY_ACTIVITY, {
    ...options,
    variables: { limit: 30 },
    skip: filter !== "platinums",
  });
  const runs = useQuery<{ recentRunActivity: ActivityEntry[] }>(GET_RECENT_RUN_ACTIVITY, {
    ...options,
    variables: { limit: 30 },
    skip: filter !== "runs",
  });

  const shown = { all, platinums, runs }[filter];
  const entries =
    filter === "all"
      ? all.data?.activityFeed
      : filter === "platinums"
        ? platinums.data?.recentTrophyActivity
        : runs.data?.recentRunActivity;
  const currentUserId = meData?.me?.id;

  return (
    <PageShell className="py-10">
      <CatalogHero title="Activity feed" divider={false} />

      <FilterTabs
        label="Show"
        className="mb-2"
        value={filter}
        onChange={setFilter}
        tabs={[
          { label: "All activity", value: "all", icon: Gamepad2 },
          { label: "Platinums only", value: "platinums", icon: Trophy },
          { label: "Runs only", value: "runs", icon: Play },
        ]}
      />

      <QueryState
        isLoading={shown.loading && !entries}
        skeleton={<PageSkeleton variant="rows" label="Loading activity" header={false} />}
        error={shown.error}
        errorTitle="Couldn’t load the activity"
        errorAction={
          <Button variant="secondary" onClick={() => shown.refetch()}>
            Try again
          </Button>
        }
        isEmpty={!entries?.length}
        emptyState={
          <EmptyState
            icon={<Inbox />}
            title="No activity yet"
            description={filter === "runs" ? "Be the first to start playing a game." : "Be the first to earn a trophy."}
          />
        }
      >
        <ul className="divide-y divide-line">
          {entries?.map((entry) => (
            <ActivityFeedEntry key={entry.id} entry={entry} highlight={entry.userId === currentUserId} />
          ))}
        </ul>
      </QueryState>
    </PageShell>
  );
}
