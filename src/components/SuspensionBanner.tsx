"use client";

import Link from "next/link";
import { useQuery } from "@apollo/client";
import { useAuth } from "@/lib/auth";
import { GET_MY_SUSPENSION } from "@/graphql";

export function SuspensionBanner() {
  const { isSignedIn } = useAuth();
  const { data } = useQuery<{ me: { suspendedAt?: string | null; suspensionReason?: string | null } | null }>(
    GET_MY_SUSPENSION,
    { skip: !isSignedIn },
  );
  const me = data?.me;
  if (!isSignedIn || !me?.suspendedAt) return null;

  return (
    <div role="status" className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-baseline gap-x-4 gap-y-1 px-[clamp(16px,3vw,40px)] py-3 text-sm">
        <p className="font-medium text-fg">Your account is suspended.</p>
        {me.suspensionReason && <p className="text-fg-2">{me.suspensionReason}</p>}
        <p className="text-fg-2">
          Contact{" "}
          <a
            href="mailto:legal@trophyrooms.app"
            className="rounded-sm text-fg underline decoration-line-strong underline-offset-4 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            legal@trophyrooms.app
          </a>
        </p>
        <Link
          href="/account"
          className="rounded-sm text-fg underline decoration-line-strong underline-offset-4 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        >
          Delete your account
        </Link>
      </div>
    </div>
  );
}
