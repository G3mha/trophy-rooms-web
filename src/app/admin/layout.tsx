"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@apollo/client";
import { useAuth, RedirectToSignIn } from "@/lib/auth";
import { GET_ME } from "@/graphql/queries";
import { PageSkeleton, EmptyState, Button, PageShell } from "@/components";
import { cn } from "@/lib/utils";
import {
  Gamepad,
  Layers,
  Star,
  Trophy,
  Users,
  Puzzle,
  Package,
  Flag,
  Lock,
  Menu,
  X,
} from "lucide-react";

const FOCUSABLE = "a[href], button:not([disabled])";

// Only for admins: the queue's API refuses trusted users
const moderationLinks = {
  section: "Moderation",
  links: [{ href: "/admin/reports", label: "Reports", icon: Flag }],
};

const adminLinks = [
  {
    section: "Content",
    links: [
      { href: "/admin/platforms", label: "Platforms", icon: Gamepad },
      { href: "/admin/games", label: "Games", icon: Layers },
      { href: "/admin/trophy-lists", label: "Trophy lists", icon: Trophy },
      { href: "/admin/trophies", label: "Trophies", icon: Star },
      { href: "/admin/dlcs", label: "DLCs and expansions", icon: Puzzle },
      { href: "/admin/products", label: "Products", icon: Package },
    ],
  },
  {
    section: "People",
    links: [
      { href: "/admin/users", label: "Users and roles", icon: Users },
    ],
  },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { isSignedIn, isLoaded } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const wasOpen = useRef(false);

  const { data: meData, loading: meLoading } = useQuery(GET_ME, {
    skip: !isSignedIn,
  });

  const isAdmin =
    meData?.me?.role === "ADMIN" || meData?.me?.role === "TRUSTED";

  const groups = meData?.me?.role === "ADMIN" ? [...adminLinks, moderationLinks] : adminLinks;

  // Close sidebar when navigating on mobile
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  // The drawer only exists below 1024px, so widening the window closes it
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setSidebarOpen(false);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Escape closes the drawer; focus moves in on open and back to the button on close
  useEffect(() => {
    if (sidebarOpen) {
      sidebarRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setSidebarOpen(false);
        if (e.key !== "Tab") return;
        // Keep Tab inside the open drawer
        const links = sidebarRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
        if (!links?.length) return;
        const first = links[0];
        const last = links[links.length - 1];
        const inside = sidebarRef.current?.contains(document.activeElement);
        if (!inside || (e.shiftKey && document.activeElement === first)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      };
      document.addEventListener("keydown", onKey);
      wasOpen.current = true;
      return () => document.removeEventListener("keydown", onKey);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      menuButtonRef.current?.focus();
    }
  }, [sidebarOpen]);

  if (!isLoaded || meLoading) {
    return (
      <PageShell className="py-10">
        <PageSkeleton variant="rows" label="Checking access" />
      </PageShell>
    );
  }

  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  if (!isAdmin) {
    return (
      <PageShell className="py-10">
        <EmptyState
          icon={<Lock size={48} />}
          title="Admin access required"
          description="You don't have permission to access the admin dashboard."
          action={<Button href="/">Back home</Button>}
        />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <div className="lg:grid lg:grid-cols-[220px_1fr]">
        <div className="flex items-center justify-between border-b border-line py-3 lg:hidden">
          <Link
            href="/admin"
            className="heading-display text-[20px] text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
          >
            Admin
          </Link>
          <Button
            ref={menuButtonRef}
            variant="ghost"
            size="icon-sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
            aria-label={sidebarOpen ? "Close menu" : "Open menu"}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </Button>
        </div>

        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          id="admin-sidebar"
          ref={sidebarRef}
          {...(sidebarOpen && {
            role: "dialog",
            "aria-modal": true,
            "aria-label": "Admin menu",
          })}
          className={cn(
            "lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto lg:border-r lg:border-line lg:py-8 lg:pr-6",
            sidebarOpen
              ? "max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:w-72 max-lg:overflow-y-auto max-lg:border-r max-lg:border-line max-lg:bg-surface max-lg:p-6"
              : "max-lg:hidden"
          )}
        >
          <div className="flex items-center justify-between">
            <Link
              href="/admin"
              className="heading-display block rounded-sm text-[20px] text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg"
            >
              Admin
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </Button>
          </div>

          <nav aria-label="Admin" className="mt-6 space-y-6">
            {groups.map((group) => (
              <div key={group.section}>
                <h3 className="mb-2 px-3 text-xs font-semibold uppercase tracking-[0.1em] text-fg-3">
                  {group.section}
                </h3>
                <ul className="space-y-0.5">
                  {group.links.map((link) => {
                    const isActive = pathname === link.href;
                    const Icon = link.icon;
                    return (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          onClick={() => setSidebarOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg",
                            isActive
                              ? "bg-white/[0.06] text-fg"
                              : "text-fg-2 hover:bg-white/5 hover:text-fg"
                          )}
                        >
                          <Icon size={16} className="shrink-0 text-fg-3" />
                          <span>{link.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        <div className="min-w-0 py-8 lg:pl-10">{children}</div>
      </div>
    </PageShell>
  );
}
