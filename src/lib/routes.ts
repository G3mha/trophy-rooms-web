// Every page must match exactly one list (scripts/check-routes.mjs checks this).
// Paths in neither list don't exist, so signed-out visitors get the 404 page.

export const PUBLIC_ROUTES: RegExp[] = [
  /^\/$/,
  /^\/games(\/.*)?$/,
  /^\/bundles(\/.*)?$/,
  /^\/products(\/.*)?$/,
  /^\/dlcs(\/.*)?$/,
  /^\/leaderboards$/,
  /^\/activity$/,
  /^\/sign-in(\/.*)?$/,
  /^\/sign-up(\/.*)?$/,
  /^\/sso-callback(\/.*)?$/,
  /^\/terms$/,
  /^\/privacy$/,
  /^\/age-rating$/,
  /^\/accessibility$/,
  /^\/help(\/.*)?$/,
  // Shared profile links (e.g. /users/<id>/buylist) must work signed-out
  /^\/users(\/.*)?$/,
];

// Signed-out visitors to these are sent to /sign-in.
export const PRIVATE_ROUTES: RegExp[] = [
  /^\/account$/,
  /^\/admin(\/.*)?$/,
  /^\/buylist$/,
  /^\/collection$/,
  /^\/dashboard$/,
  /^\/journal$/,
  /^\/library$/,
  /^\/profile$/,
  /^\/sync(\/(steam|xbox|playstation|retroachievements))?$/,
  /^\/trophy-room$/,
];

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTES.some((route) => route.test(pathname));
}
