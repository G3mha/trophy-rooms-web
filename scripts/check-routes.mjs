// Fails if a page in src/app isn't in exactly one of the middleware's route lists.
// An unlisted private page would render for signed-out visitors instead of sending them to sign-in.
// Runs with `npm run lint` (Node 23.6+ imports the .ts file directly).
import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { PUBLIC_ROUTES, PRIVATE_ROUTES } from "../src/lib/routes.ts";

const APP = "src/app";

function pages(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return pages(path);
    return /^(page\.tsx?|route\.ts)$/.test(entry.name) ? [path] : [];
  });
}

// src/app/users/[id]/buylist/page.tsx -> /users/x/buylist
function samplePath(file) {
  const segments = relative(APP, file).split(sep).slice(0, -1);
  const kept = segments
    .filter((s) => !/^\(.*\)$/.test(s) && !/^\[\[\.\.\..*\]\]$/.test(s))
    .map((s) => (s.startsWith("[") ? "x" : s));
  return "/" + kept.join("/");
}

const matches = (list, path) => list.some((route) => route.test(path));
const failures = [];

for (const file of pages(APP)) {
  const path = samplePath(file);
  const isPublic = matches(PUBLIC_ROUTES, path);
  const isPrivate = matches(PRIVATE_ROUTES, path);
  if (isPublic === isPrivate) {
    failures.push(`${file} (${path}) is in ${isPublic ? "both lists" : "neither list"}`);
  }
}

for (const path of ["/no-such-page", "/library/no-such-page"]) {
  if (matches(PUBLIC_ROUTES, path) || matches(PRIVATE_ROUTES, path)) {
    failures.push(`${path} should match neither list so it shows the 404`);
  }
}

if (failures.length) {
  console.error("src/lib/routes.ts needs updating:\n  " + failures.join("\n  "));
  process.exit(1);
}
console.log("Routes OK: every page is public or private.");
