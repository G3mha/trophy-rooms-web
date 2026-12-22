"use client";

import Link from "next/link";
import { SharedAccountNotice } from "shared-account";
import { useAuth } from "@/lib/auth";
import { accountUI } from "@/lib/shared-account";
import { PageShell } from "./PageShell";

const linkClass =
  "rounded-sm text-fg underline decoration-line-strong underline-offset-4 focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

/** Tells each person once that their account is also their Shiny Radar account */
export function SharedAccountBanner() {
  const { userId } = useAuth();
  if (!userId) return null;
  return (
    <PageShell className="pt-4 empty:hidden">
      <SharedAccountNotice
        userId={userId}
        ui={accountUI}
        links={
          <>
            <Link href="/account" className={linkClass}>Your account</Link>
            <Link href="/privacy" className={linkClass}>Privacy policy</Link>
          </>
        }
      />
    </PageShell>
  );
}
