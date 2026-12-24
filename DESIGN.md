---
name: UHB
description: University hostel booking, run like a welcoming front desk.
colors:
  campus-blue: "oklch(0.5 0.11 242)"
  campus-blue-deep: "oklch(0.43 0.095 242)"
  sky-blue: "#33B0EB"
  welcome-tint: "oklch(0.935 0.033 232)"
  night-ink: "oklch(0.24 0.035 250)"
  night-ink-soft: "oklch(0.42 0.04 250)"
  morning-canvas: "oklch(0.953 0.009 240)"
  linen-shade: "oklch(0.972 0.007 240)"
  linen: "oklch(0.993 0.003 240)"
  hairline: "oklch(0.9 0.014 240)"
  field-edge: "oklch(0.62 0.03 245)"
  night-canvas: "#0F1622"
  night-surface: "#171F2E"
  pending-fill: "oklch(0.955 0.05 88)"
  pending-text: "oklch(0.42 0.09 62)"
  accepted-fill: "oklch(0.952 0.042 157)"
  accepted-text: "oklch(0.39 0.09 156)"
  rejected-fill: "oklch(0.953 0.024 20)"
  rejected-text: "oklch(0.43 0.15 27)"
  info-fill: "oklch(0.95 0.028 236)"
  info-text: "oklch(0.4 0.095 244)"
typography:
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.556
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.43
rounded:
  control: "8px"
  button: "12px"
  surface: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.campus-blue}"
    textColor: "#ffffff"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.campus-blue-deep}"
  button-ghost:
    textColor: "{colors.night-ink}"
    rounded: "{rounded.button}"
    padding: "12px 20px"
  input:
    backgroundColor: "{colors.linen}"
    textColor: "{colors.night-ink}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  surface:
    backgroundColor: "{colors.linen}"
    rounded: "{rounded.surface}"
    padding: "24px"
  badge-pending:
    backgroundColor: "{colors.pending-fill}"
    textColor: "{colors.pending-text}"
    rounded: "{rounded.pill}"
    padding: "2px 10px 2px 8px"
  badge-accepted:
    backgroundColor: "{colors.accepted-fill}"
    textColor: "{colors.accepted-text}"
    rounded: "{rounded.pill}"
  badge-rejected:
    backgroundColor: "{colors.rejected-fill}"
    textColor: "{colors.rejected-text}"
    rounded: "{rounded.pill}"
  nav-item-active:
    backgroundColor: "{colors.campus-blue}"
    textColor: "#ffffff"
    rounded: "{rounded.control}"
    padding: "10px 12px"
---

# Design System: UHB

## Overview

**Creative North Star: "The Front Desk"**

UHB behaves like a good hostel front desk. It greets you, tells you where your request stands and points to the next step. The character is warm and welcoming. The warmth comes from plain, human wording, generous room around things and soft rounded surfaces. The palette itself stays cool and quiet so that status colour is easy to read.

Students visit during application periods, often anxious about the outcome. Staff work through queues. Both get the same calm room: a tinted canvas, near-white cards, one blue for doing things and a small, fixed set of colours for how things stand.

**Key Characteristics:**
- One blue for actions and for the current place.
- Three tonal layers in light mode, separated by hairlines.
- Every status carries a label, an icon and a colour.
- Display type for headings, a plain grotesque for everything else.
- Light and dark themes share structure; each has its own values.

## Colors

A cool, lightly tinted neutral ground with one institutional blue and four status hues. OKLCH is the source of truth for light mode.

### Primary
- **Campus Blue** (`campus-blue`): primary buttons, links, active navigation, selected filters, focus rings in light mode.
- **Campus Blue Deep** (`campus-blue-deep`): hover on primary actions.
- **Sky Blue** (`sky-blue`): the accent in dark mode only, where it carries dark text.
- **Welcome Tint** (`welcome-tint`): selected choices, text selection, hover on navigation and the "finish this first" panels.

### Neutral
- **Night Ink** (`night-ink`): text. **Night Ink Soft** (`night-ink-soft`): secondary text and labels.
- **Morning Canvas** (`morning-canvas`): the page behind everything.
- **Linen Shade** (`linen-shade`): inside a card: table headers, inset confirmations, read-only fields.
- **Linen** (`linen`): cards, sidebar, header, inputs.
- **Hairline** (`hairline`): layout borders and dividers.
- **Field Edge** (`field-edge`): the border of anything you type into or pick.
- **Night Canvas** and **Night Surface**: the dark theme's page and card.

### Status
Defined once as `.tone-pending`, `.tone-accepted`, `.tone-rejected`, `.tone-info` and `.tone-neutral` in `src/styles.css`, each with a matching border and a dark variant.

| Tone | Applications | Rooms |
|---|---|---|
| pending (amber) | Pending | Not assigned; rooms still to add |
| accepted (green) | Accepted | Free |
| rejected (red) | Rejected | Conflicts; more rooms than capacity |
| neutral | Unknown status | Occupied or already taken |

`info` (blue) is for informational messages such as toasts.

### Named Rules

**The One Blue Rule.** If it is blue, you can press it or you are there. Do not use blue as decoration inside the app.

**The Three Layers Rule.** Light mode goes canvas, then Linen card, then Linen Shade inside the card. Do not use pure white or a flat gray.

**The Said Twice Rule.** A status is never colour alone. It has words and an icon.

## Typography

**Display Font:** Bricolage Grotesque (with system sans fallback), self-hosted, weights 600 to 700.
**Body Font:** Hanken Grotesk (with system sans fallback), self-hosted, weights 400 to 600.

**Character:** headings have some personality; everything you read or fill in stays plain.

### Hierarchy
- **Display** (700, 3.75rem, 2.25rem on phones, 1.05): the landing hero only.
- **Headline** (700, 1.875rem, tight tracking, balanced wrapping): the h1 of each app page.
- **Title** (700, 1.125rem to 1.5rem): section and card headings.
- **Body** (400, 1rem, 1.5): text and form values. Keep prose to about 65 characters (`max-w-prose`).
- **Label** (600, 0.875rem): field labels, table headers, badges. Numbers in counts and rooms use tabular figures.

### Named Rules

**The Sentence Case Rule.** Headings are sentence case in the display font. No all-caps headings.

## Layout

App pages share a shell: a 14.5rem sidebar from 1024px up, a 3.75rem header, and content padded 16px on phones and 32px from 640px. Below 1024px the sidebar becomes a drawer.

Each page is one centred column with 24px between blocks. Width follows the job: 48rem for a single record or form, 56rem for management pages, 64rem for queues, 72rem on the landing page.

Card padding is 24px. Queue rows are stacked on phones and become a grid with a header row from 768px. Interactive targets are at least 44px high.

## Elevation & Depth

Depth comes from tone first, then a hairline, then one soft shadow. Cards rest just above the canvas; nothing inside a card casts its own shadow.

### Shadow Vocabulary
- **Card** (`0 1px 2px rgb(18 32 47 / 0.06), 0 8px 24px -16px rgb(18 32 47 / 0.18)`): every `.surface`. Removed in dark mode, where the border does the work.
- **Primary action** (`0 1px 2px rgb(10 40 70 / 0.2), 0 6px 14px -6px rgb(10 107 163 / 0.5)`): primary buttons only, with a 1px lift on hover.

## Shapes

Soft and rounded, scaled to size: 8px on fields and navigation items, 12px on buttons and choices, 16px on cards and panels, full pills for badges and queue filters. Landing feature blocks go up to 24px. Borders are 1px.

## Components

### Buttons
Friendly and definite.
- **Primary** (`.btn-primary`): Campus Blue with white text, 12px radius. Darkens and lifts 1px on hover (180ms, ease-out). 3px Sky Blue focus outline offset 3px. Disabled at 60% opacity.
- **Ghost** (`.btn-ghost`): Night Ink text with an inset 1.5px edge; faint fill on hover. For Cancel and paging.
- **Link** (`.btn-link`): underlined Campus Blue, 44px high, for row actions.

### Badges
`<app-status-badge tone="…">label</app-status-badge>`: pill, 0.875rem semibold, 16px circle icon, tinted fill and matching border. Take the tone for an application from `statusStyle()` in `core/utils/application-status.ts`. A large status panel uses the same `.tone-*` class on the whole block.

### Cards
`.surface`: Linen, Hairline border, 16px radius, card shadow, 24px padding. A header band is divided by a Hairline; in status views the band takes the status tone. Never put a card inside a card.

### Inputs
`.control` (and `.field` on the booking form): Linen fill, Field Edge border, visible label above. 3px Campus Blue focus outline. Read-only and disabled use Linen Shade. Errors sit under the field in red and are announced.

### Navigation
Sidebar items are plain Night Ink with a Welcome Tint hover; the current page is a solid Campus Blue block. The breadcrumb marks the current page in semibold Campus Blue.

### Queue
The signature screen: a card holding pill filters with counts, a filter row, a Linen Shade header row and divided, fully clickable rows ending in a badge.

## Do's and Don'ts

### Do:
- **Do** say where a request stands and what happens next on every screen that shows one.
- **Do** use the tokens in `src/styles.css`; add a `dark:` partner whenever you set a text or background colour.
- **Do** keep statuses to the five tones.
- **Do** write intros that add something the heading does not.

### Don't:
- **Don't** use all-caps headings.
- **Don't** add filler welcome text.
- **Don't** use `sky-blue` for text or buttons in light mode; it fails contrast.
- **Don't** show a status as coloured text alone.
