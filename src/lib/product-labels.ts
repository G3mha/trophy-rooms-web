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

export const CONDITIONS: Record<string, string> = {
  MINT: "Mint",
  NEAR_MINT: "Near mint",
  VERY_GOOD: "Very good",
  GOOD: "Good",
  FAIR: "Fair",
  POOR: "Poor",
};

/** "Cartridge · Europe · Nintendo Selects" */
export const productLine = (product: { format?: string | null; region?: string | null; variant?: string | null }) =>
  [product.format && FORMATS[product.format], product.region && REGIONS[product.region], product.variant]
    .filter(Boolean)
    .join(" · ");

/** What a copy's hasDisc stands for: the disc, cartridge, card or code that holds the game */
const MEDIUMS: Record<string, string> = { CARTRIDGE: "Cartridge", CARD: "Game card", DOWNLOAD_CODE: "Code" };
export const mediumLabel = (format?: string | null) => MEDIUMS[format ?? ""] ?? "Disc";
