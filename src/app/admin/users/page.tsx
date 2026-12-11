"use client";

import { useState, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@apollo/client";
import { toast } from "sonner";
import { GET_USERS_ADMIN } from "@/graphql/admin_queries";
import { SET_USER_ROLE } from "@/graphql/admin_mutations";
import { PageSkeleton, Pagination, CatalogHero, CatalogSearchField, EmptyState } from "@/components";
import { Users } from "lucide-react";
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
}

interface PageInfo {
  hasNextPage: boolean;
  endCursor: string | null;
}

const ROLE_LABELS: Record<string, string> = {
  USER: "User",
  TRUSTED: "Trusted",
  ADMIN: "Admin",
};

const DEFAULT_PAGE_SIZE = 20;

export default function AdminUsersPage() {
  const [userSearch, setUserSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Pagination state
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [currentPage, setCurrentPage] = useState(1);
  const [cursors, setCursors] = useState<Map<number, string | null>>(
    new Map([[1, null]])
  );

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(userSearch);
      // Reset pagination when search changes
      setCurrentPage(1);
      setCursors(new Map([[1, null]]));
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearch]);

  const {
    data: usersData,
    previousData: previousUsersData,
    loading: usersLoading,
    refetch: refetchUsers,
  } = useQuery(GET_USERS_ADMIN, {
    variables: {
      first: pageSize,
      after: cursors.get(currentPage) || null,
      search: debouncedSearch || undefined,
    },
  });

  const [setUserRole, { loading: updatingRole }] = useMutation(SET_USER_ROLE, {
    onCompleted: (data) => {
      const payload = data?.setUserRole;
      if (!payload?.success) {
        toast.error(getMutationMessage(payload?.error));
        return;
      }
      refetchUsers();
      toast.success("User role updated.");
    },
    onError: (error) => toast.error(error.message || "Failed to update user role."),
  });

  const shown = usersData ?? previousUsersData;
  const users =
    shown?.users?.edges?.map((e: { node: User }) => e.node) || [];
  const pageInfo: PageInfo = shown?.users?.pageInfo || {
    hasNextPage: false,
    endCursor: null,
  };
  const totalCount = shown?.users?.totalCount || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const handlePageChange = useCallback(
    (page: number) => {
      // pageInfo still holds the previous page until the refetch lands, so a
      // second press now would store a stale cursor
      if (usersLoading || page < 1 || page > totalPages) return;

      if (page === currentPage + 1 && pageInfo.endCursor) {
        setCursors((prev) => new Map(prev).set(page, pageInfo.endCursor));
      }

      if (page === 1) {
        setCursors(new Map([[1, null]]));
      }

      setCurrentPage(page);
    },
    [currentPage, pageInfo.endCursor, totalPages, usersLoading]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
    setCursors(new Map([[1, null]]));
  }, []);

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

      {totalCount > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
    </div>
  );
}
