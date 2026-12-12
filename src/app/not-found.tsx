import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageShell } from "@/components/PageShell";

export const metadata: Metadata = {
  title: "Page not found - Trophy Rooms",
};

export default function NotFound() {
  return (
    <PageShell className="py-10">
      <EmptyState
        icon={<SearchX size={48} />}
        title="Page not found"
        description="This page doesn't exist or has been moved."
        action={<Button href="/">Back to home</Button>}
      />
    </PageShell>
  );
}
