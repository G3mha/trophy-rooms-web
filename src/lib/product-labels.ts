import { CardSim, Disc, Ticket, type LucideIcon } from "lucide-react";

// How a product's and a copy's catalog values read on screen, in the order pickers list them
export const FORMATS: Record<string, string> = {
  CARTRIDGE: "Cartridge",
  CARD: "Game card",
  DISC: "Disc",
  DOWNLOAD_CODE: "Download code",
  DIGITAL: "Digital",
};

export const REGIONS: Record<string, string> = {
  NORTH_AMERICA: "North America",
  EUROPE: "Europe",
  JAPAN: "Japan",
  ASIA: "Asia",
  KOREA: "Korea",
  AUSTRALIA: "Australia",
  BRAZIL: "Brazil",
  WORLDWIDE: "Worldwide",
  OTHER: "Other region",
};

/** A region as collectors write it, for cards and rows */
export const REGION_CODES: Record<string, string> = {
  NORTH_AMERICA: "NTSC-U",
  EUROPE: "PAL",
  JAPAN: "NTSC-J",
  ASIA: "NTSC-C",
  KOREA: "NTSC-K",
  AUSTRALIA: "PAL-AU",
  BRAZIL: "BR",
  WORLDWIDE: "Region free",
  OTHER: "Other region",
};

/** Pickers and details name the region and teach its code */
export const REGION_OPTIONS: Record<string, string> = {
  NORTH_AMERICA: "North America (NTSC-U)",
  EUROPE: "Europe (PAL)",
  JAPAN: "Japan (NTSC-J)",
  ASIA: "Asia (NTSC-C)",
  KOREA: "Korea (NTSC-K)",
  AUSTRALIA: "Australia (PAL-AU)",
  BRAZIL: "Brazil (BR)",
  WORLDWIDE: "Worldwide (region free)",
  OTHER: "Other region",
};

export const CONDITIONS: Record<string, string> = {
  MINT: "Mint",
  NEAR_MINT: "Near mint",
  VERY_GOOD: "Very good",
  GOOD: "Good",
  FAIR: "Fair",
  POOR: "Poor",
};

/** "PAL · Nintendo Selects". The medium shows as its icon on a loose copy, so it isn't spelled out. */
export const productLine = (product: { region?: string | null; variant?: string | null }) =>
  [product.region && REGION_CODES[product.region], product.variant].filter(Boolean).join(" · ");

/** The icon for what holds the game, shown alone for a loose copy */
export const MEDIUM_ICONS: Record<string, LucideIcon> = { CARTRIDGE: CardSim, CARD: CardSim, DOWNLOAD_CODE: Ticket };
export const mediumIcon = (format?: string | null) => MEDIUM_ICONS[format ?? ""] ?? Disc;

interface CopyContents {
  hasDisc?: boolean | null;
  hasBox?: boolean | null;
  hasManual?: boolean | null;
  hasExtras?: boolean | null;
  isSealed?: boolean | null;
}

/**
 * How complete a copy is, as collectors say it: "Sealed", "CIB", "Boxed", "Box only" and so on, with
 * "+ extras" after. A game with no box is loose, which shows as its medium's icon (`loose`), so its
 * text is only what came with it, like "+ manual". `spoken` says it all for VoiceOver and screen readers.
 */
export function completeness(copy: CopyContents, format?: string | null) {
  if (format === "DIGITAL") return { loose: false, text: "Digital", spoken: "Digital" };
  if (copy.isSealed) return { loose: false, text: "Sealed", spoken: "Sealed" };
  const { hasDisc: game, hasBox: box, hasManual: manual, hasExtras: extras } = copy;
  const loose = Boolean(game && !box);
  const base = loose
    ? manual ? "+ manual" : ""
    : game ? (manual ? "CIB" : "Boxed")
    : box ? (manual ? "Box and manual" : "Box only")
    : manual ? "Manual only" : "";
  const text = extras ? (base ? `${base} + extras` : "+ extras") : base;
  const spoken = loose ? [`Loose ${mediumLabel(format).toLowerCase()}`, text].filter(Boolean).join(" ") : text;
  return { loose, text, spoken };
}

/** What a copy's hasDisc stands for: the disc, cartridge, card or code that holds the game */
const MEDIUMS: Record<string, string> = { CARTRIDGE: "Cartridge", CARD: "Game card", DOWNLOAD_CODE: "Code" };
export const mediumLabel = (format?: string | null) => MEDIUMS[format ?? ""] ?? "Disc";
