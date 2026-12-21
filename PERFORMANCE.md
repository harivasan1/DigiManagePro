# Performance & Bundle Budget — DigiManagePro

## Stage 5 Baseline vs After Stages 6–9
| Asset | Stage 5 Baseline | After Stages 6–9 | Budget Limit | Status |
| --- | --- | --- | --- | --- |
| Entry JS (`index-*.js`) | `1.2M` | `1143.9 KB` | `1400 KB` | PASS |
| Largest lazy JS (`BarChart-*.js`) | `424K` | `423.7 KB` | `500 KB` | PASS |
| Total CSS (`index-*.css`) | `70K` | `76 KB` | `110 KB` | PASS |

## CI Performance Budget Check
- Config: `scripts/perf-budget.config.json` (editable limits)
- Runner: `npm run perf:check` (`scripts/check-perf-budget.ts`)
- Default limits:
  - `entryJsMaxKb`: `1400` KB
  - `largestLazyChunkMaxKb`: `500` KB
  - `totalCssMaxKb`: `110` KB

## Optimization Notes
- Zero new runtime dependencies added across Stages 6–9.
- Inline SVG sparklines on Overview KPI cards avoid extra chart bundle overhead.
- Debounced table search (120ms) and route-level lazy chunks keep interactions responsive.
- After running `npm run build`, inspect `dist/assets/` and update the post-Stage-9 numbers below if budgets change.
