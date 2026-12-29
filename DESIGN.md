# Design

Portfolio of Pierre Avestruz, a freelance web designer and developer in the Philippines who builds custom websites for local and growing businesses such as cafés, studios and modern brands. The site's job is to win those clients.

## Colors

| Token | Hex | Use |
|---|---|---|
| `--black` | `#000000` | Page background |
| `--coal` | `#18171D` | Form fields, editor window |
| `--white` | `#FFFFFF` | Main text, main buttons |
| `--soft` | `#BBBAC0` | Secondary text |
| `--muted` | `#85838E` | Small details, line numbers, borders |
| `--violet` | `#7163F1` | Accent, large type, contact panel |
| `--violet-light` | `#9188EC` | Small violet text and hovers on dark |
| `--violet-deep` | `#241B4B` | Tag backgrounds |
| `--mist` | `#D1D3DC` | Giant "Skills" heading, light mockup backgrounds |
| `--violet-ink` | `#4D3DD9` | Violet text on white |
| `--orange` | `#FF7A1A` | Focus color: main action buttons |
| `--orange-ink` | `#CC4A00` | Bold project disclaimers and the selected small picture, on white |

The moving tags each use a color linked to that tool (for example JavaScript yellow, Claude terracotta). Those colors appear nowhere else.

## Color rules

- Orange marks what visitors should notice first. Text on it is always black. For orange text on white, use orange-ink.
- Text on violet is always black. White on violet is too weak for normal text.
- Small violet text uses violet-light on black, and violet-ink on white.
- Minimum contrast: 4.5:1 for normal text, 3:1 for large text.
- Don't add new colors without asking Pierre.

## Style direction

A polished black and violet studio site crossed with a code editor: large light type, inset panels, file tabs as the menu, line numbers and text-character dividers. The signature is Pierre's portrait drawn live in code characters. Inspired by the reference sites, never copying their code, text or images. Position Pierre as a full-stack developer, with emphasis on experience building with Claude Code and Replit.

## Fonts

- Headings and text: Mona Sans, light and slightly wide for headings
- Tabs, links, tools and code: JetBrains Mono
- Both are hosted in `public/fonts/`.

## Logo

Violet A and dot, white P. `logo.webp` on the page, `favicon.png` for the browser tab, both transparent. `favicon-light.png` has a black P so it stays visible on light browser tabs.

## Layout

In order: intro with portrait, moving tags, projects (white panel, rounded pictures, no card boxes), skills, AI, experience, contact (violet panel), footer.

## Motion

Smooth, never bouncy. Project previews fade between screens on hover. The portrait stays in code, and a pixelated patch of the real photo follows the mouse, or opens where a phone visitor taps. The picture's sides and bottom break up into glitching blocks instead of ending in a straight cut. Pierre's face appears only there. Opening the home page plays an intro: the logo and name assemble from glitching blocks, stay for 1.5 seconds, then break apart to show the site (any click or key skips it). Moving between pages uses the same glitch: it closes over one page from the edges inward, then opens the next from the center outward. All motion is off for visitors who prefer reduced motion.

## Pages

One long home page, plus one white page per project in `work/`: title, disclaimer, description, the screens on a laptop or monitor, small pictures to choose from, and a link to the next project. The Patient Portal page links to its website, Google Play and the App Store.

## Featured projects

Only these four, all web or app work. The games (Arboresque, Killing Intent) stay out, and so do sample sites that use real brands. Each has a preview on hover. Website screens sit in laptop or monitor mockups drawn in CSS. On hover the screens fade from one to the next; on touch screens they do so while in view. Clicking opens the project's own page.

- Health Cube Patient Portal
  - Website: https://hcportal.healthcube.com.ph/
  - Android: https://play.google.com/store/apps/details?id=com.healthcube.hc.patientportal&hl=en
  - iOS: https://apps.apple.com/ph/app/health-cube-patient-portal/id6797376529
  - Credit it as a team effort, with Pierre handling a large part of the development.
- LBELib: school capstone built with a team. Never show screens that list people's emails or names.
- Case Records: internship proposal, shown with sample data.
- Coffee Life: class project. Pierre designed the three pages shown.

## Reference sites

- https://jackiezhang.co.za/
- https://finethought.com.au/
- https://fudali.studio/
