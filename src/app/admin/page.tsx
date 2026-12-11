"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client";
import {
  GET_PLATFORMS,
  GET_GAMES_ADMIN,
  GET_ACHIEVEMENT_SETS_ADMIN,
  GET_USERS_ADMIN,
  GET_BUNDLES,
} from "@/graphql/admin_queries";
import { Gamepad, Layers, Trophy, Star, Users, Puzzle, Package } from "lucide-react";
import { Skeleton, CatalogHero } from "@/components";

export default function AdminDashboardPage() {
  const { data: platformsData, loading: platformsLoading } = useQuery(GET_PLATFORMS);
  const { data: gamesData, loading: gamesLoading } = useQuery(GET_GAMES_ADMIN, {
    variables: { first: 1 },
  });
  const { data: setsData, loading: setsLoading } = useQuery(GET_ACHIEVEMENT_SETS_ADMIN);
  const { data: usersData, loading: usersLoading } = useQuery(GET_USERS_ADMIN, {
    variables: { first: 1 },
  });
  const { data: bundlesData, loading: bundlesLoading } = useQuery(GET_BUNDLES);

  // Game versions, trophies and DLCs have no count query here, so no count.
  const areas = [
    { label: "Platforms", href: "/admin/platforms", icon: Gamepad, count: platformsData?.platforms?.length || 0, loading: platformsLoading },
    { label: "Games", href: "/admin/games", icon: Layers, count: gamesData?.games?.totalCount || 0, loading: gamesLoading },
    { label: "Game versions", href: "/admin/game-versions", icon: Layers },
    { label: "Trophy lists", href: "/admin/trophy-lists", icon: Trophy, count: setsData?.achievementSets?.length || 0, loading: setsLoading },
    { label: "Trophies", href: "/admin/trophies", icon: Star },
    { label: "DLCs and expansions", href: "/admin/dlcs", icon: Puzzle },
    { label: "Bundles", href: "/admin/bundles", icon: Package, count: bundlesData?.bundles?.length || 0, loading: bundlesLoading },
    { label: "Users and roles", href: "/admin/users", icon: Users, count: usersData?.users?.totalCount || 0, loading: usersLoading },
  ];

  return (
    <div>
      <CatalogHero title="Admin" />
      <ul className="divide-y divide-line border-y border-line">
        {areas.map(({ label, href, icon: Icon, count, loading }) => (
          <li key={href}>
            <Link
              href={href}
              className="flex items-center gap-3 py-3 text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
            >
              <Icon size={16} className="shrink-0 text-fg-3" />
              <span className="min-w-0 flex-1">{label}</span>
              {loading ? (
                <Skeleton className="h-3.5 w-8" />
              ) : count !== undefined ? (
                <span className="tabular-nums text-fg-3">{count.toLocaleString()}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
