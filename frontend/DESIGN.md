# VYBE (`vybebd.store`) — Design System & Architectural Specification

> **Aesthetic School:** Swiss Architectural Gallery
> **Scope:** Customer Storefront + Admin Operations Suite

---

## 1. Core Principles

1. **Single Visual School:** Both Customer and Admin surfaces share one architectural grid, one token architecture, and zero decorative AI gradients, clay shadows, or nested cards-inside-cards.
2. **Architectural Containment:** A unified `max-w-[1380px]` vertical rail spans Header → Sections → Footer with crisp `1px` structural hairline dividers (`--border-grid`, `--border-subtle`).
3. **Registration & Print Craft:** Precision `+` registration crosshairs, tabular monospace telemetry (`JetBrains Mono`), and archival print material authenticity (300 GSM pigment matte, extruded physical frame bezels).
4. **60 FPS GPU-Only Motion:** All 3D depth, card tilts, route transitions, and 2.5D parallax use composited CSS transforms (`perspective`, `translate3d`, `rotateX/Y`, `clip-path`, `opacity`) + damped `requestAnimationFrame` lerp updating CSS custom properties—zero WebGL/Three.js and zero per-frame React re-renders.

---

## 2. Three-Tier Token Architecture

Defined in `frontend/src/styles/tokens.css` and mapped in `frontend/tailwind.config.js`. Components MUST consume semantic tokens or Tailwind aliases—never raw hex codes.

### Tier 1 — Primitives
- Neutrals: `#FFFFFF`, `#F5F5F4`, `#EBEBE8`, `#E2E2DE`, `#6E6E6A`, `#4A4A48`, `#111111`, `#0B0B0C`, `#141416`, `#1C1C20`, `#242429`, `#F5F5F2`, `#B4B4AE`, `#8C8C86`
- Accents: Swiss Vermilion `#E10600` / `#B80500` / `#FF241D`
- Status: Emerald `#0E7A42`, Amber `#B45309`, Crimson `#DC2626`, Cobalt `#1D4ED8`

### Tier 2 — Semantic Tokens

| Token | Light Gallery (Default) | Dark Gallery (`[data-theme="dark"]`) | Purpose |
|---|---|---|---|
| `--bg-canvas` | `#FFFFFF` | `#0B0B0C` | Primary page background |
| `--bg-surface` | `#F5F5F4` | `#141416` | Secondary section / table header |
| `--bg-elevated` | `#FFFFFF` | `#1C1C20` | Modals, drawers, sticky rails |
| `--bg-muted` | `#EBEBE8` | `#242429` | Skeletons, muted pills, recessed slots |
| `--ink-primary` | `#111111` | `#F5F5F2` | Headlines, primary labels |
| `--ink-secondary` | `#4A4A48` | `#B4B4AE` | Body copy, descriptions |
| `--ink-muted` | `#6E6E6A` | `#8C8C86` | Captions, metadata (`>= 4.5:1` AA) |
| `--border-grid` | `#111111` | `rgba(245, 245, 242, 0.16)` | Structural 1px architectural rails |
| `--border-subtle` | `#E2E2DE` | `rgba(245, 245, 242, 0.08)` | Soft hairlines, dividers |
| `--accent-primary` | `#E10600` | `#FF241D` | Primary CTAs, live dot, active rail |
| `--accent-hover` | `#B80500` | `#E10600` | Primary hover state |
| `--status-success` | `#0E7A42` | `#22C55E` | Delivered / verified / in stock |
| `--status-warning` | `#B45309` | `#F59E0B` | Pending review / low stock |
| `--status-danger` | `#DC2626` | `#EF4444` | Cancelled / error / out of stock |
| `--status-info` | `#1D4ED8` | `#60A5FA` | Shipped / informational |

### Tier 3 — Component & Geometry Tokens
- `--rail-max`: `1380px`
- `--radius-frame`: `0px` (gallery frames, structural grid cells, data tables)
- `--radius-control`: `2px` (buttons, inputs, selects, badges)
- `--focus-ring`: `0 0 0 2px var(--bg-canvas), 0 0 0 4px var(--accent-primary)`

---

## 3. Typography Scale

Preconnected Google Fonts (`font-display: swap`):
- **Display (`font-display`):** `'Space Grotesk'`, weights `600, 700`, tracking `-0.03em` to `-0.04em`, line-height `0.98–1.1`.
- **Body & UI (`font-sans`):** `'Inter'`, weights `400, 500, 600`, minimum `16px` (`1rem`) on mobile body, line-height `1.55`, prose measure `45ch–70ch`.
- **Technical / Prices / IDs / Stock (`font-mono`):** `'JetBrains Mono'`, weights `400, 500, 600`, `font-variant-numeric: tabular-nums`.

---

## 4. Interactive 8-State Matrix

Every primitive in `frontend/src/components/ui/` implements all 8 states:
1. **Default:** Crisp border/surface contrast with `cursor-pointer` on actionable controls.
2. **Hover:** Deterministic surface/border shift (never layout-shifting scale jumps).
3. **Focus-Visible:** `2px` Swiss Vermilion outline + `2px` canvas offset (`--focus-ring`).
4. **Active / Pressed:** `transform: scale(0.975)` (`110ms`).
5. **Disabled:** `opacity: 0.45`, `cursor-not-allowed`, pointer/submit blocked.
6. **Loading:** Preserves button width (`min-w`), renders inline spinner + `aria-busy="true"`.
7. **Error:** `--status-danger` border, `aria-invalid="true"`, linked `aria-describedby` message.
8. **Selected:** `--ink-primary` or `--accent-primary` active fill/bar with `aria-selected` or `aria-checked`.

All mobile interactive targets enforce `min-height: 44px` and `min-width: 44px`.

---

## 5. Motion Tokens & Reduced-Motion Contract

Defined in `frontend/src/motion/motionTokens.js`:
- Durations: `instant: 110ms`, `fast: 160ms`, `normal: 240ms`, `editorial: 480ms`, `scene: 650ms`.
- Curves: `EASE_EXPO_OUT [0.16, 1, 0.3, 1]`, `EASE_QUINT_OUT [0.22, 1, 0.36, 1]`, `EASE_TACTILE [0.2, 0, 0, 1]`.
- Automatically disables 3D tilts, 2.5D parallax, route vault Z-depth, and pendulum loops when `prefers-reduced-motion: reduce`, coarse touch pointer (`(pointer: coarse)`), or user `Motion: Reduced` toggle is active.
