# DigiManagePro — Launch Approvals & Verification Checklist

No integration may be labeled **LIVE** or flipped on via feature flag until the corresponding provider approvals, OAuth verification, and Secret Manager wiring below are completed.

> Until completed, all provider feature flags (`VITE_ENABLE_LIVE_GOOGLE_ADS`, `VITE_ENABLE_LIVE_GA4`, `VITE_ENABLE_LIVE_META_ADS`) remain **`false`**, and dashboards display **DEMO** badges with recorded fixtures.

## 1. Google Ads API (`v26`)
- **Important policy change:** Google Ads **developer tokens were sunset on 9 September 2026**. Do **not** implement or send a `developer-token` header.
- **Access level (per Google Cloud project):**
  - [ ] Confirm project access level starts at **Explorer** (for testing/limited daily operations).
  - [ ] Submit upgrade application for **Basic** access (standard agency production reporting).
  - [ ] Apply for **Standard** access if exceeding Basic daily operation quotas.
- **Google OAuth Verification:**
  - [ ] Complete **OAuth Consent Screen — Brand Verification** (domain ownership, privacy policy, terms of service, logo).
  - [ ] Complete **Sensitive / Restricted Scope Verification** for `https://www.googleapis.com/auth/adwords` including demo video showing least-privilege read-only usage.
- **Credentials & Redirects:**
  - [ ] Set `GOOGLE_ADS_CLIENT_ID` in Functions config and store `GOOGLE_ADS_CLIENT_SECRET` in Secret Manager (`firebase functions:secrets:set GOOGLE_ADS_CLIENT_SECRET`).
  - [ ] Register exact OAuth callback URI: `${OAUTH_REDIRECT_BASE_URL}/oauth/callback` (using your real custom domain).

## 2. Google Analytics 4 Data API (`v1beta` — stable production channel)
- Note: Google Analytics Data API v1 exposes its production-ready reporting endpoints (`runReport`, `batchRunReports`) on the `v1beta` REST channel with no breaking changes expected (`v1alpha` is experimental).
- **OAuth Verification:**
  - [ ] Add `https://www.googleapis.com/auth/analytics.readonly` to the verified Google OAuth consent screen.
  - [ ] Verify demo flow shows GA4 Sessions are never equated with ad clicks.
- **Quota Monitoring:**
  - [ ] Confirm `returnPropertyQuota: true` is parsed on every `runReport` job and logged inside `syncJobs`.
  - [ ] Keep concurrency limit at ≤ 3 concurrent requests per property with exponential backoff on `429`, `500`, and `503`.
- **Credentials:**
  - [ ] Set `GA4_CLIENT_ID` in Functions config and store `GA4_CLIENT_SECRET` in Secret Manager (`firebase functions:secrets:set GA4_CLIENT_SECRET`).

## 3. Meta Marketing API (`v27.0`)
- **Status until granted:** UI displays **`Limited access`** badge clearly on Meta cards and source strips.
- **Meta App Review:**
  - [ ] Submit App Review for **`ads_read`** (read-only Insights access) with screencast and test instructions.
  - [ ] Confirm no deprecated reach metrics (`reach_estimated`, `estimated_ad_recallers`, etc.) are requested.
- **Business Verification & Full Access:**
  - [ ] Complete **Meta Business Verification** (legal entity docs, domain verification, 2FA enforced for admins).
  - [ ] Apply to upgrade Marketing API tier from **Limited access** → **Full Access** (Standard Access for `ads_read`).
- **Token Security:**
  - [ ] Store System User or exchanged long-lived tokens exclusively in **Google Cloud Secret Manager** via Cloud Functions.
  - [ ] Set `META_APP_ID` in Functions config and store `META_APP_SECRET` in Secret Manager (`firebase functions:secrets:set META_APP_SECRET`).
  - [ ] Register exact OAuth callback URI: `${OAUTH_REDIRECT_BASE_URL}/oauth/callback`.

## 4. Google Search Console (`v1`) — Later Phase
- [ ] Add `https://www.googleapis.com/auth/webmasters.readonly` to Google OAuth verification.
- [ ] Keep connector disabled / DEMO until Stage 6+ SEO rollout.

## 5. Google Business Profile API (`v1`) — Gated
- [ ] Submit Google Business Profile **API Access Request Form** explaining agency intermediary use case and tenant ownership.
- [ ] Keep connector explicitly marked **"Approval required"** with `0` live QPM until Google approves project access.

## 6. Cloud Infrastructure Pre-Flight (Blaze / User-Owned GCP Project)
- [ ] Enable Secret Manager API, Cloud Scheduler API, and Cloud Tasks API.
- [ ] Grant the Cloud Functions runtime service account `roles/secretmanager.secretAccessor` and `roles/secretmanager.admin` (scoped to `dmp-oauth-*` secrets).
- [ ] Configure `APP_URL` / `OAUTH_REDIRECT_BASE_URL` on Cloud Functions 2nd Gen.
- [ ] Deploy `/functions/` (`firebase deploy --only functions`).
- [ ] Run the Firestore Emulator rules test suite (`tests/firestore.rules.test.ts`) locally with JDK 11+.
