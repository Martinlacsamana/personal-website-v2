# chrome: routes and interactions

The shared site frame that the root layout renders around every route: navbar, Links menu, audio player, footer, cursor glow, navigation between routes, and the 404 page.

## Routes

| Route | Reached by | Frame |
| --- | --- | --- |
| `/` | Direct URL, navbar home link | Navbar, audio player, footer, cursor glow |
| `/background` | Direct URL, "About Me" nav link | Same |
| `/for-sina` | Direct URL only (unlinked) | Same |
| Any unknown path | Direct URL | Next.js default 404 ("404", "This page could not be found.") inside the same frame, HTTP 404 |

The three real routes share the title "Martin Lacsamana \| Software Engineer" and the description "AWS Certified Developer. Expert Google Searcher." in their page and Open Graph metadata. A trailing slash redirects to the path without it.

## Navbar

- Landmark: `navigation` named "Main", pinned to the top of the viewport.
- The home link goes to `/`. It reads "Martin" in the wide bar and shows the "Mar logo" image in the pill bar.
- "About Me" goes to `/background`, and "Links" opens the Links menu.
- Wide mode (768px and up, near the top of the page): full-width translucent black bar with the audio player in the middle.
- Pill mode (always below 768px, otherwise after scrolling): rounded translucent bar up to 768px wide, with the logo in place of the text. The audio player moves to a floating button.
- Scroll hysteresis: wide becomes pill past 40px, and pill becomes wide again below 20px. In between, the current mode holds.
- Resizing the window across 768px switches modes live. Reloading while scrolled restores the pill.
- Hover: the home link gets a tinted background in wide mode and dims in pill mode. "About Me" and "Links" get a tinted background.
- Focus: the home link and audio player show an outline. "About Me" gets a tinted background.
- Keyboard: Tab moves through the home link, audio player, "About Me", and "Links". Enter follows a link.

## Links menu

- Opens on hover, on click or tap, and on keyboard focus. Closes when the pointer leaves and focus moves elsewhere.
- Items, each with an icon: LinkedIn and Github (open in a new tab) and Gmail (`mailto:`).
- Styled differently in wide and pill modes. Items highlight on hover and on focus.

## Audio player

- Shows the cover, "Rich Girl", "Hall & Oates", and a play or pause icon. The whole control toggles playback of `/song.mp3`.
- Inline in the wide bar. In pill mode it floats at the bottom right from 640px up and at the bottom center below 640px.
- Pausing keeps the position, and the song loops when it ends. Playback continues across client-side navigation and across the switch between the inline and floating controls.
- The album cover stays still while playing.
- Hover scales the control up slightly and pressing scales it down. Enter and Space toggle it from the keyboard.

## Footer

- "Mar logo" and icon links for LinkedIn and GitHub (new tab) and Gmail (`mailto:`).
- A copyright line with the year and the "Built using NextJS & TypeScript" tagline.
- The LinkedIn and Gmail icons brighten on hover.

## Cursor glow

- A soft white glow follows the pointer on devices that support hover and is absent on touch devices. It never blocks clicks.

## Navigation between routes

- `/` to `/background` through "About Me", and back through the home link, from either navbar mode. The new page opens at the top.
- `/for-sina` and the 404 page lead out through the same two links.
- Browser back and forward move through the history.

## Color scheme and 404

- The daisyUI styles behind the navbar and menu follow the OS color scheme. In dark mode, hover and focus tints are light gray and focused menu text is light. In light mode, those tints and focused menu text are dark.
- The 404 page follows the same setting: black in dark mode, white in light mode.

## Motion

| What | Kind | Timing |
| --- | --- | --- |
| Navbar between wide and pill | CSS transition of width, radius, padding, background, shadow, border | 300ms ease-out, off with `prefers-reduced-motion` |
| Floating player entrance and exit | CSS transition of opacity and transform | 500ms ease-out |
| Links menu opening and closing | Opacity and scale transition | 200ms |
| Audio player hover and press | Scale and background | 200ms inline, 500ms floating |
| Footer icon hover | Brightness | 300ms |
| Cursor glow | Spring follow | Quick, lightly damped spring |

## Coverage

- `navigation`, `navbar`, `audio`, and `footer` `.e2e.spec.ts` cover behavior.
- `chrome.visual.spec.ts` covers resting, scrolled, playing, hover, pressed, focus, and menu states in the dark color scheme, plus the scheme-dependent states in the light one.
- `chrome.motion.spec.ts` covers key frames of the CSS transitions above. The cursor glow is captured at rest only, because its position mid-flight varies between runs.
- Most captures use the 404 page as a plain backdrop so they stay fast and independent of page content. One capture shows the pill navbar over the home page, and the light-scheme navbar and menu use `/for-sina`.
