// How the catalog's enum values read in admin, in the order pickers list them

export const GAME_TYPES: Record<string, string> = {
  BASE_GAME: "Base game",
  FANGAME: "Fangame",
  MOD: "Mod",
  ROM_HACK: "ROM hack",
};

export const DLC_TYPES: Record<string, string> = {
  DLC: "DLC",
  EXPANSION: "Expansion",
  FREE_UPDATE: "Free update",
};

export const LIST_TYPES: Record<string, string> = {
  OFFICIAL: "Official",
  COMPLETIONIST: "Completionist",
  CUSTOM: "Custom",
};

export const TIERS: Record<string, string> = {
  BRONZE: "Bronze",
  SILVER: "Silver",
  GOLD: "Gold",
  PLATINUM: "Platinum",
};

export const PLATFORM_KINDS: Record<string, string> = {
  CONSOLE: "Console",
  HANDHELD: "Handheld",
  HYBRID: "Hybrid",
  PC: "PC",
  MOBILE: "Mobile",
  OTHER: "Other",
};

// A platform's launch regions are their own short codes, not the Region enum
export const LAUNCH_REGIONS: Record<string, string> = {
  NA: "North America",
  EU: "Europe",
  JP: "Japan",
  AU: "Australia",
  WW: "Worldwide",
  OTHER: "Other region",
};

// As they read after "This game is"
export const RELATION_KINDS: Record<string, string> = {
  REMAKE_OF: "a remake of",
  BASED_ON: "based on",
};

// Catalog dates are UTC midnight, so a date input reads and writes the UTC day
export const toDateInput = (iso?: string | null) => iso?.slice(0, 10) ?? "";
export const fromDateInput = (value: string) => (value ? `${value}T00:00:00.000Z` : null);
