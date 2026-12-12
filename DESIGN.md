# Design reference

Rebuilt from https://demo.accordee.app for restyling other apps. Values here match the code; `src/index.css` is the source of truth.

## Run

```sh
bun install
bun run dev      # http://localhost:5173
bun run build
```

Fonts (Inter, Hedvig Letters Serif) load from Google Fonts, so the first load needs a network connection.

## Porting to another app

Copy in this order. The first two carry most of the look.

1. `src/index.css`: tokens, dark mode, accents, density, keyframes.
2. `src/components/Chrome.tsx`: page header, tab strip, stats row, buttons, table.
3. `src/components/primitives.tsx`: avatars, company marks, pills, badges, sparkline.
4. `src/components/Sidebar.tsx`: navigation rail.

The app uses Tailwind v4 utilities and lucide icons. It does not depend on the shadcn/ui package.

## Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `appBg` | `#fff` | `#0a0a0a` | page and panel surface |
| `sidebarBg` | `#fafafa` | `#0f0f10` | frame and sidebar |
| `panelBg` | `#f4f4f5` | `#171717` | hover, selected tab, chips |
| `sidebarActive` | `#f0f0f1` | `#1f1f22` | current nav item |
| `border` | `#0000001a` | `#ffffff1a` | every divider |
| `textPrimary` | `#09090b` | `#fafafa` | content |
| `textSecondary` | `#52525b` | `#a3a3a3` | nav, inactive tabs |
| `textMuted` | `#71717a` | `#8a8a8a` | labels, icons, meta |
| `brand` | `#09090b` | `#fafafa` | primary button |
| `destructive` | `#e7000b` | `#f87171` | overdue, errors |

Accents (blue, violet, rose, orange, green, teal) override `brand` through `data-accent` on `<html>`.

## Type

13px is the working size. 12px for meta, 11px for counts, 10px for key caps. 14px for chat text, 20px for stat values, 24px and up for dashboard metrics. The serif appears only in the home greeting (32px). Weights are regular and medium.

## Layout

- Frame: `sidebarBg`, 204px sidebar, main panel inset 8px (top, right, bottom) with a 1px border and 12px radius.
- Page header 44px. Tab strip 44px. Stats row about 96px, split by 1px dividers.
- Controls 28px high, 6px radius. Cards 12px radius. Popovers 10px.
- Tables: 40px header and rows (31px compact), 44px sticky footer, borders on every cell, sticky first column.
- Dashboard: 24px padding, 16px gaps, 12-column grid.

## Rules that keep it consistent

- Separate with 1px borders. Keep shadows for things that float: popovers, drawers, dialogs, the chat box.
- One solid button per toolbar. Everything else is ghost or bordered.
- Colour carries meaning (status pills, overdue text, agent marks). Chrome stays neutral.
- Easing is `cubic-bezier(.16, 1, .3, 1)`, 150–300ms.

## Known gaps against the original

- Data is sample data. Some lists hold fewer rows than their tab counts say, and some off-screen table columns are not built.
- Several app logos are lettered tiles, and whiteboard thumbnails are simplified.
- Buttons such as Export, Filter and New are visual only.
- Built and checked at 1440×900. Narrower screens and phones are not handled.
