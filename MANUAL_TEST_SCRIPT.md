# Cross-Browser Manual Test Script — DigiManagePro

Use this checklist before production launch.

## Target Matrix
- Desktop Chrome (latest)
- iPhone Safari (iOS latest)
- Desktop Firefox (latest)
- Desktop Edge (latest)
- Low-end Android Chrome (360px viewport)

## Test Flow
1. **Public Site & SEO**
   - Verify `/` renders immediately with readable H1, no prices, and a "View pricing" link.
   - Verify public light/dark theme toggle persists on reload without flash.
   - Verify legal pages (`/privacy`, `/terms`) display `DRAFT – requires legal review`.
2. **App Shell & Theme**
   - Sign in (or preview workspace) and confirm `<meta name="robots" content="noindex">` on app routes.
   - Open `Settings -> Appearance` and switch Light -> Dark -> System; reload to verify zero flash.
   - Open `Cmd/Ctrl+K`, search for a client, campaign, or lead, navigate with Arrow keys + Enter, then Esc.
   - Press `?` to verify Keyboard Shortcuts modal; press `g` then `o` to return to Overview.
3. **Stage 6 Dashboards**
   - Check Overview KPI sparklines, sortable Client Health table, and Onboarding empty state.
   - Check Campaigns saved views, status filter, density toggle, CSV export, mobile cards, and drawer attribution note.
   - Check Analytics -> Report Builder 3-step flow (`1. Metrics`, `2. Scope & range`, `3. Preview & export`) and PDF Preview light mode + Metric Definitions appendix.
   - Click `"How is this calculated?"` on Client Dashboard KPI tiles.
4. **Stage 7 Workflows**
   - Integrations: toggle plain summary vs raw scopes, click a sync job row to open detail modal, verify provider approval notice.
   - Leads CRM: toggle Kanban/List, filter stage/consent, check PII masking in read-only role, open drawer to see AI-generated summary (demo) and duplicate merge preview.
   - Content Calendar: create a new Draft post with caption char count, drag or edit date in drawer, confirm DEMO publish notice.
   - AI Copilot: click `"Create approval request"`, thumbs up/down feedback persists on reload, Copy insight works.
   - Approvals Inbox: test `j`/`k`/`a`/`r` shortcuts and High-risk confirmation checkbox.
   - Automation: open Create Rule modal to check live plain-language summary + locked `requiresApproval=true` for Execution rules; inspect Run history drawer.
   - Reports Library: edit white-label colors and confirm live preview updates; check `costs:view` gating in Client Portal preview.
5. **Stage 8 Admin**
   - Billing: switch DEMO lifecycle presets (`trial_5`, `past_due_grace`, `expired`, `canceled`), confirm state-matched primary CTA, `syncVolume` row, GST review badge, invoice Download placeholder, and billing contact input.
   - Team & Roles: filter members, verify last Agency Owner cannot be removed/demoted, check masked email without `org:manage`, invite within seat limit.
   - Settings & Privacy: test Audit Log filters + sort + CSV export (writes self-audit entry) + detail drawer, Privacy Center subprocessor list + retention warning, and Danger Zone typed confirmation modal.
6. **Responsive Check (360 / 768 / 1024 / 1440 / 1920 px)**
   - No clipped horizontal overflow; mobile bottom nav uses 44px targets and safe-area padding.
   - Print preview (`window.print()`) stays light-themed even when Dark Mode is enabled.
