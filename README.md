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
npm run test:perf    # checks the build against the performance budget
```

Install the test browser once with `npx playwright install chromium`.

## Edit content

Everything on the site comes from the typed files in `content/`. Sections with no entries are hidden, along with their navigation links.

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

Append an entry to `content/experience.ts`. Dates are a year (`2027`) or a month (`"2027-03"`). Leave out `end` for a current role, which gets the larger layout.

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

To show a promotion, replace `title`, `start`, and `end` with a `roles` list, oldest first. The summary is shared, and each role can carry a `highlight`.

```ts
roles: [
  { title: "Engineer", start: "2027-03", end: "2028-01", highlight: "Shipped the new billing system." },
  { title: "Senior Engineer", start: "2028-01" },
],
```

### Add a project

Add an entry to `content/projects.ts`. The first link is the primary one. `featured: true` gives it a full row. Without an `image`, a drawn orbit is shown. After eight projects, the rest appear as a compact list.

```ts
{
  id: "side-project",
  title: "Side Project",
  description: "One or two sentences.",
  stack: ["Next.js"],
  links: [{ kind: "code", href: "https://github.com/you/repo" }],
},
```

### Add writing

Add `{ title, date: "2027-03-14", href, kind: "Essay" }` to `content/writing.ts`. The section and its navigation link appear automatically.

### Images

Put files in `public/images/`. Use `kind: "screenshot"` for interface captures, which sit inset on a mat, or `kind: "artwork"` for full-bleed pictures. `focus` takes a CSS `object-position` such as `"50% 20%"`.

### Change the current role

Edit `role` in `content/site.ts`, then refresh the link preview image:

```bash
npm run build && npm start
npm run capture   # in a second terminal
```

## How the scene works

`components/scene/` holds a small WebGL2 compositor. The expensive imagery (smoke, Earth, vehicle) is baked ahead of time into `public/scene/`, so each frame is one backdrop pass, a batch of stars, and a few dozen sprites.

- `phases.ts` names the points in the flight. Sections mark themselves with `beat()`, so the flight stays aligned when content grows.
- `engine/director.ts` turns scroll progress and page layout into a frame.
- `engine/controller.ts` loads assets, smooths scrolling, and adapts resolution to the device. Add `?quality=0` through `?quality=3` to the URL to pin a tier.

Design tokens live at the top of `app/globals.css`.

## Credits

- Earth imagery: NASA Earth Observatory, Blue Marble Next Generation and Black Marble (public domain).
- Clouds: derived from NASA Worldview / GIBS VIIRS imagery (public domain).
