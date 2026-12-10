"use client";

import Link from "next/link";
import { CardCover, cardLinkClass, cardSubClass, cardTitleClass } from "./CardCover";

interface BundleCardProps {
  id: string;
  name: string;
  type: string;
  description?: string | null;
  coverUrl?: string | null;
  gameCount: number;
  dlcCount: number;
  compact?: boolean;
}

function getBundleTypeLabel(type: string): string {
  switch (type) {
    case "BUNDLE":
      return "Bundle";
    case "SEASON_PASS":
      return "Season Pass";
    case "COLLECTION":
      return "Collection";
    case "SUBSCRIPTION":
      return "Subscription";
    default:
      return type;
  }
}

export function BundleCard({ id, name, type, coverUrl, gameCount, dlcCount }: BundleCardProps) {
  const contents = [
    gameCount > 0 && `${gameCount} ${gameCount === 1 ? "game" : "games"}`,
    dlcCount > 0 && `${dlcCount} ${dlcCount === 1 ? "DLC" : "DLCs"}`,
  ].filter(Boolean);

  return (
    <Link href={`/bundles/${id}`} className={cardLinkClass}>
      <CardCover src={coverUrl} title={name} />
      <h3 className={cardTitleClass}>{name}</h3>
      <p className={`${cardSubClass} tabular-nums`}>
        {[getBundleTypeLabel(type), ...contents].join(" · ")}
      </p>
    </Link>
  );
}
