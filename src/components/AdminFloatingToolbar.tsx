"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@apollo/client";
import { toast } from "sonner";
import {
  ChevronDown,
  Copy,
  ExternalLink,
  Pencil,
  Settings,
  Trash2,
  Trophy,
} from "lucide-react";
import { useAdminMode, type EntityType } from "@/contexts/AdminModeContext";
import { AdminConfirmDialog } from "@/components/admin";
import { DELETE_GAME } from "@/graphql/admin_mutations";
import { GameEditModal } from "@/components/admin/GameEditModal";
import { GameCloneModal } from "@/components/admin/GameCloneModal";
import { Button } from "@/components/ui/button";

interface ActionButton {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

function getEntityLabel(type: EntityType): string {
  switch (type) {
    case "game":
      return "Game";
    case "bundle":
      return "Bundle";
    case "achievementSet":
      return "Trophy List";
    case "dlc":
      return "DLC";
  }
}

export function AdminFloatingToolbar() {
  const router = useRouter();
  const { isAdmin, currentEntity, isCollapsed, setIsCollapsed } = useAdminMode();

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  const [deleteGame, { loading: deleting }] = useMutation(DELETE_GAME, {
    onCompleted: (data) => {
      if (data?.deleteGame?.success) {
        toast.success("Game deleted successfully.");
        setIsDeleteConfirmOpen(false);
        router.push("/games");
      } else {
        toast.error(data?.deleteGame?.error?.message || "Failed to delete game.");
      }
    },
    onError: (error) => {
      toast.error(error.message || "Failed to delete game.");
    },
  });

  if (!isAdmin || !currentEntity) {
    return null;
  }

  const handleDelete = async () => {
    if (currentEntity.type === "game") {
      await deleteGame({ variables: { id: currentEntity.id } });
    }
  };

  const handleViewInAdmin = () => {
    switch (currentEntity.type) {
      case "game":
        router.push(`/admin/games?search=${encodeURIComponent(currentEntity.title)}`);
        break;
      case "bundle":
        router.push(`/admin/bundles?search=${encodeURIComponent(currentEntity.title)}`);
        break;
      case "achievementSet":
        router.push(`/admin/trophy-lists?search=${encodeURIComponent(currentEntity.title)}`);
        break;
    }
  };

  const handleManageAchievements = () => {
    // Trophy lists hang off the game family; a title search would also match sequels
    router.push(
      currentEntity.gameFamilyId
        ? `/admin/trophy-lists?familyId=${encodeURIComponent(currentEntity.gameFamilyId)}`
        : `/admin/trophy-lists?search=${encodeURIComponent(currentEntity.title)}`
    );
  };

  const getActions = (): ActionButton[] => {
    switch (currentEntity.type) {
      case "game":
        return [
          {
            icon: <Pencil size={16} />,
            label: "Edit Game",
            onClick: () => setIsEditModalOpen(true),
          },
          {
            icon: <Copy size={16} />,
            label: "Add to Platforms",
            onClick: () => setIsCloneModalOpen(true),
          },
          {
            icon: <Trophy size={16} />,
            label: "Manage Trophies",
            onClick: handleManageAchievements,
          },
          {
            icon: <ExternalLink size={16} />,
            label: "View in Admin",
            onClick: handleViewInAdmin,
          },
          {
            icon: <Trash2 size={16} />,
            label: "Delete",
            onClick: () => setIsDeleteConfirmOpen(true),
          },
        ];
      case "bundle":
        return [
          {
            icon: <Pencil size={16} />,
            label: "Edit Bundle",
            onClick: handleViewInAdmin,
          },
          {
            icon: <ExternalLink size={16} />,
            label: "View in Admin",
            onClick: handleViewInAdmin,
          },
        ];
      case "achievementSet":
        return [
          {
            icon: <Pencil size={16} />,
            label: "Edit List",
            onClick: handleViewInAdmin,
          },
          {
            icon: <ExternalLink size={16} />,
            label: "View in Admin",
            onClick: handleViewInAdmin,
          },
        ];
      default:
        return [];
    }
  };

  const actions = getActions();

  if (isCollapsed) {
    return (
      <button
        type="button"
        className="fixed bottom-6 right-6 z-50 flex size-11 items-center justify-center rounded-full border border-line-strong bg-surface text-fg transition-colors duration-150 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fg focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
        onClick={() => setIsCollapsed(false)}
        aria-label="Open admin toolbar"
      >
        <Settings size={20} />
      </button>
    );
  }

  return (
    <>
      <div className="fixed bottom-6 right-6 z-50 w-72 max-w-[calc(100vw-3rem)] rounded-lg border border-line bg-surface shadow-[0_12px_32px_rgba(0,0,0,0.5)]">
        <div className="flex items-start justify-between gap-3 p-4">
          <div className="min-w-0">
            <span className="block text-xs uppercase tracking-[0.1em] text-fg-3">
              {getEntityLabel(currentEntity.type)}
            </span>
            <span className="mt-1 line-clamp-2 text-sm font-medium text-fg">
              {currentEntity.title}
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setIsCollapsed(true)}
            aria-label="Collapse admin toolbar"
          >
            <ChevronDown size={16} />
          </Button>
        </div>

        <div className="divide-y divide-line border-t border-line">
          {actions.map((action) => (
            <Button
              key={action.label}
              variant="ghost"
              onClick={action.onClick}
              className="h-10 w-full justify-start rounded-none px-4 text-sm font-normal first:rounded-none last:rounded-b-lg"
            >
              {action.icon}
              <span>{action.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {currentEntity.type === "game" && (
        <>
          <GameEditModal
            gameId={currentEntity.id}
            open={isEditModalOpen}
            onOpenChange={setIsEditModalOpen}
            onSuccess={() => router.refresh()}
            enableMultiPlatformCreation
          />
          <GameCloneModal
            gameFamilyId={currentEntity.gameFamilyId || currentEntity.id}
            gameTitle={currentEntity.title}
            currentPlatformId={currentEntity.platformId}
            open={isCloneModalOpen}
            onOpenChange={setIsCloneModalOpen}
            onSuccess={() => router.refresh()}
          />
          <AdminConfirmDialog
            open={isDeleteConfirmOpen}
            onOpenChange={setIsDeleteConfirmOpen}
            title={`Delete ${currentEntity.title}?`}
            description="This game and all its data will be permanently deleted."
            confirmLabel="Delete Game"
            loading={deleting}
            onConfirm={handleDelete}
          />
        </>
      )}
    </>
  );
}
