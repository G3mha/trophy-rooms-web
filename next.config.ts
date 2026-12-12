import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable React strict mode for better development experience
  reactStrictMode: true,
  // Old URLs, kept so bookmarks still land (query strings carry over)
  async redirects() {
    return [
      { source: "/admin/achievement-sets", destination: "/admin/trophy-lists", permanent: true },
      { source: "/admin/achievements", destination: "/admin/trophies", permanent: true },
      // Bundles became products, and game versions became editions on the game.
      // Exact paths only, so /bundles/<id> stays not-found
      { source: "/bundles", destination: "/products", permanent: true },
      { source: "/admin/bundles", destination: "/admin/products", permanent: true },
      { source: "/admin/game-versions", destination: "/admin/games", permanent: true },
      // Steam sync moved into the Sync section
      { source: "/library/steam", destination: "/sync/steam", permanent: true },
    ];
  },
};

export default nextConfig;
