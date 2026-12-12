"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useQuery } from "@apollo/client";
import { LayoutDashboard, Trophy, Library, Disc, ShoppingCart, Shield, CalendarClock, LogOut, RefreshCw, Settings, UserPen } from "lucide-react";
import { GET_ME } from "@/graphql/queries";
import { useAuth } from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobalSearch } from "./GlobalSearch";
import { PageShell } from "./PageShell";

const navLinks = [
  { href: "/games", label: "Games" },
  { href: "/products", label: "Products" },
  { href: "/leaderboards", label: "Leaderboards" },
  { href: "/activity", label: "Activity" },
];

const myStuffLinks = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/trophy-room", label: "My trophy room", Icon: Trophy },
  { href: "/library", label: "My library", Icon: Library },
  { href: "/journal", label: "Play journal", Icon: CalendarClock },
  { href: "/buylist", label: "My buylist", Icon: ShoppingCart },
  { href: "/collection", label: "My collection", Icon: Disc },
];

function UserMenu({ isAdmin }: { isAdmin: boolean }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const menuLinks = [
    ...myStuffLinks,
    ...(isAdmin ? [{ href: "/admin", label: "Admin", Icon: Shield }] : []),
    { href: "/sync", label: "Sync", Icon: RefreshCw },
    { href: "/profile", label: "Edit profile", Icon: UserPen },
    { href: "/account", label: "Account", Icon: Settings },
  ];

  const metadata = user?.user_metadata ?? {};
  const avatarUrl = metadata.avatar_url ?? metadata.picture;
  const displayName = metadata.full_name ?? metadata.name ?? user?.email ?? "";
  const initial = displayName.charAt(0).toUpperCase() || "?";

  const handleSignOut = async () => {
    await getSupabaseBrowserClient().auth.signOut();
    // Full reload so the Apollo cache drops the signed-in user's data
    window.location.assign("/");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account"
        className="flex size-[30px] items-center justify-center overflow-hidden rounded-full bg-surface ring-1 ring-line-strong text-sm font-semibold text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="size-full object-cover" />
        ) : (
          initial
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="min-w-56">
        <p className="truncate px-3 py-2 text-xs text-fg-3">{user?.email}</p>
        {menuLinks.map((link) => (
          <DropdownMenuItem
            key={link.href}
            render={<Link href={link.href} prefetch={false} />}
            className={pathname === link.href ? "text-fg" : "text-fg-2"}
          >
            <link.Icon />
            {link.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut} className="text-fg-2">
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Header() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const { data } = useQuery(GET_ME, { skip: !isSignedIn });
  const role = data?.me?.role;
  const isAdmin = role === "ADMIN" || role === "TRUSTED";

  return (
    <header className="h-16 shrink-0 border-b border-line">
      <PageShell className="flex h-full items-center gap-4 md:gap-6 lg:gap-10">
        <Link
          href="/"
          className="flex shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          <Image
            src="/logo.png"
            alt="Trophy Rooms"
            width={198}
            height={40}
            className="h-[26px] w-auto"
            priority
          />
        </Link>

        <nav className="hidden items-center gap-5 md:flex lg:gap-7">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-sm text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg ${
                pathname === link.href ? "text-fg" : "text-fg-2 hover:text-fg"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2 md:gap-5">
          {/* Home has its own search in the hero */}
          {pathname !== "/" && (
            <div className="hidden w-60 lg:block">
              <GlobalSearch variant="header" shortcut placeholder="Search games" />
            </div>
          )}
          {isLoaded && !isSignedIn && (
            <div className="flex items-center gap-2">
              <Button href="/sign-in" variant="ghost" size="sm" className="whitespace-nowrap">
                Sign in
              </Button>
              <Button href="/sign-up" variant="primary" size="sm" className="whitespace-nowrap">
                Sign up
              </Button>
            </div>
          )}
          {isSignedIn && <UserMenu isAdmin={isAdmin} />}
        </div>
      </PageShell>
    </header>
  );
}
