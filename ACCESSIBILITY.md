# Accessibility Audit — DigiManagePro (WCAG 2.2 AA)

## Theme Modes & No-Flash Initialization
- Supports **Light**, **Dark**, and **System** (default) via `ThemeContext` (`dmp_theme_v1` in `localStorage`).
- Synchronous inline script in `index.html` applies `data-theme` and `.dark` before first paint to prevent light/dark flash.
- Print views and PDF previews (`.dmp-print-light`, `@media print`) always render on clean light surfaces.

## WCAG 2.2 AA Contrast Verification (Text >= 4.5:1)
Verified programmatically by `tests/stage6To9Workspace.test.ts`:

| Token Pair | Foreground | Background | Mode | Target |
| --- | --- | --- | --- | --- |
| Heading on Card Surface | `#0F172A` | `#FFFFFF` | Light | >= 4.5:1 (17.85:1) |
| Body on Card Surface | `#334155` | `#FFFFFF` | Light | >= 4.5:1 (10.35:1) |
| Muted on Card Surface | `#64748B` | `#FFFFFF` | Light | >= 4.5:1 (4.76:1) |
| Heading on Page Background | `#0F172A` | `#F8FAFC` | Light | >= 4.5:1 (17.06:1) |
| Primary Text on Primary Soft | `#4338CA` | `#EEF2FF` | Light | >= 4.5:1 (6.94:1) |
| Accent Text on Accent Soft | `#0F766E` | `#F0FDFA` | Light | >= 4.5:1 (5.20:1) |
| Heading on Card Surface | `#F8FAFC` | `#111827` | Dark | >= 4.5:1 (16.95:1) |
| Body on Card Surface | `#CBD5E1` | `#111827` | Dark | >= 4.5:1 (11.79:1) |
| Muted on Card Surface | `#94A3B8` | `#111827` | Dark | >= 4.5:1 (6.79:1) |
| Heading on Page Background | `#F8FAFC` | `#0B1120` | Dark | >= 4.5:1 (18.21:1) |
| Body on Page Background | `#CBD5E1` | `#0B1120` | Dark | >= 4.5:1 (12.66:1) |
| Primary Text on Card Surface | `#A5B4FC` | `#111827` | Dark | >= 4.5:1 (8.63:1) |
| Accent Text on Card Surface | `#5EEAD4` | `#111827` | Dark | >= 4.5:1 (10.89:1) |

## Keyboard & Focus Guarantees
- **Skip link** targets `<main id="main">`.
- **Command Palette (`Cmd/Ctrl+K`)**: ArrowUp/ArrowDown/Enter/Escape navigation with focus restoration on close.
- **Modals & Drawers**: Save and restore trigger focus on open/close; initial focus moves to close control.
- **Approvals Inbox**: `j`/`k` move, `a` approve, `r` reject (ignored inside editable fields); High-risk approvals require explicit checkbox confirmation.
- **Workspace Shortcuts**: `g` then `o` navigates to Overview; `?` opens the shortcuts dialog.
- **Reduced Motion**: Honors OS `prefers-color-scheme` and `prefers-reduced-motion` plus workspace override in `Settings -> Appearance`.
- **Mobile Navigation**: Minimum 44px touch targets and `env(safe-area-inset-bottom)` padding on bottom nav.
