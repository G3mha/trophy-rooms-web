"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// A picker's list: as wide as its longest label, within the screen
export const pickerPopup = "w-auto min-w-[var(--anchor-width)] max-w-[calc(100vw-2rem)]";

interface PickerRun {
  id: string;
  startedAt?: string | null;
  device?: { name: string } | null;
}

// A start date is a picked day, saved at 00:00 UTC like release dates, so read it in UTC
const startDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

// "Run 2 on Nintendo Switch, started Mar 3, 2026"
const runLabel = (run: PickerRun, number: number) =>
  `Run ${number}${run.device ? ` on ${run.device.name}` : ""}${run.startedAt ? `, started ${startDate(run.startedAt)}` : ""}`;

/** Which of a release's runs, oldest first as runsOf gives them, the ticks go to */
export function RunPicker({
  runs,
  run,
  onSelect,
  className,
}: {
  runs: PickerRun[];
  run?: PickerRun;
  onSelect: (runId: string) => void;
  className?: string;
}) {
  return (
    <Select value={run?.id ?? null} onValueChange={(id) => id && onSelect(id as string)}>
      <SelectTrigger aria-label="Run" className={cn("w-auto max-w-full", className)}>
        <SelectValue placeholder="Pick a run">
          {(id: string) => {
            const index = runs.findIndex((r) => r.id === id);
            return index < 0 ? "Pick a run" : runLabel(runs[index], index + 1);
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} align="start" className={pickerPopup}>
        {runs.map((r, index) => (
          <SelectItem key={r.id} value={r.id}>
            {runLabel(r, index + 1)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
