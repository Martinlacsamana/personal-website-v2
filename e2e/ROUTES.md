# Route map

| Route | Area | Details |
| --- | --- | --- |
| `/` | Home | [home/map.md](home/map.md) |
| `/background` | About | [about/map.md](about/map.md) |
| `/for-sina` | About (unlinked) | [about/map.md](about/map.md) |
| Any other path (404) | Chrome | [chrome/map.md](chrome/map.md) |
| Shared navbar, links menu, audio player, footer, cursor glow, navigation | Chrome | [chrome/map.md](chrome/map.md) |

All routes are prerendered static pages. There are no API routes, redirects, or middleware.

Every route is captured in both light and dark color schemes. `theme/color-scheme.visual.spec.ts` covers `/background` and `/for-sina`; the home and chrome specs cover the rest.
