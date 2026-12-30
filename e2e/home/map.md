# Home area map

Route: `/`. The navbar, links menu, audio player, footer, cursor glow, and navigation between routes belong to the `chrome` area.

Breakpoints that matter here: 640px (experience order flips) and 768px (experience layout switches, section heading appears).

## Sections, top to bottom

| Section | Content | Interactions | Motion |
| --- | --- | --- | --- |
| Hero | "Introducing", name heading, role line, headshot with "(AI-generated)" caption | None | Role line types out from load at 60ms per character (about 1.4s) |
| Terminal | Six lines of code-style family advice | None | Lines type in sequence from 2.0s to about 11.2s at 40ms per character. The first line's cursor lingers 1.2s. The last line pauses 0.8s after "...". The cursor blinks every 0.75s |
| Tech carousel | 13 technology logos | Hover dims the logos and shows "Technologies Used" | Endless leftward loop, 80s per cycle. Hover fade 300ms |
| Meals callout | "Leveraged technology to raise 84,000 meals for children in need." over a large "84K" | Hover shows a "Click to learn how" tooltip and lifts the text. Click smooth-scrolls to the Superlative Secret Society role | Hover transition 300ms. Smooth scroll |
| Work experience | Five roles, each with title, company, years, description, and image | Hovering an image zooms and blurs it and shows "Visit Website" (or "Under Construction" for Elavize). Clicking a linked image opens the company site in a new tab. Links are keyboard focusable | Cards fade and slide up 50px on first scroll into view over 600ms (300ms delay, 200ms stagger in source order). Hover transition 300ms |
| Projects | Heading and five cards with image, title, tech badges, description, and links | Hovering a card turns its border yellow and zooms the image. Hovering a badge lightens it. Hovering a link turns it yellow. Links open in a new tab and are keyboard focusable | Same scroll reveal as experience. Border 300ms, image zoom 500ms, badge and link color 150ms |

## Responsive behavior

| Width | Experience heading | Experience order | Experience layout | Project columns |
| --- | --- | --- | --- | --- |
| Below 640px | Hidden | Oldest first | Stacked, centered | 1 |
| 640px to 767px | Hidden | Newest first | Stacked, centered | 1 |
| 768px to 1023px | Shown | Newest first | Side by side, alternating | 2 |
| 1024px and up | Shown | Newest first | Side by side, alternating | 3 |

Keyboard tab order follows source order on every width: the four linked roles oldest first, then the seven project links. The meals callout, the carousel, and the project badges have no keyboard interaction.

The hero heading is 36px below 640px and 48px from there up.

The theme follows the OS color scheme. Between light and dark, the terminal's background and first line shift slightly, and the canvas behind the page (visible on overscroll) switches between white and dark gray.

## Coverage

- `home.e2e.spec.ts`: content, ordering, layout columns, hover labels, the callout scroll, and outbound links by mouse and keyboard.
- `home.visual.spec.ts`: the full page in dark and light color schemes, plus hover and keyboard focus states.
- `home.motion.spec.ts`: typewriter, carousel drift and hover, scroll reveal, and hover transitions (desktop only, since timing does not vary by width). Carousel captures use the whole viewport because the logos overflow their container.

## Outbound links

| Where | Label | Destination |
| --- | --- | --- |
| Cursor | Visit Website | https://cursor.com |
| Ataraxis AI | Visit Website | https://www.ataraxis.ai/ |
| Metaverse HQ | Visit Website | https://app.mvhq.io/ |
| Superlative Secret Society | Visit Website | https://opensea.io/collection/superlativesecretsociety |
| Personal AI Assistant 'Jarvis' | Github | https://github.com/Martinlacsamana/my-assistant |
| Interview Prep AI-Agent | Github | https://github.com/Martinlacsamana/interview-prep-assistant |
| Patent Analyzer (P.AI) | Demo | https://www.youtube.com/watch?v=6zexBGYYj_w |
| Patent Analyzer (P.AI) | Github | https://github.com/Martinlacsamana/patent-analyzer |
| GitHub Commit Analyzer | Github | https://github.com/Martinlacsamana/learning-log |
| Learnify | Website | https://learnify-xoon.vercel.app/ |
| Learnify | Github | https://github.com/Martinlacsamana/learnify/tree/main/learnify |
