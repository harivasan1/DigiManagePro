# DigiManagePro Motion System (`src/motion/`)

This document defines the motion principles, tokens, accessibility rules, and progressive-enhancement architecture for DigiManagePro.

## 1. Principles
- **Purposeful motion only:** Motion communicates state change, data arrival, or step progression — never bouncing, flashing, spinning, or decorative loops.
- **Compositor-only properties:** Animate **only** `transform` and `opacity` (plus `stroke-dashoffset` for short SVG line/check draws). Never animate `width`, `height`, `top`, `left`, `margin`, or `box-shadow` blur on scroll.
- **Zero-latency content:** Headlines and LCP elements render immediately at `opacity: 1` with no delayed reveal.
- **Dashboard restraint:** Inside workspace pages, limit motion to subtle hover, focus, loading, drawer, toast, and confirmation feedback.

## 2. Tokens (`src/motion/tokens.ts` & `src/index.css`)
| Token | CSS Variable | Value | Usage |
|---|---|---|---|
| Fast | `--dmp-dur-fast` | `150ms` | Hover, focus, active press, toggle thumb |
| Base | `--dmp-dur-base` | `200ms` | Tabs, popovers, dropdowns, filter counter update |
| Slow | `--dmp-dur-slow` | `300ms` | Viewport section reveals, drawer slide |
| Hero max | `--dmp-dur-hero` | `600ms` | Hero product panel entrance & initial KPI count-up |
| Standard easing | `--dmp-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Neutral UI transitions |
| Ease out | `--dmp-ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances and settling |
| Ease in-out | `--dmp-ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Symmetric state swaps |
| Stagger | `--dmp-stagger` | `60–80ms` (`70ms` default) | Feature grid & card sequences |
| Distance scale | `--dmp-dist-sm/md/lg` | `8px / 16px / 24px` | Reveal slide distances |

## 3. Progressive Enhancement (`.js-motion`)
- `MotionProvider` adds `class="js-motion"` to `<html>` **only after client hydration**.
- Without JavaScript (or in prerendered HTML), `.dmp-reveal` defaults to `opacity: 1; transform: none;`, so crawlers and slow devices never see blank sections.
- CSS scroll-driven progress bars are gated behind `@supports (animation-timeline: view())` and `@media (prefers-reduced-motion: no-preference)`.

## 4. Hooks & Components
- **`useInViewOnce(options)`** — `IntersectionObserver` reveal that disconnects after firing once.
- **`useInViewActive(options)`** — tracks current viewport visibility so timers and continuous loops pause when scrolled offscreen.
- **`useCountUp(target, options)`** — `requestAnimationFrame` counter that immediately jumps to `target` when `shouldPauseMotion` is active.
- **`<Reveal delayMs distance>`** — progressive-enhancement reveal wrapper (`8 / 16 / 24 px`).
- **`<MotionPauseToggle />`** — visible, keyboard-accessible Pause/Play control that persists user preference to `localStorage` (`dmp_motion_paused_v1`).

## 5. Reduced Motion & Autoplay Policy
- Honors OS `prefers-reduced-motion: reduce`: disables movement, jumps counters to final values, keeps only short `150ms` opacity fades, and prevents autoplay.
- Any autoplaying sequence longer than 5 seconds includes a visible `<MotionPauseToggle />` or dedicated Pause/Play button and pauses automatically offscreen.
- `[data-motion="paused"]` on `<html>` halts animations globally while keeping all content legible.
