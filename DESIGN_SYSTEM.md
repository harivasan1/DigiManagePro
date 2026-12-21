# DigiManagePro Design System

The living preview lives at **`/design-system`** inside the app. This document summarizes the core tokens, contrast targets, components, and rules enforced across DigiManagePro.

## 1. Themes & Scoping
Tokens are defined as CSS custom properties in `src/index.css` (`:root`, `[data-theme="light"]`, `[data-theme="dark"]`) and mapped with Tailwind v4 `@custom-variant dark`.
- **Light theme** is the default for all pages.
- **Dark theme** is scoped via `data-theme={theme}` on the public shell and `/design-system` preview first (Stages 1–8), then rolled out across the workspace shell in Stage 9.
- Theme preference persists in `localStorage` (`dmp_theme_v1`) with `prefers-color-scheme` fallback.

### Color Tokens (WCAG 2.2 AA Targets)
| Role | Light (`[data-theme="light"]`) | Dark (`[data-theme="dark"]`) | CSS Variable |
|---|---|---|---|
| Background | `#F8FAFC` | `#0B1120` | `--dmp-bg` |
| Surface / Card | `#FFFFFF` | `#111827` | `--dmp-surface` |
| Muted Surface | `#F1F5F9` | `#1E293B` | `--dmp-surface-muted` |
| Border | `#E5E7EB` | `#1F2937` | `--dmp-border` |
| Heading Text | `#0F172A` | `#F8FAFC` | `--dmp-text-heading` |
| Body Text | `#334155` | `#CBD5E1` | `--dmp-text-body` |
| Muted Text | `#64748B` | `#94A3B8` | `--dmp-text-muted` |
| Primary Brand | `#4F46E5` (hover `#4338CA`) | `#6366F1` (hover `#818CF8`) | `--dmp-primary` |
| Accent Teal | `#14B8A6` | `#2DD4BF` | `--dmp-accent` |
| Success | `#16A34A` | `#4ADE80` | `--dmp-success` |
| Warning | `#F59E0B` | `#FBBF24` | `--dmp-warning` |
| Error | `#DC2626` | `#F87171` | `--dmp-error` |
| Info | `#2563EB` | `#60A5FA` | `--dmp-info` |

### Fixed Channel Series Colors
Never swap channel colors between charts or tables:
- **Google Ads:** `--dmp-series-google` (`#4F46E5` light / `#818CF8` dark)
- **Meta Ads:** `--dmp-series-meta` (`#14B8A6` light / `#2DD4BF` dark)
- **GA4:** `--dmp-series-ga4` (`#0EA5E9` light / `#38BDF8` dark)

## 2. Typography
- **Font:** `Inter` with system fallbacks (`--font-sans`).
- **Weights:** Maximum 3 weights (`400` Regular, `500` Medium, `600` SemiBold).
- **Numerals:** Always apply `.tabular-nums` (`font-variant-numeric: tabular-nums`) on KPIs, tables, prices, and timestamps.
- **Icons:** `lucide-react` exclusively.

## 3. Spacing, Radius, Z-Index & Breakpoints
- **Grid:** 4 / 8-pt spacing system.
- **Radius:** Cards `12px` (`--radius-card`), controls/inputs/buttons `8px` (`--radius-control`).
- **Z-Index:** base `0`, sticky `30`, overlay `40`, modal `50`, toast `60`.
- **Breakpoints:** `360px` (mobile), `768px` (tablet), `1024px` (laptop), `1440px` (desktop). Mobile touch targets ≥ `44px`.

## 4. Component Inventory (`src/components/ui/`)
- **Actions:** `Button` (variants, sizes, loading, disabled reason)
- **Inputs:** `Input`, `Select`, `MultiSelect`, `DateRangePicker`, `SegmentedControl`, `Switch`, `Checkbox`, `RadioGroup`
- **Feedback & Status:** `Badge`, `FreshnessBadge`, `Tooltip`, `ToastContainer`, `Skeleton`, `EmptyState`, `Avatar`, `PageStateBar`, `PageLoadingState`, `PageErrorState`, `PartialDataBanner`, `PermissionDeniedState`
- **Navigation & Layout:** `Tabs`, `Breadcrumbs`, `Stepper`, `Pagination`, `ThemeToggle`
- **Overlays:** `Modal`, `Drawer`, `Popover`
- **Data Display:** `KpiCard`, `ChartCard`, `DataTable`, `Sparkline`, `KanbanCardPreview`, `CalendarMiniPreview`

## 5. Honest Data & Motion Rules
- Every metric cites definition, source, date range, timezone, currency, and freshness. Ad clicks are never mixed with GA4 sessions; reach is never summed across platforms.
- All AI content carries an `"AI-generated"` label with evidence, caveats, and human approval steps.
- See `MOTION.md` for duration, easing, reduced-motion, and progressive-enhancement rules.
