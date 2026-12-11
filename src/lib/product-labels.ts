// How a product's catalog values read on screen, in the order pickers list them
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

/** "Cartridge · Europe · Nintendo Selects" */
export const productLine = (product: { format?: string | null; region?: string | null; variant?: string | null }) =>
  [product.format && FORMATS[product.format], product.region && REGIONS[product.region], product.variant]
    .filter(Boolean)
    .join(" · ");

