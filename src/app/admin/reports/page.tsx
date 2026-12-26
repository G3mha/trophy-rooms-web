"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { GET_REPORT_OWNER, GET_REPORT_QUEUE, GET_REPORTS_FOR } from "@/graphql/admin_queries";
import { DELETE_ACHIEVEMENT_SET, DELETE_PRODUCT, MODERATE } from "@/graphql/admin_mutations";
import { AppImage, Button, CatalogHero, EmptyState, Facts, PageSkeleton, QueryState } from "@/components";
import { reasonLabel } from "@/components/ReportDialog";
import { AdminConfirmDialog } from "@/components/admin";
import { ProductDialog } from "@/components/admin/ProductDialog";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/ui/form-field";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { gameHref, productHref, userHref } from "@/lib/links";
import { catalogWrite, getMutationMessage } from "@/lib/mutation-utils";

type Target = "USER" | "PRODUCT" | "LIST";

interface Group {
  target: Target;
  targetId: string;
  title: string;
  imageUrl?: string | null;
  gameSlug?: string | null;
  ownerId?: string | null;
  ownerSuspended: boolean;
  count: number;
  reasons: string[];
  latestAt: string;
}

interface Report {
  id: string;
  reason: string;
  details?: string | null;
  createdAt?: string | null;
  reporter?: { id: string; name?: string | null } | null;
}

// The simple actions per kind of item. Edit, Delete and Suspend are handled apart.
const ACTIONS: Record<Target, { action: string; label: string; done: string }[]> = {
  USER: [
    { action: "CLEAR_NAME", label: "Clear name", done: "Name cleared." },
    { action: "CLEAR_BIO", label: "Clear bio", done: "Bio cleared." },
    { action: "REMOVE_AVATAR", label: "Remove avatar", done: "Avatar removed." },
    { action: "REMOVE_SOCIAL_LINKS", label: "Remove social handles", done: "Social handles removed." },
  ],
  PRODUCT: [{ action: "REMOVE_PRODUCT_PHOTOS", label: "Remove photos", done: "Photos removed." }],
  LIST: [{ action: "MAKE_LIST_PRIVATE", label: "Make private", done: "List made private." }],
};

function itemHref(group: Group) {
  if (group.target === "USER") return userHref(group.targetId);
  if (group.target === "PRODUCT") return productHref(group.targetId);
  return group.gameSlug ? gameHref(group.gameSlug) : null;
}

export default function AdminReportsPage() {
  const { data, loading, error, refetch } = useQuery<{ reportQueue: Group[] }>(GET_REPORT_QUEUE, {
    fetchPolicy: "cache-and-network",
    notifyOnNetworkStatusChange: true,
  });
  const queue = data?.reportQueue ?? [];
  const [openKey, setOpenKey] = useState<string>();

  return (
    <div>
      <CatalogHero title="Reports" />
      <QueryState
        isLoading={loading && !data}
        skeleton={<PageSkeleton variant="rows" label="Loading reports" header={false} />}
        error={error}
        errorTitle="Couldn’t load the reports"
        errorAction={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
        isEmpty={queue.length === 0}
        emptyState={<EmptyState icon={<Flag />} title="No open reports" />}
      >
        <ul className="divide-y divide-line">
          {queue.map((group) => {
            const key = `${group.target}:${group.targetId}`;
            return (
              <ReportRow
                key={key}
                group={group}
                open={openKey === key}
                onToggle={() => setOpenKey(openKey === key ? undefined : key)}
                // The item may be gone or already handled, so the queue is what's true
                onChanged={() => {
                  setOpenKey(undefined);
                  refetch();
                }}
              />
            );
          })}
        </ul>
      </QueryState>
    </div>
  );
}

function ReportRow({
  group,
  open,
  onToggle,
  onChanged,
}: {
  group: Group;
  open: boolean;
  onToggle: () => void;
  onChanged: () => void;
}) {
  const href = itemHref(group);
  const panelId = `report-${group.target}-${group.targetId}`;
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <div className="h-14 w-10 shrink-0 overflow-hidden rounded-sm bg-surface ring-1 ring-white/[0.06]">
          {group.imageUrl && <AppImage src={group.imageUrl} alt="" className="size-full object-cover" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{group.title}</p>
          <p className="text-[13px] text-fg-3">
            <Facts
              facts={[
                `${group.count} ${group.count === 1 ? "report" : "reports"}`,
                group.reasons.map(reasonLabel).join(", "),
                group.ownerSuspended && "Suspended",
              ]}
            />
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          {open ? "Close" : "Review"}
        </Button>
      </div>
      {open && (
        <div id={panelId} className="mt-4 pl-[52px]">
          <ReportDetail group={group} href={href} onChanged={onChanged} />
        </div>
      )}
    </li>
  );
}

function ReportDetail({ group, href, onChanged }: { group: Group; href: string | null; onChanged: () => void }) {
  const { data, loading, error } = useQuery<{ reportsFor: Report[] }>(GET_REPORTS_FOR, {
    variables: { target: group.target, targetId: group.targetId },
    fetchPolicy: "network-only",
  });
  // A user's report is about the owner, so their name is the title
  const { data: ownerData } = useQuery<{ user: { id: string; name?: string | null } | null }>(GET_REPORT_OWNER, {
    variables: { id: group.ownerId },
    skip: !group.ownerId || group.target === "USER",
  });
  const ownerName = group.target === "USER" ? group.title : ownerData?.user?.name?.trim() || "owner";

  const [moderate] = useMutation(MODERATE);
  const [deleteProduct] = useMutation(DELETE_PRODUCT);
  const [deleteSet] = useMutation(DELETE_ACHIEVEMENT_SET);
  const [busy, setBusy] = useState(false);
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);

  // Whatever happens, the queue reloads: a NOT_FOUND means the item went away since it loaded
  const act = async (action: string, done: string, extra?: string) => {
    setBusy(true);
    try {
      const { data: result } = await moderate({
        variables: { input: { target: group.target, targetId: group.targetId, action, reason: extra || undefined } },
      });
      if (result?.moderate?.success) toast.success(done);
      else toast.error(getMutationMessage(result?.moderate?.error));
    } catch (err) {
      toast.error(getMutationMessage(err as Error));
    }
    setBusy(false);
    onChanged();
  };

  const remove = async () => {
    setBusy(true);
    const write =
      group.target === "PRODUCT"
        ? deleteProduct({ variables: { id: group.targetId } })
        : deleteSet({ variables: { id: group.targetId } });
    await catalogWrite(write, `Deleted ${group.title}.`);
    setBusy(false);
    setDeleting(false);
    onChanged();
  };

  return (
    <div className="flex flex-col gap-5">
      <QueryState
        isLoading={loading}
        skeleton={<PageSkeleton variant="rows" label="Loading reports" header={false} count={2} />}
        error={error}
        errorTitle="Couldn’t load these reports"
      >
        <ul className="divide-y divide-line">
          {(data?.reportsFor ?? []).map((report) => (
            <li key={report.id} className="py-2.5 text-sm">
              <p className="text-fg">
                <Facts
                  facts={[
                    reasonLabel(report.reason),
                    <span key="reporter" className="text-fg-3">{report.reporter?.name?.trim() || "Someone"}</span>,
                    report.createdAt && (
                      <span className="text-fg-3">{new Date(report.createdAt).toLocaleDateString()}</span>
                    ),
                  ]}
                />
              </p>
              {report.details && <p className="mt-1 whitespace-pre-line break-words text-fg-2">{report.details}</p>}
            </li>
          ))}
        </ul>
      </QueryState>

      <div className="flex flex-wrap gap-2">
        {href && (
          <Button variant="secondary" size="sm" href={href}>
            View {group.target === "LIST" ? "list" : group.target === "USER" ? "profile" : "product"}
          </Button>
        )}
        <Button variant="secondary" size="sm" disabled={busy} onClick={() => act("DISMISS", "Dismissed.")}>
          Dismiss
        </Button>
        {ACTIONS[group.target].map(({ action, label, done }) => (
          <Button key={action} variant="secondary" size="sm" disabled={busy} onClick={() => act(action, done)}>
            {label}
          </Button>
        ))}
        {group.target === "PRODUCT" && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setEditing(true)}>
            Edit
          </Button>
        )}
        {group.target !== "USER" && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setDeleting(true)}>
            Delete
          </Button>
        )}
        {group.ownerId && !group.ownerSuspended && (
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setSuspending(true)}>
            Suspend {ownerName}
          </Button>
        )}
      </div>

      {editing && <ProductDialog productId={group.targetId} onClose={() => setEditing(false)} onSaved={() => {}} />}
      <AdminConfirmDialog
        open={deleting}
        title={`Delete ${group.title}?`}
        description={
          group.target === "PRODUCT"
            ? "Its box photos and reports go with it. A product with copies or buylist items can’t be deleted."
            : "The list and its reports are deleted. This can’t be undone."
        }
        confirmLabel={group.target === "PRODUCT" ? "Delete product" : "Delete list"}
        loading={busy}
        onOpenChange={(next) => !busy && setDeleting(next)}
        onConfirm={remove}
      />
      <Dialog open={suspending} onOpenChange={(next) => !busy && setSuspending(next)}>
        <DialogContent className="sm:max-w-[460px]">
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={async (e) => {
              e.preventDefault();
              await act("SUSPEND_OWNER", `Suspended ${ownerName}.`, reason.trim());
              setSuspending(false);
            }}
          >
            <DialogHeader>
              <DialogTitle>Suspend {ownerName}?</DialogTitle>
              <DialogDescription>They can still sign in and look around, but can’t add or change anything.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <FormField label="Reason (optional)" htmlFor="suspend-reason" hint="They see this in their suspension banner">
                <Textarea id="suspend-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </FormField>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setSuspending(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" loading={busy}>
                Suspend
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
