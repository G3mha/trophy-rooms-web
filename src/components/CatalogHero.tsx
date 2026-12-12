"use client";

import * as React from "react";

type CatalogHeroStat = {
  icon: React.ReactNode;
  label: React.ReactNode;
};

// Legacy: callers still pass these, but the hero styles itself now.
type CatalogHeroClasses = {
  root?: string;
  top?: string;
  lead?: string;
  title?: string;
  stats?: string;
  stat?: string;
  titleRow?: string;
  titleMeta?: string;
};

type CatalogHeroProps = {
  classes?: CatalogHeroClasses;
  title: React.ReactNode;
  titleMeta?: React.ReactNode;
  action?: React.ReactNode;
  stats?: CatalogHeroStat[];
  // Off when tabs follow: their baseline is the line under the title
  divider?: boolean;
};

function CatalogHero({ title, titleMeta, action, stats = [], divider = true }: CatalogHeroProps) {
  return (
    <header className={divider ? "mb-6 border-b border-line pb-6" : "mb-4"}>
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h1 className="heading-display min-w-0 break-words pb-1 text-[32px] text-fg sm:text-[40px]">
            {title}
          </h1>
          {titleMeta ? (
            <span className="whitespace-nowrap text-sm text-fg-3">{titleMeta}</span>
          ) : null}
        </div>
        {action ? <div className="shrink-0 self-center">{action}</div> : null}
      </div>
      {stats.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {stats.map((stat, index) => (
            <div key={index} className="flex items-center gap-2 text-sm text-fg-2">
              <span className="flex shrink-0 text-fg-3 [&_svg]:size-4">{stat.icon}</span>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      ) : null}
    </header>
  );
}

export { CatalogHero, type CatalogHeroClasses, type CatalogHeroStat };
