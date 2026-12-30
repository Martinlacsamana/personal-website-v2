# Area `about`

Covers `/background` and `/for-sina`. The navbar, links menu, audio player, footer, cursor glow, and navigation between routes belong to `chrome`.

## Routes

| Route | Reached by | Content |
| --- | --- | --- |
| `/background` | "About Me" in the navbar, or direct URL | Lamp hero, personality intro, "I lead with love", "It stems from my roots...", closing photo and quote |
| `/for-sina` | Direct URL only (nothing on the site links to it) | Static letter: greeting, seven paragraphs, right-aligned signature |

Both routes inherit the site-wide title and metadata.

## `/background` sections, in reading order

1. **Hero.** Full-viewport lamp with the heading "Behind the Computer / who am I?" and a bouncing down arrow near the bottom.
2. **Intro.** One heading: "I am authentically myself - overtly ambitious, partly sarcastic, and perpetually caffeinated. Most importantly..."
3. **I lead with love.** Three cards with an emoji each, then a "My why" callout with two paragraphs. Cards stack below 768px and sit in three columns from 768px up.
4. **Roots.** Heading, two paragraphs, and the square "Family journey" photo. Stacked below 768px, side by side from 768px up.
5. **Closing.** The 16:9 "Watching my brothers" photo, a centered quote, and a thin decorative divider.

## Interactions

| Element | Action | Result |
| --- | --- | --- |
| Hero down arrow | Click | Smooth scroll to the intro section, which stops 128px below the top of the viewport |
| Hero down arrow | Hover | Arrow and its ring turn cyan instantly |
| Each "love" card | Hover | Card lifts 6px, gains a colored shadow, and fades in a tinted gradient |
| "Family journey" photo | Hover | Glow behind the photo brightens (opacity 0.6 to 0.8) |
| "Watching my brothers" photo | Hover | Glow behind the photo brightens (opacity 0.5 to 0.75) |
| Hero | Scroll away and back | The lamp and heading reset and play their entrance again |

Neither route has links, form fields, menus, or keyboard-focusable controls in its own content. Tabbing goes from the navbar to the audio player and footer, so there are no focus states to capture. `/for-sina` has no interactions or motion.

The down arrow has no role or accessible name, so `scrollArrow` in `helpers.ts` finds the clickable control between the hero heading and the intro. On phones the floating audio player overlaps it, so tests scroll down 150px first.

## Motion

Nothing on these routes responds to `prefers-reduced-motion`. "Inset" is how far inside the viewport an element must be before it reveals.

| Element | From | Delay | Duration | Easing | Trigger |
| --- | --- | --- | --- | --- | --- |
| Lamp cones | 15rem wide, opacity 0.5 (to 30rem) | 300ms | 800ms | easeInOut | In view, replays |
| Lamp glow and line | 8rem and 15rem wide (to 16rem and 30rem) | 300ms | 800ms | easeInOut | In view, replays |
| Hero heading | y +100px, opacity 0.5 | 300ms | 800ms | easeInOut | In view, replays |
| Hero arrow | Opacity 0.5 (the y +100px slide is overridden by the bounce) | 300ms | 800ms | easeInOut | In view, replays |
| Hero arrow bounce | Tailwind `animate-bounce` | none | 1000ms loop | Tailwind default | Always |
| Intro | y +30px, opacity 0 | none | 800ms | easeOut | Once, 80px inset |
| "I lead with love." | y +30px, opacity 0 | none | 700ms | easeOut | Once, 80px inset |
| Cards | y +40px, opacity 0 | 0, 150, 300ms | 600ms | easeOut | Once, 60px inset |
| "My why" | y +30px, opacity 0 | 100ms | 700ms | easeOut | Once, 60px inset |
| Roots text | x -30px, opacity 0 | none | 700ms | easeOut | Once, 80px inset |
| Roots photo | scale 0.95, opacity 0 | 150ms | 800ms | easeOut | Once, 80px inset |
| Closing photo | scale 0.96, opacity 0 | none | 800ms | easeOut | Once, 80px inset |
| Quote | y +20px, opacity 0 | 150ms | 700ms | easeOut | Once, 40px inset |
| Divider | scaleX 0, opacity 0 | 300ms | 800ms | easeOut | Once, no inset |
| Card hover lift and shadow | Rest position | 0, 150, 300ms | 600ms | easeOut | Pointer enter and leave |
| Hover gradients and glows | Opacity | none | 500ms | CSS ease | Pointer enter and leave |

## Coverage

- `background.e2e.spec.ts`, `for-sina.e2e.spec.ts`: content, order, reveals, layout, arrow scroll, card hover.
- `about.visual.spec.ts`: full pages, every hover state, and the view after clicking the arrow. Interactive states capture the whole viewport.
- Color schemes: daisyUI follows the OS scheme. Captures use the dark scheme, and each full page is also captured in the light scheme on desktop. Today only the `<html>` background behind the page differs.
- `background.motion.spec.ts`: key frames on desktop and mobile. Tablet is skipped because timing doesn't vary by width. `steadyFrames` and `frames` in `helpers.ts` work around timing and repaint jitter in the shared harness.
