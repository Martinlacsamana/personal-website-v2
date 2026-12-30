/** Routes shown without the scene, navigation, or music. */
const QUIET_ROUTES = new Set(["/for-sina"]);
export const isQuietRoute = (path: string) => QUIET_ROUTES.has(path);
