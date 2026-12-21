# Final Checklist — DigiManagePro (Stages 1–9)

| Stage | Scope | Status | Notes |
| --- | --- | --- | --- |
| Stage 1 | Design tokens, motion system, reveal hook | DONE | Light/dark tokens in `src/index.css` |
| Stage 2 | Public shell, Home hero, sticky nav, mobile CTA | DONE | Skip link, focus trap, no-price Home |
| Stage 3 | Rest of Home page & prerendered SEO HTML | DONE | Single H1, readable without JS |
| Stage 4 | Marketing & Auth pages polish | DONE | Preserved draft legal notices |
| Stage 5 | SEO, GitHub workflows, Vercel config, tests | DONE | 10 public URLs in sitemap |
| Stage 6 | App shell, Overview, Clients, Campaigns, Analytics | DONE | Command palette, sparklines, 3-step builder, `"How is this calculated?"` |
| Stage 7 | Integrations, CRM, Content, AI, Approvals, Automation, Reports | DONE | DEMO-only adapters, PII masking, keyboard approvals, live white-label preview |
| Stage 8 | Billing, Team & Roles, Audit Log, Privacy Center, Settings | DONE | Interactive DEMO team management, safeguards, 12 Settings tabs, GST review note |
| Stage 9 | Dark theme, a11y contrast, perf budget, docs & tests | DONE | No-flash init, WCAG AA math tests, `scripts/check-perf-budget.ts` |

## Unchanged Security & Backend Boundaries
- `firestore.rules`: **Unchanged and NOT deployed.** Plan, status, dates, and audit log writes remain backend-only.
- Live ad/analytics APIs: **Not connected** (all provider flags default to OFF / DEMO).
- Payments: **MOCK provider only** (no real gateway or API keys in frontend).
- AI Copilot: **Local DEMO computations only** (`"AI not configured – demo"`).

## Remaining Non-UI Launch Items
- Replace placeholder pricing in `src/config/plans.ts` before launch.
- Obtain legal counsel review for Privacy Policy, Terms, DPAs, subprocessor list, and GST invoice handling.
- Complete Google Ads, Meta Marketing API, GA4, Search Console, and Business Profile OAuth/app approvals.
- Configure production domain (`VITE_SITE_URL`), Firebase Hosting/Vercel env vars, and real payment gateway webhooks.
- Run `tests/firestore.rules.test.ts` with Java 11+ and Firebase Emulator Suite in CI.
