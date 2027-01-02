import type { ShotName } from "@/components/scene/phases";

const SHOTS: Record<string, ShotName> = { "/": "flight", "/background": "night" };

/** The scene behind a route. Unknown routes get the lost-in-space shot. */
export const shotFor = (path: string): ShotName => SHOTS[path] ?? "lost";
