# maximtop.dev — design spec

Chosen concept (2026-07-19): **editorial typography + extension-style project cards** (hybrid, option 4 of 4 mockups).
Refreshed (2026-12-25): **“Wider”** (option 1 of 5 mockups): the same look on 1200px of content instead of a narrow column.

## Direction

- Editorial base: large serif display headline, warm paper background, generous whitespace.
- Signature element: project cards styled like browser extensions — real icon, name, one-line description, and an on/off toggle. Toggling a card off dims it (CSS only, playful).
- Theme switch: the same toggle in a neutral colour with a sun or moon on its knob, so it never reads as one of the extensions. Respects `prefers-color-scheme`, persists in `localStorage`, no flash on load.
- Performance first: zero JS except the tiny theme script; fonts self-hosted via Fontsource.

## Palette

The tokens live in `src/styles/global.css`.

| Token         | Light     | Dark      | Used for                          |
| ------------- | --------- | --------- | --------------------------------- |
| bg            | `#faf8f4` | `#14161a` | page                              |
| card          | `#ffffff` | `#1d2025` | cards, frames                     |
| ink           | `#1c1b18` | `#eef0f3` | headings, main text               |
| secondary     | `#5c594f` | `#a8adb6` | running text                      |
| muted         | `#6f6a5d` | `#8b919b` | captions, dates, card footers     |
| line          | `#e0dcd2` | `#32363d` | borders, rules                    |
| accent        | `#0a6650` | `#34d399` | links, enabled toggles            |
| accent-soft   | `#dff0e2` | `#0d3d31` | tags, summary boxes               |
| switch-off    | `#cfc9ba` | `#4a505b` | tracks of switched-off toggles    |
| field         | `#0a6650` | `#0d3d31` | the green day-job card            |
| on-field      | `#ffffff` | `#f1fff9` | headline text on it               |
| on-field-soft | `#cfe8df` | `#a9d9c7` | the rest of the text on it        |

## Typography

- Display: Fraunces Variable (self-hosted), used for the name and headings. Page titles use `'WONK' 1, 'SOFT' 40`. Headings, questions and captions balance their lines, running text avoids single last words.
- Body: system sans stack. Sizes: 16px running text, 15px (`text-md`) in the cards and menu of the homepage and talks, 14px in product cards and menus, card footers and captions.

## Width and columns

- `page-frame` is the only place that sets the site's width: 1200px of content plus side padding. Every page and shell uses it.
- Running text never spans the frame: it stops at 768px. `split` puts a heading in the left column (2fr) and what it introduces in the right one (3fr) from 1024px up. Text there starts on the heading’s line, cards and ruled lists at the top.
- Card grids fill the frame: on the homepage three columns for extensions and two for apps and talks, one to four elsewhere by the number of cards, with four only from 1280px up. Tablets get two columns, or three for a row of exactly three cards; phones get one.
- Screenshots stay under about 900px, because most sources are 1280px wide; their captions stand beside them.

## Homepage

1. Header (`SiteHeader`): wordmark, menu (Extensions, Apps, Talks, GitHub; hidden on phones), theme toggle.
2. Hero: name and accent tagline on the left, bio (2 paragraphs) on the right.
3. Extensions: the day job as a green card two columns wide, then a card for each extension with its icon, toggle and store links.
4. Apps: a card for each app with its screenshot.
5. Talks: a card for each talk.
6. Footer: tagline, GitHub, X, LinkedIn, email.

## Inner pages

- Talks, app pages and 404 use `SiteHeader`; pages of an extension keep that product's own header, menu and footer.
- `PageIntro` opens a text page: title on the left, introduction on the right, like the hero.
- `ArticleBody` sets the text of talks and app pages, `Screenshot` a framed picture with its caption, `FaqList` the questions of an FAQ page. `AppFaqList` and `AppFooter` close every app page.
