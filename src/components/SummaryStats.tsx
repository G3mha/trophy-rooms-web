"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type SummaryStatItem = {
  label: React.ReactNode;
  value: React.ReactNode;
};

type SummaryStatsProps = {
  items: SummaryStatItem[];
  className?: string;
};

function SummaryStats({ items, className }: SummaryStatsProps) {
  return (
    <section className={cn("mb-6 flex flex-wrap gap-x-10 gap-y-4", className)}>
      {items.map((item, index) => (
        <div key={index} className="flex flex-col gap-1">
          <strong className="heading-display text-[28px] tabular-nums text-fg">
            {item.value}
          </strong>
          <span className="text-sm text-fg-2">{item.label}</span>
        </div>
      ))}
    </section>
  );
}

export { SummaryStats, type SummaryStatItem };
