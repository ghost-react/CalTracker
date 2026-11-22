# CalTracker UI Design Spec

**Screen:** Scan Result (mobile, 390 × 844) | **Theme:** Light + Dark | **Status:** Draft v1

This document describes how to rebuild the CalTracker scan-result screen exactly as designed. It covers tokens, layout, every component, the cutout sticker, the glassmorphism panel, dark mode, and ready-to-use CSS. Values come from the design file; sample data (dal tadka, 403 kcal) is placeholder content.

## 1. Design Summary

- **Mood:** warm, friendly, food-first. Cream background, near-black ink, a lime accent.
- **Signature elements:** the uploaded photo appears as a **cutout sticker** on the left with food info beside it, set on a **frosted-glass panel** over soft color blobs.
- **Shape language:** very round. Cards use 20–28 px radius, buttons are fully pill-shaped.
- **Themes:** light and dark, switched by a toggle in the header.

## 2. Screen Anatomy (top to bottom)

1. Header: logo, date pill, dark-mode switch
2. Glass panel: sticker photo (left) + identification, calories, portion (right)
3. Macro cards: Protein, Carbs, Fat
4. Item list: each detected food with grams, kcal, Edit button
5. Actions: Save to Lunch (primary), Enter manually (text link)
6. Bottom navigation: Diary, Scan (center), Insights

## 3. Layout, Breakpoints and Responsive System

### 3.1 Breakpoints

CalTracker uses a mobile-first responsive architecture supporting phone, tablet, and desktop viewports:

| Breakpoint | Viewport Range | Navigation Pattern | Layout Architecture |
| --- | --- | --- | --- |
| **Phone** (default) | `< 640px` | Bottom navigation bar (56px + safe-area) with raised lime center Scan button | Single fluid column, max 100vw, safe-area padding |
| **Tablet** (`sm` & `md`) | `640px – 1023px` | 72px left icon rail (`TabletRail`) with brand dot, circular scan button, nav links | Single fluid column centered with `pl-[72px]`, sticker up to 200px |
| **Desktop** (`lg`) | `1024px – 1279px` | 240px left sidebar (`Sidebar`) with logo, prominent lime Scan button, links, theme switch | 2-column result screen & 2-pane diary layout, `pl-[240px]` |
| **Wide Desktop** (`xl`) | `1280px+` | 240px left sidebar (`Sidebar`) | Centered main content area capped at **1200px** with auto margins |

### 3.2 Spacing & Geometry Rules

| Property | Phone (< 640px) | Tablet (640 – 1023px) | Desktop (1024px+) |
| --- | --- | --- | --- |
| Page container | `min-h-[100dvh] w-full px-4 pt-3 pb-24` | `min-h-[100dvh] pl-[72px] px-6 py-6` | `min-h-[100dvh] pl-[240px] px-8 py-8` |
| Max content width | `100%` | `720px` centered | `1200px` centered |
| Glass panel sticker position | Strictly **left** of info column | Strictly **left** of info column | Strictly **left** of info column |
| Sticker photo size | `150 × 150 px` | `190 × 190 px` | `220 × 220 px` (up to 240px) |
| Scan result layout | Single column stack | Single column stack | 2-column grid (`5/12` left sticky panel, `7/12` right controls) |
| Diary layout | Single column stack | Single column stack | 2-pane grid (`4-5/12` sticky summary, `7-8/12` meal groups) |
| Overlays / sheets | Bottom sheet drawer | Centered dialog (`max-w-[500px]`) | Centered dialog (`max-w-[540px]`) |
| Touch targets | Min 44 × 44 px | Min 44 × 44 px | Min 44 × 44 px |

### 3.3 Navigation Adaptations

1. **Phone (< 640px):**
   - Header shows CalTracker logo, date pill, and theme switch.
   - Fixed bottom navigation bar with raised lime circular Scan button.
2. **Tablet (640px – 1023px):**
   - Bottom nav is completely hidden (`sm:hidden`).
   - Left 72px vertical icon rail provides comfortable thumb access without straining two-handed tablet grips.
3. **Desktop (1024px+):**
   - Bottom nav is completely hidden.
   - Left 240px fixed sidebar contains branding, quick-action scan button, full navigation labels, live theme toggle, and account/legal links.
   - Content area top bar displays page context and date.

### 3.4 Upload Experience across Form Factors

- **Phone & Tablet:** Native file input (`accept="image/*" capture="environment"`), camera roll, and direct camera trigger.
- **Desktop:** Multi-modal dropzone supporting drag-and-drop file upload, file explorer button, clipboard paste listener (`Ctrl+V` / `Cmd+V`), and live webcam capture via `navigator.mediaDevices.getUserMedia`.

## 4. Design Tokens

### 4.1 Color

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `bg` | `#F4F1EA` | `#161613` | Page background |
| `ink` | `#1B1B18` | `#F4F1EA` | Primary text, borders, protein bar |
| `card` | `#FFFFFF` | `#24241F` | Pills, macro cards, item list, nav bar |
| `muted` | `#5F5E57` | `#A8A69B` | Labels, units, secondary text |
| `track` | `#ECE8DD` | `#3A3932` | Progress-bar tracks, row dividers |
| `accent` | `#C6F432` | `#C6F432` | Logo dot, confidence chip, scan button, carbs bar, switch (dark) |
| `btnBg` | `#1B1B18` | accent | Primary button background |
| `btnFg` | accent | `#1B1B18` | Primary button text |
| `glassBg` | `rgba(255,255,255,0.38)` | `rgba(255,255,255,0.08)` | Glass panel fill |
| `glassBorder` | `rgba(255,255,255,0.75)` | `rgba(255,255,255,0.22)` | Glass edge and top highlight |
| `blobOpacity` | `0.8` | `0.4` | Color blobs behind the glass |

**Fixed colors (same in both themes)**

| Color | Value | Used for |
| --- | --- | --- |
| Amber | `#E3A634` | Fat bar, second blob, dal in sticker |
| Fixed dark ink | `#1B1B18` | Text on the lime chip, scan-button border and icon, carbs-bar border, logo-dot border, switch knob |

Always use fixed dark ink on top of the lime accent, in both themes, so contrast stays high.

### 4.2 Typography

Font: **DM Sans** (Google Fonts; weights 400, 500, 700), fallback `sans-serif`.

| Element | Size | Weight | Notes |
| --- | --- | --- | --- |
| Logo "CalTracker" | 22 px | 700 |  |
| Date pill | 13 px | 400 | `muted` color |
| Confidence chip | 11 px | 700 |  |
| Food name | 20 px | 700 | line-height 1.15 |
| Calories number | 34 px | 700 | line-height 1 |
| "kcal" unit (hero) | 14 px | 500 | `muted` |
| Portion line | 13 px | 400 | `muted` |
| Macro label | 12 px | 400 | `muted` |
| Macro value | 20 px | 700 |  |
| Item name | 15 px | 500 |  |
| Item grams | 12 px | 400 | `muted` |
| Item kcal | 15 px | 700 |  |
| Edit button | 13 px | 400 |  |
| Primary button | 16 px | 700 |  |
| Text link button | 14 px | 400 | underlined |
| Nav labels | 13 px | 500 | `muted` |

### 4.3 Radius, Borders, Shadows

| Element | Radius |
| --- | --- |
| Glass panel | 28 px |
| Item list card | 24 px |
| Macro cards | 20 px |
| Buttons, pills, chip | 999 px (full pill) |
| Progress bars | 3 px (6 px tall) |
| Bottom nav | 28 px top corners only |
| Switch track | 13 px |

Shadows: sticker `drop-shadow(0 6px 8px rgba(0,0,0,0.22))`; glass panel `0 8px 24px rgba(0,0,0,0.08)` plus an inset top highlight.

## 5. Components

### 5.1 Header

- Flex row, space-between, vertically centered.
- **Logo:** a 14 px circle in the accent color with a 2 px fixed-dark border, then the text "CalTracker", 8 px gap.
- **Date pill:** `card` background, 8 px / 14 px padding, full radius, text like "Lunch · 21 Nov" (meal type + date).
- **Dark-mode switch:** see 5.2.

### 5.2 Dark-Mode Switch

- A `<button role="switch">` with `aria-checked` true/false and `aria-label="Dark mode"`.
- Outer hit area: at least 52 × 44 px, transparent.
- Track: 44 × 26 px, 13 px radius, 1.5 px border in `ink`. Fill is transparent in light mode and the accent color in dark mode.
- Knob: 19 × 19 px circle, fixed `#1B1B18`, 2 px from the top. Left offset is **2 px** (off) or **20 px** (on).
- Behavior: tapping flips the whole screen between light and dark tokens. Initial state can come from the user's system setting or saved preference.

### 5.3 Glass Photo Panel (glassmorphism)

A rounded container with three layers, bottom to top:

1. **Color blobs:** two blurred circles that give the glass something to blur.
   - Lime blob: 130 × 130 px, accent color, positioned `left: -24px; top: -28px`, `filter: blur(22px)`.
   - Amber blob: 120 × 120 px, `#E3A634`, positioned `right: -20px; bottom: -30px`, `filter: blur(24px)`.
   - Both use the `blobOpacity` token.
2. **Glass layer:** absolutely positioned to fill the panel (`inset: 0`), translucent fill (`glassBg`), 1 px `glassBorder`, inset top highlight, outer soft shadow, and `backdrop-filter: blur(16px) saturate(140%)` (include the `-webkit-` prefix).
3. **Content:** the sticker and info, `position: relative`, flex row, 14 px gap, 12 px / 14 px padding.

The container has `overflow: hidden` so the blobs are clipped to the rounded shape.

```css
.glass-panel { position: relative; overflow: hidden; border-radius: 28px; margin-top: 4px; }
.glass-blob { position: absolute; border-radius: 50%; opacity: var(--blob-opacity); }
.glass-blob.lime  { left: -24px; top: -28px; width: 130px; height: 130px; background: var(--accent); filter: blur(22px); }
.glass-blob.amber { right: -20px; bottom: -30px; width: 120px; height: 120px; background: #E3A634; filter: blur(24px); }
.glass-layer {
  position: absolute; inset: 0; border-radius: 28px; box-sizing: border-box;
  background: var(--glass-bg);
  border: 1px solid var(--glass-border);
  box-shadow: inset 0 1px 0 var(--glass-border), 0 8px 24px rgba(0,0,0,.08);
  -webkit-backdrop-filter: blur(16px) saturate(140%);
  backdrop-filter: blur(16px) saturate(140%);
}
.glass-content { position: relative; display: flex; align-items: center; gap: 14px; padding: 12px 14px; }
```

Note: `backdrop-filter` is not supported in a few older browsers. Provide a solid fallback fill (for example `rgba(255,255,255,0.7)` in light mode) using `@supports not (backdrop-filter: blur(1px))`.

### 5.4 Cutout Sticker (uploaded photo)

The uploaded food photo is shown as a **die-cut sticker**: the food is cut out from its background and given a thick white outline and a drop shadow, then rotated slightly.

- Size: 150 × 150 px, `flex: none`, on the **left** of the panel.
- Rotation: `transform: rotate(-6deg)`.
- Shadow: `filter: drop-shadow(0 6px 8px rgba(0,0,0,0.22))`.
- White outline: about 8 px visible, made by drawing the cutout silhouette in white with a 16 px white stroke and rounded joins underneath the real image.
- Alt text: describe the food, for example "Cutout sticker of a plate of dal and rice".

**In the design file** the sticker is an illustration (SVG). Layer order: white silhouette, plate ellipse (`#F7F3EA`, stroke `#D9D2C0`), rice mound (`#FFFDF6`, stroke `#E3DCCB`), dal ellipse (`#E3A634`) with small garnish dots.

**In the real product** the sticker comes from the user's photo:

1. User uploads or captures a photo.
2. Run background removal (for example a segmentation model or a background-removal API) to get a transparent PNG of the food.
3. Create the white outline: dilate the alpha mask by about 8 px, fill it white, and place the cutout on top. A simple CSS alternative is stacking several `drop-shadow(0 0 0 #fff)` filters, or generating the outline server-side for a cleaner edge.
4. Apply the rotation and drop shadow from above.
5. Fallback: if cutout fails, show the photo in a rounded rectangle with the same white border, rotation, and shadow.

### 5.5 Info Column (beside the sticker)

Vertical flex, 6 px gap, in this order:

1. **Confidence chip:** accent background, fixed-dark text, 11 px bold, 4 px / 10 px padding, full radius, left-aligned. Text pattern: "Identified · 92%".
2. **Food name:** 20 px bold.
3. **Calories:** 34 px bold number with a small "kcal" unit in `muted`.
4. **Portion line:** total grams and item count, for example "330 g · 2 items".

### 5.6 Macro Cards

Three cards in a row (Protein, Carbs, Fat). Each card: `card` background, 20 px radius, 12 px padding, vertical flex with 6 px gap.

- Label (12 px, `muted`), value (20 px bold, for example "14 g"), then a 6 px progress bar on a `track` background.
- Bar fill widths show progress toward the daily macro goal (28%, 40%, 22% in the sample).
- Bar colors: Protein uses `ink`; Carbs uses the accent with a 1 px fixed-dark border; Fat uses amber `#E3A634`. Each macro is also labeled in text, so color is never the only cue.

### 5.7 Item List Card

- `card` background, 24 px radius, padding 6 px vertical / 16 px horizontal.
- Each row: left side has the item name (15 px, 500) over grams (12 px, `muted`); right side has kcal (15 px bold) and an **Edit** button.
- Rows are separated by a 1 px `track` divider (no divider after the last row). Row padding is 12 px vertical.
- **Edit button:** transparent, 1 px `ink` border, `ink` text, full radius, min height 44 px, 14 px horizontal padding. It opens the portion editor and food-swap picker.

### 5.8 Action Buttons

- **Save to Lunch (primary):** min height 54 px, full radius, 16 px bold. Light mode: `#1B1B18` background with accent text. Dark mode: accent background with `#1B1B18` text. The meal name in the label follows the selected meal type.
- **Not right? Enter manually (secondary):** no background, `ink` text, 14 px, underlined, min height 44 px. Opens manual search and entry.
- The two buttons are stacked with a 4 px gap.

### 5.8a Bottom Navigation

- Pinned to the bottom, full width, 76 px tall, `card` background, top corners rounded 28 px.
- Three items distributed evenly, 24 px side padding: **Diary**, **Scan**, **Insights**. Labels are 13 px, weight 500, `muted`.
- **Scan button:** 60 × 60 px circle, accent fill, 2 px fixed-dark border, camera icon (26 px, 2 px stroke, fixed dark), raised by `margin-top: -28px` so it floats above the bar. Needs `aria-label="Scan a meal"`.

## 6. Dark Mode

Dark mode swaps the tokens in section 4.1; layout never changes.

- Page becomes near-black `#161613`, cards `#24241F`, text cream `#F4F1EA`.
- The primary button and switch fill use the accent, with dark text and knob on top.
- The glass panel becomes a faint white tint with dimmer blobs (opacity 0.4), which keeps cream text readable over the lime blob.
- The sticker keeps its white outline in both themes so it stays the brightest object on the screen.

**Recommended implementation:** put the tokens in CSS variables and flip a `data-theme` attribute on the root.

```css
:root {
  --bg:#F4F1EA; --ink:#1B1B18; --card:#FFFFFF; --muted:#5F5E57; --track:#ECE8DD;
  --accent:#C6F432; --btn-bg:#1B1B18; --btn-fg:var(--accent);
  --glass-bg:rgba(255,255,255,.38); --glass-border:rgba(255,255,255,.75); --blob-opacity:.8;
}
:root[data-theme="dark"] {
  --bg:#161613; --ink:#F4F1EA; --card:#24241F; --muted:#A8A69B; --track:#3A3932;
  --btn-bg:var(--accent); --btn-fg:#1B1B18;
  --glass-bg:rgba(255,255,255,.08); --glass-border:rgba(255,255,255,.22); --blob-opacity:.4;
}
body { background:var(--bg); color:var(--ink); font-family:'DM Sans',sans-serif; }
```

## 7. States and Interactions

| Element | State | Behavior |
| --- | --- | --- |
| Photo analysis | Loading | Show a skeleton sticker with a shimmer and "Analyzing your meal…"; target under 5 seconds |
| Confidence chip | High (≥ 80%) | Auto-filled; accent chip "Identified · 92%" |
| Confidence chip | Medium (50–79%) | Show top 3 candidate foods as chips to pick from |
| Confidence chip | Low (< 50%) | Replace info column with "We couldn't identify this" and open manual entry |
| Edit button | Tap | Bottom sheet with grams slider/input; calories and macros recalculate live |
| Save | Tap | Saves to the selected meal, shows a brief success state, returns to the diary |
| Dark switch | Tap | Toggles theme instantly; remember the choice |
| Scan button | Tap | Opens camera or file picker |
| All buttons | Hover/press | Slight opacity or scale-down (about 0.97) feedback; visible focus ring (2 px `ink` outline, 2 px offset) |

Keep an "estimate" hint somewhere on the screen (for example a small note under the calories), since values are approximations.

## 8. Accessibility

- Text contrast: `muted` on `card` and `bg` stays above 4.5:1 in both themes; keep dark text on the lime accent.
- All interactive targets are at least 44 px tall.
- Switch uses `role="switch"` and `aria-checked`; scan button has an `aria-label`; the sticker has descriptive alt text.
- Macros are communicated by text and values, not color alone.
- Respect `prefers-reduced-motion` for the loading shimmer and press animations, and default the theme to `prefers-color-scheme`.

## 9. Build Notes

- **Stack fit:** works well in Next.js/React with Tailwind. Map tokens to Tailwind theme colors or keep the CSS variables above.
- **Component breakdown:** `Header`, `ThemeSwitch`, `GlassPanel`, `StickerPhoto`, `MacroCard`, `ItemRow`, `PrimaryButton`, `BottomNav`.
- **Data shape for the screen:**

```json
{
  "name": "Dal tadka with steamed rice",
  "confidence": 0.92,
  "totalKcal": 403,
  "totalGrams": 330,
  "macros": { "protein": 14, "carbs": 62, "fat": 11 },
  "goals": { "protein": 50, "carbs": 155, "fat": 50 },
  "items": [
    { "name": "Steamed rice", "grams": 150, "kcal": 195 },
    { "name": "Dal tadka", "grams": 180, "kcal": 208 }
  ],
  "stickerUrl": "/uploads/meal-123-cutout.png"
}
```

- **Progress widths:** `fill % = macro grams ÷ daily goal grams × 100`.
- **Images:** store the original photo privately and the cutout PNG as a separate asset; generate the cutout once at upload, not on every view.
- **Performance:** compress photos before upload, lazy-load the font, and avoid animating `backdrop-filter` (it is expensive on low-end phones).

## 10. Quick Recreation Checklist

1. Load DM Sans; set the light and dark CSS variables.
2. Build the 390 px column with 20 px padding and 16 px gaps.
3. Add the header with logo, date pill, and the dark-mode switch.
4. Build the glass panel: blobs, glass layer, then content.
5. Place the rotated, white-outlined sticker on the left and the info column on the right.
6. Add three macro cards with progress bars.
7. Add the item list with Edit buttons.
8. Add Save to Lunch and Enter manually buttons.
9. Add the bottom nav with the raised lime scan button.
10. Wire the theme switch and test both themes, plus the low-confidence and manual-entry states.
