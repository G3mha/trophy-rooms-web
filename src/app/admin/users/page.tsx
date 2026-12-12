"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, type FetchResult } from "@apollo/client";
import { toast } from "sonner";
import { GET_USERS_ADMIN } from "@/graphql/admin_queries";
import { SET_USER_ROLE, SUSPEND_USER, UNSUSPEND_USER } from "@/graphql/admin_mutations";
import { Button, PageSkeleton, CatalogHero, CatalogSearchField, EmptyState } from "@/components";
import { Users } from "lucide-react";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getMutationMessage } from "@/lib/mutation-utils";

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: string;
  suspendedAt?: string | null;
}

interface UsersData {
  users: { edges: { node: User }[]; pageInfo: { hasNextPage: boolean; endCursor: string | null }; totalCount: number };
}

const ROLE_LABELS: Record<string, string> = {
  USER: "User",
  TRUSTED: "Trusted",
  ADMIN: "Admin",
};

export default function AdminUsersPage() {
  const [userSearch, setUserSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(userSearch), 300);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // "Load more" appends the next page after the last cursor, so no page is
  // skipped or shown twice however fast it's pressed
  const {
    data: usersData,
    previousData: previousUsersData,
    loading: usersLoading,
    fetchMore,
  } = useQuery<UsersData>(GET_USERS_ADMIN, {
    variables: { search: debouncedSearch || undefined },
    // Keeps "Load more" busy while a page loads, so a double click can't fetch it twice
    notifyOnNetworkStatusChange: true,
  });

  // The answer carries the user's new role, which updates the cached row
  const [setUserRole, { loading: updatingRole }] = useMutation(SET_USER_ROLE, {
    onCompleted: (data) => {
      const payload = data?.setUserRole;
      if (!payload?.success) {
        toast.error(getMutationMessage(payload?.error));
        return;
      }
      toast.success("User role updated.");
    },
    onError: (error) => toast.error(error.message || "Failed to update user role."),
  });

  const [suspending, setSuspending] = useState<User>();
  const [reason, setReason] = useState("");
  const [suspendUser, { loading: suspendingUser }] = useMutation(SUSPEND_USER, {
    refetchQueries: [GET_USERS_ADMIN],
  });
  const [unsuspendUser, { loading: unsuspendingUser }] = useMutation(UNSUSPEND_USER, {
    refetchQueries: [GET_USERS_ADMIN],
  });

  // The answer says only whether it worked, so the list reloads to show the new state
  const runSuspension = async (write: Promise<FetchResult<unknown>>, done: string) => {
    try {
      const result = Object.values(((await write).data ?? {}) as Record<string, { success: boolean; error?: { message?: string | null } | null } | null>)[0];
      if (!result?.success) throw new Error(getMutationMessage(result?.error));
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(getMutationMessage(err as Error));
      return false;
    }
  };

  const shown = usersData ?? previousUsersData;
  const users = shown?.users?.edges?.map((e) => e.node) || [];
  const totalCount = shown?.users?.totalCount || 0;
  const pageInfo = shown?.users?.pageInfo;

  const handleRoleChange = (userId: string, role: string | null) => {
    if (role) {
      setUserRole({
        variables: { userId, role },
      });
    }
  };

  if (usersLoading && !shown) {
    return <PageSkeleton variant="rows" label="Loading users" />;
  }

  return (
    <div>
      <CatalogHero
        title="Users and roles"
        titleMeta={`${totalCount.toLocaleString()} ${totalCount === 1 ? "user" : "users"}`}
      />

      <div className="mb-6 flex">
        <CatalogSearchField
          aria-label="Search users"
          placeholder="Search by name or email..."
          value={userSearch}
          onChange={(event) => setUserSearch(event.target.value)}
        />
      </div>

      {users.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="No users found"
          description={userSearch ? `No users match "${userSearch}".` : undefined}
        />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {users.map((user: User) => {
            const name = user.name || "Unnamed user";
            return (
              <li
                key={user.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <span className="text-sm font-medium max-sm:min-w-0 max-sm:flex-1">{name}</span>
                <span className="min-w-0 flex-1 text-[13px] text-fg-3 break-all max-sm:order-last max-sm:basis-full">
                  {user.email}
                </span>
                <span className="text-[13px] text-fg-3 tabular-nums">
                  {new Date(user.createdAt).toLocaleDateString()}
                </span>
                {user.suspendedAt && <span className="text-[13px] text-fg-2">Suspended</span>}
                {user.suspendedAt ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={unsuspendingUser}
                    onClick={() =>
                      runSuspension(unsuspendUser({ variables: { userId: user.id } }), `Unsuspended ${name}.`)
                    }
                  >
                    Unsuspend
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={() => { setReason(""); setSuspending(user); }}>
                    Suspend
                  </Button>
                )}
                <Select
                  value={user.role}
                  onValueChange={(value) => handleRoleChange(user.id, value)}
                  disabled={updatingRole}
                >
                  <SelectTrigger
                    aria-label={`Role for ${name}`}
                    className="min-h-9 w-32 px-3 py-1.5 text-sm"
                  >
                    <SelectValue>{ROLE_LABELS[user.role] || user.role}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">User</SelectItem>
                    <SelectItem value="TRUSTED">Trusted</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </li>
            );
          })}
        </ul>
      )}

      {usersData && pageInfo?.hasNextPage && (
        <div className="mt-8 flex justify-center">
          <Button
            variant="secondary"
            loading={usersLoading}
            onClick={() => fetchMore({ variables: { after: pageInfo.endCursor } })}
          >
            Load more
          </Button>
        </div>
      )}

      <Dialog open={Boolean(suspending)} onOpenChange={(open) => !open && !suspendingUser && setSuspending(undefined)}>
        <DialogContent className="sm:max-w-[460px]">
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!suspending) return;
              const name = suspending.name || "Unnamed user";
              const ok = await runSuspension(
                suspendUser({ variables: { userId: suspending.id, reason: reason.trim() || undefined } }),
                `Suspended ${name}.`,
              );
              if (ok) setSuspending(undefined);
            }}
          >
            <DialogHeader>
              <DialogTitle>Suspend {suspending?.name || "Unnamed user"}?</DialogTitle>
              <DialogDescription>They can still sign in and look around, but can&apos;t add or change anything.</DialogDescription>
            </DialogHeader>
            <DialogBody>
              <FormField label="Reason (optional)" htmlFor="user-suspend-reason" hint="They see this in their suspension banner">
                <Textarea id="user-suspend-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </FormField>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setSuspending(undefined)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" loading={suspendingUser}>
                Suspend
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
