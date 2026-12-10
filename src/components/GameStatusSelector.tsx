"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@apollo/client";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import {
  Bookmark,
  Gamepad2,
  Pause,
  CheckCircle2,
  X,
  Plus,
  ChevronDown,
  Check,
  Trash2,
  Monitor,
} from "lucide-react";
import { SET_GAME_STATUS, CLEAR_GAME_STATUS } from "@/graphql/mutations";
import { GET_GAME_STATUS, GET_MY_GAMES_BY_STATUS } from "@/graphql/queries";
import { GET_PLATFORMS } from "@/graphql/admin_queries";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";

export type GameStatus =
  | "BACKLOG"
  | "PLAYING"
  | "PAUSED"
  | "COMPLETED"
  | "DROPPED";

interface StatusConfig {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const STATUS_CONFIG: Record<GameStatus, StatusConfig> = {
  BACKLOG: { label: "Backlog", icon: Bookmark },
  PLAYING: { label: "Playing", icon: Gamepad2 },
  PAUSED: { label: "Paused", icon: Pause },
  COMPLETED: { label: "Completed", icon: CheckCircle2 },
  DROPPED: { label: "Dropped", icon: X },
};

interface Platform {
  id: string;
  name: string;
  slug: string;
}

interface GameStatusSelectorProps {
  gameId: string;
  variant?: "default" | "compact";
  className?: string;
}

export function GameStatusSelector({
  gameId,
  variant = "default",
  className = "",
}: GameStatusSelectorProps) {
  const { isSignedIn } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<GameStatus | null>(null);
  const [selectedPlatformId, setSelectedPlatformId] = useState<string | null>(
    null
  );

  const { data, loading: queryLoading } = useQuery(GET_GAME_STATUS, {
    variables: { gameId },
    skip: !isSignedIn,
  });

  const { data: platformsData } = useQuery(GET_PLATFORMS, {
    skip: !isSignedIn,
  });

  const platforms: Platform[] = platformsData?.platforms ?? [];

  const [setGameStatus, { loading: settingStatus }] = useMutation(
    SET_GAME_STATUS,
    {
      refetchQueries: [
        { query: GET_GAME_STATUS, variables: { gameId } },
        { query: GET_MY_GAMES_BY_STATUS },
      ],
      onCompleted: (data) => {
        if (data.setGameStatus.success) {
          setCurrentStatus(data.setGameStatus.status);
          setSelectedPlatformId(data.setGameStatus.platformId);
          setIsOpen(false);
          toast.success("Game status updated.");
        } else {
          toast.error(data.setGameStatus.error?.message || "Failed to update status.");
        }
      },
      onError: (error) => toast.error(error.message || "Failed to update status."),
    }
  );

  const [clearGameStatus, { loading: clearingStatus }] = useMutation(
    CLEAR_GAME_STATUS,
    {
      refetchQueries: [
        { query: GET_GAME_STATUS, variables: { gameId } },
        { query: GET_MY_GAMES_BY_STATUS },
      ],
      onCompleted: (data) => {
        if (data.clearGameStatus.success) {
          setCurrentStatus(null);
          setSelectedPlatformId(null);
          setIsOpen(false);
          toast.success("Game removed from library.");
        } else {
          toast.error(data.clearGameStatus.error?.message || "Failed to remove game.");
        }
      },
      onError: (error) => toast.error(error.message || "Failed to remove game."),
    }
  );

  useEffect(() => {
    if (data?.getGameStatus) {
      setCurrentStatus(data.getGameStatus.status);
      setSelectedPlatformId(data.getGameStatus.platformId);
    } else if (data?.getGameStatus === null) {
      setCurrentStatus(null);
      setSelectedPlatformId(null);
    }
  }, [data]);

  const handleStatusSelect = async (status: GameStatus) => {
    if (settingStatus || clearingStatus) return;
    await setGameStatus({
      variables: { gameId, status, platformId: selectedPlatformId },
    });
  };

  const handlePlatformChange = (platformId: string | null) => {
    setSelectedPlatformId(platformId);
  };

  const handleRemove = async () => {
    if (settingStatus || clearingStatus) return;
    await clearGameStatus({ variables: { gameId } });
  };

  if (!isSignedIn) {
    return null;
  }

  const loading = queryLoading || settingStatus || clearingStatus;
  const statusConfig = currentStatus ? STATUS_CONFIG[currentStatus] : null;
  const selectedPlatform = platforms.find((p) => p.id === selectedPlatformId);
  const TriggerIcon = statusConfig ? statusConfig.icon : Plus;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger
        disabled={loading}
        render={
          <Button
            variant="secondary"
            size={variant === "compact" ? "sm" : "md"}
            className={className}
          />
        }
      >
        <TriggerIcon size={16} />
        <span>{statusConfig ? statusConfig.label : "Add to Library"}</span>
        <ChevronDown size={14} className="text-fg-3" />
      </DropdownMenuTrigger>

      <DropdownMenuContent className="min-w-56">
        <DropdownMenuSub>
          <DropdownMenuSubTrigger disabled={loading}>
            <Monitor />
            <span>Platform</span>
            <span className="ml-auto mr-1 text-fg-3">
              {selectedPlatform ? selectedPlatform.name : "None"}
            </span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
            <DropdownMenuRadioGroup
              value={selectedPlatformId ?? ""}
              onValueChange={(value) =>
                handlePlatformChange((value as string) || null)
              }
            >
              <DropdownMenuRadioItem value="" closeOnClick={false}>
                No platform
              </DropdownMenuRadioItem>
              {platforms.map((platform) => (
                <DropdownMenuRadioItem
                  key={platform.id}
                  value={platform.id}
                  closeOnClick={false}
                >
                  {platform.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        <DropdownMenuSeparator />

        {(Object.keys(STATUS_CONFIG) as GameStatus[]).map((status) => {
          const config = STATUS_CONFIG[status];
          const IconComponent = config.icon;
          return (
            <DropdownMenuItem
              key={status}
              disabled={loading}
              onClick={() => handleStatusSelect(status)}
            >
              <IconComponent />
              <span>{config.label}</span>
              {currentStatus === status && <Check className="ml-auto" />}
            </DropdownMenuItem>
          );
        })}

        {currentStatus && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={loading}
              onClick={handleRemove}
            >
              <Trash2 />
              <span>Remove from Library</span>
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
