# chrome: routes and interactions

The shared site frame rendered by the root layout around every route: navbar, Links menu, audio player, footer, cursor glow, navigation between routes, and the 404 page.

## Routes

| Route | Reached by | Frame |
| --- | --- | --- |
| `/` | Direct URL, navbar home link | Navbar, audio player, footer, cursor glow |
| `/background` | Direct URL, "About Me" nav link | Same |
| `/for-sina` | Direct URL only (unlinked) | Same |
| Any unknown path | Direct URL | Next.js default 404 ("404 / This page could not be found.") inside the same frame, HTTP 404 |

Every route shares the title "Martin Lacsamana \| Software Engineer" and the description "AWS Certified Developer. Expert Google Searcher."

## Navbar

- Landmark: `navigation` named "Main". Sticky at the top of the viewport.
- Home link goes to `/`. It reads "Martin" in the wide bar and shows the "Mar logo" image in the pill bar.
- "About Me" goes to `/background`.
- "Links" opens the Links menu.
- Wide mode (768px and up, near the top): full-width black bar with the inline audio player in the middle.
- Pill mode (always below 768px; otherwise after scrolling): rounded, translucent bar up to 768px wide, logo instead of text, audio player moves to a floating button.
- Scroll hysteresis: wide becomes pill past 40px; pill becomes wide again below 20px. Between 20px and 40px the current mode holds.
- Resizing across 768px switches modes live.
- Hover: home link text brightens (wide) or dims (pill); "About Me" and "Links" get a tinted background.
- Keyboard: Tab moves through home link, audio player, "About Me", and "Links". Enter follows links.

## Links menu

- Opens on hover, on click or tap, and on keyboard focus. Closes when the pointer leaves and focus moves elsewhere.
- Items: LinkedIn and Github (new tab), Gmail (`mailto:`). Each has an icon.
- Styled differently in wide and pill modes. Items highlight on hover; in pill mode also on focus.

## Audio player

- Shows the cover, "Rich Girl", and "Hall & Oates" with a play or pause icon. The whole control toggles playback of `/song.mp3`.
- Inline in the wide bar. Floating at the bottom right in pill mode from 640px up, and bottom center below 640px.
- Pausing keeps the position. The song loops when it ends. Playback continues across client-side navigation and across the switch between inline and floating controls.
- Hover scales the control up slightly; pressing scales it down. Enter and Space toggle it from the keyboard.

## Footer

- "Mar logo", icon links for LinkedIn and GitHub (new tab) and Gmail (`mailto:`).
- Copyright line with the current year and a "Built using NextJS & TypeScript" tagline.
- LinkedIn and Gmail icons brighten on hover.

## Cursor glow

- A soft white glow follows the pointer on devices that support hover. It is absent on touch devices.
- It does not block clicks.

## Navigation between routes

- `/` to `/background` through "About Me", and back through the home link. Both work from the wide and pill bars.
- `/for-sina` and the 404 page lead out through the same two links.
- Browser back and forward move through the history.

## Motion

| What | Kind | Timing |
| --- | --- | --- |
| Navbar wide to pill | CSS transition of width, radius, padding, background, shadow, border | 300ms ease-out; off with `prefers-reduced-motion` |
| Floating player entrance | CSS transition of opacity and transform | 500ms ease-out |
| Links menu open | daisyUI dropdown transition | 200ms |
| Album cover while playing | Infinite rotation | 20s linear |
| Audio player hover and press | Scale | 200ms inline, 500ms floating |
| Footer icon hover | Brightness | 300ms |
| Cursor glow | Spring follow | Framer Motion spring |

## Coverage notes

Most chrome captures use the 404 page as a plain, static backdrop so they stay fast and independent of page content.
