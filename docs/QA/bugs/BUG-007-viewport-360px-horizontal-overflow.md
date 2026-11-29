# BUG-007: Horizontal Overflow and Text Clamping at 360px Viewport

- **Severity:** Low
- **Area:** UI & Responsive Layout
- **Screen:** Scan Result Screen (`/scan`), Diary Header (`/`)
- **Device / Viewport:** Older / Compact Android phones (360px width, e.g., Galaxy S8, Xperia Compact)

---

## Description
The UI design specification establishes a 390px mobile baseline. At 360px viewport widths (common on older Android devices and smaller compact handsets):
1. In `MacroCards.tsx`, the 3-column macro grid with padding (`p-3`, `gap-2.5`) can compress cards down to ~95px, causing macro values like `124.5g` to truncate or wrap awkwardly beneath the label.
2. In `PortionEditorSheet.tsx`, the quick serving chips container (`[50, 100, 150, 180, 250]`) contains 5 fixed-flex buttons in a single row without `overflow-x-auto` or `flex-wrap`, causing horizontal spill at 360px width.
3. The Diary top header pill container causes 1-2px of sub-pixel horizontal scrolling when touch scroll is initiated.

---

## Steps to Reproduce
1. Open Chrome DevTools or Playwright with viewport `{ width: 360, height: 740 }`.
2. Navigate to `/scan` or open Portion Editor Sheet.
3. Check `document.documentElement.scrollWidth > window.innerWidth`.

---

## Expected vs Actual
- **Expected:** Zero horizontal overflow (`scrollWidth === innerWidth`) at 360px viewport; chips wrap or scroll smoothly within their container.
- **Actual:** Horizontal layout boundary overflow detected; serving chips row extends past sheet margin.

---

## Regression Test
See failing regression test in [`/tests/regression/ui-viewports.spec.ts`](file:///tests/regression/ui-viewports.spec.ts).
