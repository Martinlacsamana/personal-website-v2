# martinlacsamana.com

A personal site built with Next.js. Scrolling the home page carries a rocket from a twilight launch into orbit.

## Run it

```bash
npm ci
npm run dev          # http://localhost:3000
npm run build        # production build, needed before the tests
npm run lint
npm run typecheck
npm run test:e2e     # Playwright, desktop and phone
npm run test:perf    # checks the build against the phone and desktop budgets
```

Install the test browser once with `npx playwright install chromium`.

## Edit content

Everything on the site comes from the typed files in `content/`. The build stops with a message if a date is malformed or an id repeats. Sections with no entries are hidden, along with their navigation links.

| File | What it holds |
| --- | --- |
| `content/site.ts` | Name, current role, links, music, tagline |
| `content/experience.ts` | Work history, oldest first |
| `content/projects.ts` | Projects, in display order |
| `content/writing.ts` | Essays and talks, newest first |
| `content/intro.ts` | Opening lines, impact figure, section headings, technologies |
| `content/about.ts` | The About page |
| `content/letter.ts` | The unlisted letter at `/for-sina` |

### Add a role

Append an entry to `content/experience.ts`. Dates are a year (`2027`) or a month (`"2027-03"`). Leave out `end` for a current role, which gets the larger layout. A current role without an `image` opens onto the live flight.

```ts
{
  id: "acme",
  company: "Acme",
  title: "Engineer",
  start: "2027-03",
  summary: ["What you did there."],
  stack: ["TypeScript"],
  href: "https://example.com",
  image: { src: "/images/acme.webp", alt: "The Acme dashboard", width: 1600, height: 1000, kind: "screenshot" },
},
```

To show a promotion, replace `title`, `start`, and `end` with a `roles` list, oldest first. The summary is shared, and each role can carry a `highlight` with optional `stats`, shown as large figures.

```ts
roles: [
  { title: "Engineer", start: "2027-03", end: "2028-01", highlight: { text: "Shipped the new billing system.", stats: [{ value: "2x", label: "faster checkout" }] } },
  { title: "Senior Engineer", start: "2028-01" },
],
```

### Add a project

Add an entry to `content/projects.ts`. Each project opens into a focused view. `image` is the cover in the list, and `gallery` holds the screenshots shown in that view. Without an `image`, a drawn orbit is shown. After ten projects, the rest appear as a compact list without images.

```ts
{
  id: "side-project",
  title: "Side Project",
  description: "One or two sentences.",
  stack: ["Next.js"],
  links: [{ kind: "code", href: "https://github.com/you/repo" }],
  image: { src: "/images/side-cover.webp", alt: "Light rising in steps", width: 1152, height: 864, kind: "artwork" },
  gallery: [{ src: "/images/side.webp", alt: "The home screen", width: 1600, height: 1000, kind: "screenshot" }],
},
```

### Add writing

Add `{ title, date: "2027-03-14", href, kind: "Essay" }` to `content/writing.ts`. The section and its navigation link appear automatically.

### Images

Put files in `public/images/`. Use `kind: "screenshot"` for interface captures, which sit inset on a lit stage, or `kind: "artwork"` for full-bleed pictures. Experience images share the site's tones until hovered. `focus` takes a CSS `object-position` such as `"50% 20%"`.

### Change the current role

Edit `role` in `content/site.ts`. It is kept separate from `content/experience.ts` so the headline can be shorter than the full company name. Then refresh the link preview image:

```bash
npm run build && npm start
npm run capture   # in a second terminal
```

## How the scene works

`components/scene/` holds a small WebGL2 renderer. Earth, sky, and smoke imagery is baked ahead of time into `public/scene/`. Each frame is one backdrop pass, a batch of stars, a few dozen sprites, and the vehicle, a low-poly mesh drawn in real time.

- `phases.ts` names the points in each journey. Sections mark themselves with `beat()`, or `stretch()` for a pinned span, so the scene stays aligned when content grows.
- `engine/flight.ts`, `engine/night.ts`, and `engine/lost.ts` direct the home, About, and 404 scenes.
- `engine/mesh.ts` builds the vehicle that the home and 404 pages share, and `engine/vehicle.ts` draws it.
- `engine/controller.ts` runs the frame loop and smooths scrolling. `engine/assets.ts` loads textures and `engine/quality.ts` adapts resolution to the device. Add `?quality=0` through `?quality=3` to the URL to pin a tier, or `?textures=large` to force the desktop textures.

After replacing a file in `public/scene/`, bump `ASSET_VERSION` in `engine/assets.ts`. The layouts of the smoke and cloud atlases are described in `engine/parts.ts`.

Design tokens live at the top of `app/globals.css`.

## Credits

- Earth imagery: NASA Earth Observatory, [Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble) and [Black Marble](https://earthobservatory.nasa.gov/features/NightLights) (public domain).
- Clouds over Earth: derived from VIIRS imagery. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS). [NASA Worldview](https://worldview.earthdata.nasa.gov/).
- Milky Way: NASA/Goddard Space Flight Center Scientific Visualization Studio, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851). Gaia DR2: ESA/Gaia/DPAC.
- Sky, smoke, clouds, vapor, exhaust trail, tower, and project artwork: original images made for this site.
- Vehicle, exhaust, shoreline, water glints, and posters: rendered by this project's own code.
