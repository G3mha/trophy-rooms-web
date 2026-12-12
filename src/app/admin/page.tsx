"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client";
import { GET_PLATFORMS, GET_GAMES_ADMIN, GET_USERS_ADMIN, GET_OPEN_REPORT_COUNT } from "@/graphql/admin_queries";
import { GET_ME } from "@/graphql/queries";
import { Gamepad, Layers, Trophy, Star, Users, Puzzle, Package, Flag } from "lucide-react";
import { Skeleton, CatalogHero } from "@/components";

export default function AdminDashboardPage() {
  const { data: platformsData, loading: platformsLoading } = useQuery(GET_PLATFORMS);
  const { data: gamesData, loading: gamesLoading } = useQuery(GET_GAMES_ADMIN, {
    variables: { first: 1 },
  });
  const { data: usersData, loading: usersLoading } = useQuery(GET_USERS_ADMIN, {
    variables: { first: 1 },
  });

  // The queue is for admins only; trusted users reach this page too
  const { data: meData } = useQuery(GET_ME);
  const isAdmin = meData?.me?.role === "ADMIN";
  const { data: reportsData, loading: reportsLoading } = useQuery(GET_OPEN_REPORT_COUNT, { skip: !isAdmin });

  // Only platforms, games and users have a count the API gives. A count that
  // failed to load shows nothing rather than 0.
  const areas = [
    { label: "Platforms", href: "/admin/platforms", icon: Gamepad, count: platformsData?.platforms?.length, loading: platformsLoading },
    { label: "Games", href: "/admin/games", icon: Layers, count: gamesData?.games?.totalCount, loading: gamesLoading },
    { label: "Trophy lists", href: "/admin/trophy-lists", icon: Trophy },
    { label: "Trophies", href: "/admin/trophies", icon: Star },
    { label: "DLCs and expansions", href: "/admin/dlcs", icon: Puzzle },
    { label: "Products", href: "/admin/products", icon: Package },
    { label: "Users and roles", href: "/admin/users", icon: Users, count: usersData?.users?.totalCount, loading: usersLoading },
    ...(isAdmin
      ? [{ label: "Open reports", href: "/admin/reports", icon: Flag, count: reportsData?.openReportCount, loading: reportsLoading }]
      : []),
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
              ) : count != null ? (
                <span className="tabular-nums text-fg-3">{count.toLocaleString()}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
