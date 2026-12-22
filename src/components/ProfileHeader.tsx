"use client";

import type { ReactNode } from "react";
import { Trophy, Share2, Pencil } from "lucide-react";
import { getDisplayName } from "@/lib/avatar-utils";
import { SOCIAL_NETWORKS } from "shared-account";
import { socialLabel, type SocialLink } from "@/lib/profile";
import { cn } from "@/lib/utils";
import { TIER_STYLES, type AchievementTier } from "./AchievementCard";
import { Button } from "./Button";
import { UserAvatar } from "./UserAvatar";

interface UserStats {
  goldCount: number;
  silverCount: number;
  bronzeCount: number;
  completionRate: number;
}

interface ProfileHeaderProps {
  name: string | null | undefined;
  userId: string;
  memberSince: string;
  achievementCount: number;
  trophyCount: number;
  gamesPlayed: number;
  stats?: UserStats;
  isOwnProfile?: boolean;
  onShare?: () => void;
  avatarUrl?: string | null;
  bio?: string | null;
  socialLinks?: SocialLink[];
  // The person's Shiny Radar profile, when they linked it
  shinyRadarUrl?: string | null;
  // Beside the name on someone else's profile, e.g. the more menu
  actions?: ReactNode;
  // Edit mode: each part's editor inside that part's own box, so nothing moves.
  // links are the row's <li> items.
  editor?: { avatar: ReactNode; name: ReactNode; bio: ReactNode; links: ReactNode; actions: ReactNode };
}

// Shared by each part and its editor, so edit mode keeps every box where it was
const nameClass = "heading-display text-[32px] break-words sm:text-[40px]";
const bioClass = "mt-6 max-w-[64ch] whitespace-pre-line break-words text-fg-2";
const linksRowClass = "flex flex-wrap gap-x-6 gap-y-2 text-sm";
export const linkItemClass = "flex min-w-0 items-baseline gap-2";
export const avatarClass = "size-16 text-2xl sm:size-[88px]";
// The corner badge: Platinum Master on the profile, the camera in edit mode
export const avatarBadgeClass =
  "absolute -right-0.5 -bottom-0.5 flex size-[22px] items-center justify-center rounded-full bg-bg ring-1";

const linkClass =
  "rounded-sm text-fg [overflow-wrap:anywhere] decoration-line-strong underline-offset-4 hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

export function ProfileHeader({
  name,
  userId,
  memberSince,
  achievementCount,
  trophyCount,
  gamesPlayed,
  stats,
  isOwnProfile = false,
  onShare,
  avatarUrl,
  bio,
  socialLinks = [],
  shinyRadarUrl,
  actions,
  editor,
}: ProfileHeaderProps) {
  const networkOrder = SOCIAL_NETWORKS.map((n) => n.network as string);
  const sortedLinks = [...socialLinks].sort(
    (a, b) => networkOrder.indexOf(a.network) - networkOrder.indexOf(b.network)
  );
  const formattedDate = new Date(memberSince).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const tiers: { tier: AchievementTier; bar: string; count: number }[] = stats
    ? [
        { tier: "GOLD", bar: "bg-gold", count: stats.goldCount },
        { tier: "SILVER", bar: "bg-silver", count: stats.silverCount },
        { tier: "BRONZE", bar: "bg-bronze", count: stats.bronzeCount },
      ]
    : [];
  const tierTotal = tiers.reduce((sum, t) => sum + t.count, 0);

  const statItems = [
    { label: "Platinums", value: trophyCount },
    { label: "Trophies", value: achievementCount },
    { label: "Games played", value: gamesPlayed },
    ...(stats ? [{ label: "Completion", value: `${stats.completionRate}%` }] : []),
  ];

  return (
    <section aria-label="Profile" className="border-b border-line pb-8">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="relative shrink-0">
          {editor?.avatar ?? (
            <>
              <UserAvatar name={name} userId={userId} avatarUrl={avatarUrl} className={avatarClass} />
              {trophyCount >= 10 && (
                <span
                  role="img"
                  aria-label="Platinum Master"
                  title="Platinum Master"
                  className={cn(avatarBadgeClass, "text-platinum ring-platinum")}
                >
                  <Trophy size={12} aria-hidden />
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div className="min-w-0 sm:flex-1">
            {editor ? (
              <div className={nameClass}>{editor.name}</div>
            ) : (
              <h1 className={nameClass}>{getDisplayName(name, userId)}</h1>
            )}
            <p className="mt-1 text-[13px] text-fg-3">Member since {formattedDate}</p>
          </div>
          {editor && <div className="flex shrink-0 gap-2">{editor.actions}</div>}
          {isOwnProfile && !editor && (
            <div className="flex shrink-0 gap-2">
              <Button variant="secondary" size="sm" href="/trophy-room?edit">
                <Pencil size={15} aria-hidden /> Edit profile
              </Button>
              {onShare && (
                // Edit profile's height, so the two sit level
                <Button variant="secondary" size="icon" className="h-9 w-9" aria-label="Share profile" onClick={onShare}>
                  <Share2 size={16} aria-hidden />
                </Button>
              )}
            </div>
          )}
          {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
        </div>
      </div>

      {editor ? (
        <>
          <div className={bioClass}>{editor.bio}</div>
          <ul className={cn(linksRowClass, "mt-3")}>{editor.links}</ul>
        </>
      ) : (
        bio && <p className={bioClass}>{bio}</p>
      )}

      {!editor && (sortedLinks.length > 0 || shinyRadarUrl) && (
        <ul className={cn(linksRowClass, bio ? "mt-3" : "mt-6")}>
          {sortedLinks.map((link) => (
            <li key={link.id} className={linkItemClass}>
              <span className="text-fg-3">{socialLabel(link.network)}</span>
              {link.url ? (
                <a className={linkClass} href={link.url} target="_blank" rel="noopener noreferrer nofollow">
                  {link.handle}
                </a>
              ) : (
                <span className="text-fg [overflow-wrap:anywhere]">{link.handle}</span>
              )}
            </li>
          ))}
          {shinyRadarUrl && (
            <li className={linkItemClass}>
              <span className="text-fg-3">Shiny Radar</span>
              <a className={linkClass} href={shinyRadarUrl} target="_blank" rel="noopener noreferrer">
                {shinyRadarUrl.replace("https://", "")}
              </a>
            </li>
          )}
        </ul>
      )}

      <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
        {statItems.map((item) => (
          <div key={item.label} className="flex flex-col-reverse gap-1">
            <dt className="text-sm text-fg-2">{item.label}</dt>
            <dd className="heading-display text-[28px] tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      {tierTotal > 0 && (
        <div className="mt-6 max-w-md">
          <div aria-hidden className="flex h-1.5 gap-0.5">
            {tiers.map(
              (t) =>
                t.count > 0 && (
                  <span key={t.tier} className={cn("rounded-sm", t.bar)} style={{ flexGrow: t.count }} />
                )
            )}
          </div>
          <ul aria-label="Trophies by tier" className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {tiers.map((t) => (
              <li key={t.tier} className="flex items-baseline gap-2">
                <span className={cn("text-[11px] font-semibold tracking-[0.1em] uppercase", TIER_STYLES[t.tier].text)}>
                  {TIER_STYLES[t.tier].label}
                </span>
                <span className="text-sm text-fg tabular-nums">{t.count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
