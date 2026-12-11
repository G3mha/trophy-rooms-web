import { CalendarDays } from "lucide-react";
import { CatalogHero } from "@/components/CatalogHero";
import { PageShell } from "@/components/PageShell";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <PageShell width="reading" className="py-10">
      <CatalogHero
        title={title}
        stats={[{ icon: <CalendarDays size={16} aria-hidden />, label: `Last updated ${updated}` }]}
      />
      <div className="[&_a]:text-fg [&_a]:underline [&_a]:underline-offset-4 [&_a]:rounded-sm [&_a]:focus-visible:outline-none [&_a]:focus-visible:ring-2 [&_a]:focus-visible:ring-fg [&_a]:focus-visible:ring-offset-2 [&_a]:focus-visible:ring-offset-bg [&_h2]:heading-display [&_h2]:mb-4 [&_h2]:text-[22px] [&_li]:mb-2 [&_p]:mb-4 [&_p]:leading-7 [&_p]:text-fg-2 [&_section]:mb-10 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:text-fg-2">
        {children}
      </div>
    </PageShell>
  );
}
