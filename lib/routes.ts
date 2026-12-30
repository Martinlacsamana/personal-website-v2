import type { ShotName } from "@/components/scene/phases";

/** Routes shown without the scene, navigation, or music. */
const QUIET_ROUTES = new Set(["/for-sina"]);
const SHOTS: Record<string, ShotName> = { "/": "flight", "/background": "night" };

/** The scene behind a route. Unknown routes get the lost-in-space shot. */
export const shotFor = (path: string): ShotName | null => (QUIET_ROUTES.has(path) ? null : (SHOTS[path] ?? "lost"));
export const isQuietRoute = (path: string) => QUIET_ROUTES.has(path);
