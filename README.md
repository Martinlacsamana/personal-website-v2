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
| `content/accomplishments.ts` | "A look into my life", in display order |
| `content/writing.ts` | Essays and talks, newest first |
| `content/intro.ts` | Opening lines, impact figure, section headings, technologies |
| `content/about.ts` | The About page |

### Add a role

Append an entry to `content/experience.ts`. Dates are a year (`2027`) or a month (`"2027-03"`). Each entry becomes a stop on the flight path, and the newest is open first. Leave out `end` for a current role. A current role without an `image` opens onto the live flight on wide screens and uses the full width elsewhere.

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

To show a promotion, replace `title`, `start`, and `end` with a `roles` list, oldest first. The newest title is shown on top. The summary is shared, and each role can carry a `highlight` with optional `stats`, shown as large figures. When those figures already appear in "A look into my life", leave them out and set `card` to that card's `id` to link to it.

```ts
roles: [
  { title: "Engineer", start: "2027-03", end: "2028-01", highlight: { text: "Shipped the new billing system.", stats: [{ value: "2x", label: "faster checkout" }] } },
  { title: "Senior Engineer", start: "2028-01" },
],
```

### Add a story to "A look into my life"

`content/accomplishments.ts` holds one object per themed card. Each card has a `size` and a list of stories under `highlights`. The first story leads the card. Each of the rest shows beneath it as a short line with its title and optional `teaser`, and everything else about it opens in the viewer. The section's heading, intro, and navigation label are in `content/intro.ts`.

```ts
{
  id: "music",
  theme: "Music",
  size: "medium", // "large", "medium", or "small"
  moreLabel: "See the program", // optional
  highlights: [
    {
      title: "My first recital",
      text: "I played **12** pieces that evening.",
      image: { src: "/images/highlights/recital.webp", alt: "At the piano", width: 1200, height: 800, kind: "photo", focus: "50% 30%", credit: "Photographer" },
      video: { url: "https://www.youtube.com/watch?v=VIDEO_ID_11", title: "Spring recital" },
      link: { label: "Read the article", href: "https://example.com" },
      more: { points: ["An extra fact"], chart: { title: "Recitals per year", bars: [["2026", 2], ["2027", 5]] } },
    },
    { title: "The spring showcase", teaser: "Our trio came **1st**", text: "The longer version, told in the viewer." },
  ],
},
```

- Cards appear in the order you list them, on every screen. Change `size` to give a card more or less room. Wherever cards sit side by side, every `large` card stays clearly bigger than the others. On phones, order and type size carry that weight. In a `large` card the other stories get more weight and also show their first point.
- `desktopLayout` at the end of the file sketches the desktop arrangement. Its `key` gives each card's `id` a short mark. Repeat a mark across or down to stretch that card, and keep the cards in reading order. When you add, remove, or reorder cards, update the sketch or leave it: if it no longer fits, the cards flow in rows by themselves. On tablets, `large` cards take a full row and the others pair up in order.
- Move a story from one card's list to another's to regroup, or start a new card with it.
- Keep figures inside the story. Wrap one in double asterisks, as in `"**12** pieces"`, to set it a little brighter.
- `stage: true` shows a card with a single video story as an open stage. `inset` adds a second, smaller picture beside the main one there.
- Pictures fill their frame, and `"screenshot"` is dimmed to suit the night sky. `focus` keeps the subject in frame, `keep: [left, top, right, bottom]` (in percent) holds that part of a large card's photo wholly in frame above the title, `credit` is listed under "Image credits", and `cutout` marks a cut-out image on a stage. For a publication, `paper: { journal, title, authors }` sets its heading in live type in place of the first story's picture.
- `video` takes a YouTube link and plays in a shared viewer, pausing the site's music. Nothing loads from YouTube until the visitor presses play. Use `link` for videos on other sites.
- `more` holds extra text, points, a chart, or images behind the card's button. Clicking a secondary story opens the viewer at that story.
- Give a story an `id` to link straight to it. `quote` opens the card's viewer in the serif, and `serif` sets the card's title in it.
- On phones the first three cards show and a button reveals the rest.

### Add writing

Add `{ title, date: "2027-03-14", href, kind: "Essay" }` to `content/writing.ts`. The section and its navigation link appear automatically.

### Images

Put files in `public/images/`. Use `kind: "screenshot"` for interface captures, which sit inset on a lit stage, or `kind: "artwork"` for full-bleed pictures. Experience images share the stories' muted grade and brighten on hover. There, square and tall pictures also sit whole on the stage. `focus` takes a CSS `object-position` such as `"50% 20%"`.

### Change the current role

Edit `role` in `content/site.ts`. It is kept separate from `content/experience.ts` so the headline can be shorter than the full company name. Then refresh the link preview image:

```bash
npm run build && npm start
npm run capture   # in a second terminal
```

## How the scene works

`components/scene/` holds a small WebGL2 renderer. Earth, sky, and smoke imagery is baked ahead of time into `public/scene/`. Each frame is one backdrop pass, a batch of stars, a few dozen sprites, and the vehicle, a 3D model drawn in real time.

- `phases.ts` names the points in each journey. Sections mark themselves with `beat()`, or `stretch()` for a pinned span, so the scene stays aligned when content grows.
- `engine/flight.ts`, `engine/night.ts`, and `engine/lost.ts` direct the home, About, and 404 scenes.
- `engine/vehicle.ts` draws the vehicle that the home and 404 pages share. `engine/model.ts` loads `vehicle.glb` (or `vehicle-light.glb` on phones) once the scene is up, and the mesh in `engine/mesh.ts` stands in until then. `python3 scripts/vehicle/build.py public/scene` rebuilds both models.
- `engine/controller.ts` runs the frame loop and smooths scrolling. `engine/assets.ts` loads textures and `engine/quality.ts` adapts resolution to the device. Add `?quality=0` through `?quality=3` to the URL to pin a tier, or `?textures=large` to force the desktop textures.

After replacing a file in `public/scene/`, bump `ASSET_VERSION` in `engine/assets.ts`. The layouts of the smoke and cloud atlases are described in `engine/parts.ts`. Posters carry their own `?v=` in `app/globals.css`.

Design tokens live at the top of `app/globals.css`.

## Credits

- Earth imagery: NASA Earth Observatory, [Blue Marble Next Generation](https://visibleearth.nasa.gov/collection/1484/blue-marble) and [Black Marble](https://earthobservatory.nasa.gov/features/NightLights) (public domain).
- Clouds over Earth: derived from VIIRS imagery. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS). [NASA Worldview](https://worldview.earthdata.nasa.gov/).
- Milky Way: NASA/Goddard Space Flight Center Scientific Visualization Studio, [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851). Gaia DR2: ESA/Gaia/DPAC.
- Sky, smoke, clouds, vapor, exhaust trail, tower, and cover artwork: original images made for this site.
- Vehicle, exhaust, shoreline, water glints, and posters: rendered by this project's own code.
