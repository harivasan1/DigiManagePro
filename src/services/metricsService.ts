import { convertFromInr, DEMO_CLIENTS } from './demoDataService';
import {
  deleteReportPresetFromFirestore,
  listOrgDocs,
  resolveVerifiedOrgId,
  saveReportPresetInFirestore,
} from './firestoreRepo';
import type { DataFreshness, DemoClient, SupportedCurrency } from '../types/app';
import type { MetricId } from '../config/metrics';

export type ChannelFilter = 'all' | 'google' | 'meta';
export type ComparisonMode = 'prev_period' | 'prev_month' | 'none';
export type TrendGranularity = 'daily' | 'weekly' | 'monthly';

export interface MetricsQuery {
  startDate: string;
  endDate: string;
  clientId: string; // 'all' or DemoClient['id']
  channel: ChannelFilter;
  comparison: ComparisonMode;
  granularity?: TrendGranularity;
  currency: SupportedCurrency;
}

export interface AgencyClientHealth {
  client: DemoClient;
  health: 'good' | 'warning' | 'critical';
  reason: string;
  spend: number;
  budget: number;
  pacingPct: number;
  crmLeads: number;
  cpl: number;
  roas: number;
  freshness: DataFreshness;
}

export interface AgencyAlertItem {
  id: string;
  severity: 'warning' | 'critical' | 'info';
  title: string;
  clientName: string;
  detail: string;
  timestamp: string;
}

export interface PendingApprovalItem {
  id: string;
  title: string;
  clientName: string;
  type: 'Budget Shift' | 'Campaign Pause' | 'Content Publish';
  requestedBy: string;
  ageLabel: string;
}

export interface SyncStatusItem {
  id: string;
  source: string;
  status: DataFreshness;
  lastSync: string;
  recordsCount: number;
  note: string;
}

export interface AgencyOverviewData {
  totalSpend: number;
  totalBudget: number;
  spendDeltaPct: number;
  totalCrmLeads: number;
  leadsDeltaPct: number;
  totalPlatformConversions: number;
  avgRoas: number;
  roasDeltaPct: number;
  clients: AgencyClientHealth[];
  topClients: AgencyClientHealth[];
  bottomClients: AgencyClientHealth[];
  alerts: AgencyAlertItem[];
  pendingApprovals: PendingApprovalItem[];
  syncStatuses: SyncStatusItem[];
  hasIncompleteData: boolean;
  incompleteNote: string;
  fetchedAt: string;
  daysInRange: number;
}

export interface ClientKpiValue {
  metricId: MetricId;
  value: number;
  prevValue: number;
  changePct: number;
  freshness: DataFreshness;
  attributionWindow?: string;
}

export interface ClientTrendPoint {
  label: string;
  googleSpend: number;
  metaSpend: number;
  linkClicks: number;
  allClicks: number;
  ga4Sessions: number;
  platformConversions: number;
  crmLeads: number;
}

export interface ChannelBreakdownRow {
  channel: 'Google Ads' | 'Meta Ads';
  spend: number;
  impressions: number;
  reachScoped: number; // Strictly scoped to this single platform — NEVER summed
  linkClicks: number;
  allClicks: number;
  ctr: number;
  cpc: number;
  platformConversions: number;
  platformConvValue: number;
  roas: number;
  attributionWindow: string;
  freshness: DataFreshness;
}

export interface ClientDashboardData {
  client: DemoClient;
  timezone: string;
  currency: SupportedCurrency;
  lastUpdated: string;
  freshness: DataFreshness;
  kpis: ClientKpiValue[];
  trend: ClientTrendPoint[];
  channelBreakdown: ChannelBreakdownRow[];
  hasIncompleteData: boolean;
  incompleteNote: string;
  daysInRange: number;
}

export interface CampaignDetailRecord {
  id: string;
  clientId: string;
  clientName: string;
  channel: 'Google Ads' | 'Meta Ads';
  name: string;
  objective: string;
  status: 'Active' | 'Paused' | 'Learning';
  dailyBudget: number;
  spend: number;
  impressions: number;
  reachScoped: number;
  allClicks: number;
  linkClicks: number;
  ctr: number;
  cpc: number;
  platformConversions: number;
  platformConvValue: number;
  roas: number;
  ga4Sessions: number;
  attributionWindow: string;
  freshness: DataFreshness;
  lastUpdated: string;
  subUnitsLabel: string;
  subUnitsCount: number;
  trend: { date: string; spend: number; conversions: number; linkClicks: number }[];
}

export interface Ga4SourceRow {
  id: string;
  source: string;
  medium: string;
  sessions: number;
  activeUsers: number;
  engagedSessions: number;
  engagementRate: number;
  keyEvents: number;
  freshness: DataFreshness;
}

export interface Ga4AnalyticsData {
  sessions: number;
  sessionsChangePct: number;
  activeUsers: number;
  usersChangePct: number;
  engagementRate: number;
  engagementChangePct: number;
  keyEvents: number;
  keyEventsChangePct: number;
  sources: Ga4SourceRow[];
  dailyTrend: { date: string; sessions: number; activeUsers: number; keyEvents: number }[];
  hasIncompleteData: boolean;
  incompleteNote: string;
  lastUpdated: string;
  timezone: string;
}

export interface ReportBuilderRow {
  id: string;
  clientName: string;
  channel: 'Google Ads' | 'Meta Ads';
  freshness: DataFreshness;
  metrics: Record<MetricId, number>;
}

export interface SavedReportPreset {
  id: string;
  name: string;
  metrics: MetricId[];
  channel: ChannelFilter;
  clientId: string;
  startDate: string;
  endDate: string;
  savedAt: string;
}

const SAVED_REPORTS_KEY = 'dmp_demo_saved_reports_v1';

// Deterministic 90-day daily dataset window (2026-09-20 to 2026-12-18)
export const DEMO_DATASET_START = '2026-09-20';
export const DEMO_DATASET_END = '2026-12-18';
export const DEMO_DATASET_DAYS = 90;

interface DailyChannelSlice {
  spendInr: number;
  impressions: number;
  reach: number;
  allClicks: number;
  linkClicks: number;
  platformConv: number;
  platformConvValueInr: number;
  freshness: DataFreshness;
}

interface DailyClientRecord {
  date: string; // YYYY-MM-DD
  dayIndex: number; // 0..89
  google: DailyChannelSlice | null; // null represents a Missing day (never filled with 0)
  meta: DailyChannelSlice | null;
  ga4Sessions: number | null;
  ga4ActiveUsers: number | null;
  ga4EngagedSessions: number | null;
  ga4KeyEvents: number | null;
  ga4Freshness: DataFreshness;
  crmLeads: number;
}

interface ClientProfileSeed {
  monthlyBudgetInr: number;
  dailySpendInr: number;
  googleShare: number;
  impPerInr: number;
  googleCtr: number;
  metaCtr: number;
  convRateGoogle: number;
  convRateMeta: number;
  aovInr: number;
  crmLeadFactor: number;
  ga4SessionRatio: number;
  engagementRate: number;
  primaryFreshness: DataFreshness;
  roasMultiplier: number;
  growthSlope: number;
}

const CLIENT_SEEDS: Record<string, ClientProfileSeed> = {
  cli_kaveri: {
    monthlyBudgetInr: 450000,
    dailySpendInr: 11400,
    googleShare: 0.54,
    impPerInr: 5.4,
    googleCtr: 0.0135,
    metaCtr: 0.0098,
    convRateGoogle: 0.022,
    convRateMeta: 0.015,
    aovInr: 4450,
    crmLeadFactor: 0.72,
    ga4SessionRatio: 0.87,
    engagementRate: 62.4,
    primaryFreshness: 'Fresh',
    roasMultiplier: 1.05,
    growthSlope: 0.0018,
  },
  cli_northstar: {
    monthlyBudgetInr: 1500000,
    dailySpendInr: 37300,
    googleShare: 0.56,
    impPerInr: 3.7,
    googleCtr: 0.0095,
    metaCtr: 0.0068,
    convRateGoogle: 0.011,
    convRateMeta: 0.0085,
    aovInr: 12400,
    crmLeadFactor: 0.65,
    ga4SessionRatio: 0.81,
    engagementRate: 54.8,
    primaryFreshness: 'Delayed',
    roasMultiplier: 0.74,
    growthSlope: -0.0005,
  },
  cli_verve: {
    monthlyBudgetInr: 320000,
    dailySpendInr: 9500,
    googleShare: 0.61,
    impPerInr: 3.5,
    googleCtr: 0.0092,
    metaCtr: 0.0064,
    convRateGoogle: 0.013,
    convRateMeta: 0.0095,
    aovInr: 5200,
    crmLeadFactor: 0.63,
    ga4SessionRatio: 0.82,
    engagementRate: 48.2,
    primaryFreshness: 'Partial',
    roasMultiplier: 0.48,
    growthSlope: -0.0012,
  },
  cli_atelier: {
    monthlyBudgetInr: 1136000,
    dailySpendInr: 26200,
    googleShare: 0.52,
    impPerInr: 4.1,
    googleCtr: 0.0108,
    metaCtr: 0.0074,
    convRateGoogle: 0.019,
    convRateMeta: 0.014,
    aovInr: 7250,
    crmLeadFactor: 0.69,
    ga4SessionRatio: 0.85,
    engagementRate: 66.1,
    primaryFreshness: 'Sampled',
    roasMultiplier: 0.99,
    growthSlope: 0.0014,
  },
  cli_deccan: {
    monthlyBudgetInr: 260000,
    dailySpendInr: 6800,
    googleShare: 0.50,
    impPerInr: 6.1,
    googleCtr: 0.0142,
    metaCtr: 0.0110,
    convRateGoogle: 0.021,
    convRateMeta: 0.016,
    aovInr: 3800,
    crmLeadFactor: 0.74,
    ga4SessionRatio: 0.84,
    engagementRate: 58.6,
    primaryFreshness: 'Fresh',
    roasMultiplier: 1.12,
    growthSlope: 0.0022,
  },
  cli_veranda: {
    monthlyBudgetInr: 520000,
    dailySpendInr: 14600,
    googleShare: 0.58,
    impPerInr: 3.9,
    googleCtr: 0.0088,
    metaCtr: 0.0062,
    convRateGoogle: 0.010,
    convRateMeta: 0.008,
    aovInr: 14800,
    crmLeadFactor: 0.58,
    ga4SessionRatio: 0.79,
    engagementRate: 51.4,
    primaryFreshness: 'Partial',
    roasMultiplier: 0.68,
    growthSlope: 0.0004,
  },
  cli_monsoon: {
    monthlyBudgetInr: 1042000,
    dailySpendInr: 25400,
    googleShare: 0.46,
    impPerInr: 5.0,
    googleCtr: 0.0128,
    metaCtr: 0.0104,
    convRateGoogle: 0.024,
    convRateMeta: 0.018,
    aovInr: 4100,
    crmLeadFactor: 0.76,
    ga4SessionRatio: 0.88,
    engagementRate: 69.3,
    primaryFreshness: 'Fresh',
    roasMultiplier: 1.24,
    growthSlope: 0.0026,
  },
  cli_meridian: {
    monthlyBudgetInr: 1208000,
    dailySpendInr: 36800,
    googleShare: 0.68,
    impPerInr: 2.6,
    googleCtr: 0.0079,
    metaCtr: 0.0052,
    convRateGoogle: 0.008,
    convRateMeta: 0.006,
    aovInr: 19200,
    crmLeadFactor: 0.52,
    ga4SessionRatio: 0.76,
    engagementRate: 46.8,
    primaryFreshness: 'Delayed',
    roasMultiplier: 0.46,
    growthSlope: -0.0009,
  },
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function addDaysIso(baseIso: string, delta: number): string {
  const d = new Date(`${baseIso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });
}

function getIsoWeekLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `Wk ${weekNo}`;
}

function getMonthLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

function buildDailyDataset(): Record<string, DailyClientRecord[]> {
  const map: Record<string, DailyClientRecord[]> = {};
  for (const client of DEMO_CLIENTS) {
    const seed = CLIENT_SEEDS[client.id] ?? CLIENT_SEEDS.cli_kaveri;
    const rows: DailyClientRecord[] = [];
    for (let i = 0; i < DEMO_DATASET_DAYS; i += 1) {
      const date = addDaysIso(DEMO_DATASET_START, i);
      const dt = new Date(`${date}T00:00:00Z`);
      const dow = dt.getUTCDay(); // 0=Sun, 6=Sat
      const isWeekend = dow === 0 || dow === 6;
      const noise = ((hashSeed(`${client.id}:${date}`) % 1000) / 1000 - 0.5) * 0.24; // -0.12..+0.12
      const weekendMult = client.id === 'cli_meridian' ? (isWeekend ? 0.52 : 1.12) : isWeekend ? 0.86 : 1.04;
      const trendMult = 1 + (i - 45) * seed.growthSlope;
      const dayMult = Math.max(0.45, weekendMult * trendMult * (1 + noise));

      const totalDaySpend = seed.dailySpendInr * dayMult;
      const gSpend = Math.round(totalDaySpend * seed.googleShare);
      const mSpend = Math.round(totalDaySpend * (1 - seed.googleShare));

      // Inject realistic delayed, partial, sampled, and occasional missing data days
      const isRecent2Days = i >= DEMO_DATASET_DAYS - 2;
      const isDelayedMeta =
        (client.id === 'cli_northstar' && isRecent2Days) ||
        (client.id === 'cli_meridian' && i >= DEMO_DATASET_DAYS - 3) ||
        (client.id === 'cli_kaveri' && i === DEMO_DATASET_DAYS - 1);
      const isMissingMetaDay = client.id === 'cli_northstar' && i === DEMO_DATASET_DAYS - 4;
      const isPartialGoogleDay =
        (client.id === 'cli_verve' && i >= DEMO_DATASET_DAYS - 3) ||
        (client.id === 'cli_veranda' && i === DEMO_DATASET_DAYS - 1);
      const isGa4Delayed = i === DEMO_DATASET_DAYS - 1;
      const isGa4Sampled = client.id === 'cli_atelier' && i % 5 === 0;
      const isGa4Partial = client.id === 'cli_verve' && i >= DEMO_DATASET_DAYS - 4;

      const gImp = Math.round(gSpend * seed.impPerInr * 0.85);
      const gLink = Math.max(10, Math.round(gImp * seed.googleCtr));
      const gAll = Math.round(gLink * 1.24);
      const gConv = Math.max(1, Math.round(gLink * seed.convRateGoogle));
      const gConvVal = Math.round(gConv * seed.aovInr * seed.roasMultiplier * 1.08);

      const mImp = Math.round(mSpend * seed.impPerInr * 1.18);
      const mLink = Math.max(10, Math.round(mImp * seed.metaCtr));
      const mAll = Math.round(mLink * 1.42);
      const mConv = Math.max(1, Math.round(mLink * seed.convRateMeta));
      const mConvVal = Math.round(mConv * seed.aovInr * seed.roasMultiplier * 0.92);

      const google: DailyChannelSlice = {
        spendInr: gSpend,
        impressions: gImp,
        reach: Math.round(gImp * 0.34),
        allClicks: gAll,
        linkClicks: gLink,
        platformConv: gConv,
        platformConvValueInr: gConvVal,
        freshness: isPartialGoogleDay ? 'Partial' : 'Fresh',
      };

      const meta: DailyChannelSlice | null = isMissingMetaDay
        ? null
        : {
            spendInr: mSpend,
            impressions: mImp,
            reach: Math.round(mImp * 0.38),
            allClicks: mAll,
            linkClicks: mLink,
            platformConv: mConv,
            platformConvValueInr: mConvVal,
            freshness: isDelayedMeta ? 'Delayed' : client.id === 'cli_atelier' ? 'Sampled' : 'Fresh',
          };

      const totalClicksForGa4 = gLink + (meta ? meta.linkClicks : 0);
      const ga4Freshness: DataFreshness = isGa4Partial
        ? 'Partial'
        : isGa4Delayed
        ? 'Delayed'
        : isGa4Sampled
        ? 'Sampled'
        : 'Fresh';

      const ga4Sessions = isGa4Partial
        ? Math.round(totalClicksForGa4 * seed.ga4SessionRatio * 0.72)
        : Math.round(totalClicksForGa4 * seed.ga4SessionRatio);
      const ga4ActiveUsers = Math.round(ga4Sessions * 0.78);
      const ga4EngagedSessions = Math.round(ga4Sessions * (seed.engagementRate / 100));
      const ga4KeyEvents = Math.max(
        1,
        Math.round((gConv + (meta ? meta.platformConv : 0)) * (isGa4Partial ? 0.65 : 0.85))
      );
      const crmLeads = Math.max(1, Math.round((gConv + (meta ? meta.platformConv : 0)) * seed.crmLeadFactor));

      rows.push({
        date,
        dayIndex: i,
        google,
        meta,
        ga4Sessions,
        ga4ActiveUsers,
        ga4EngagedSessions,
        ga4KeyEvents,
        ga4Freshness,
        crmLeads,
      });
    }
    map[client.id] = rows;
  }
  return map;
}

const DAILY_DEMO_DATASET = buildDailyDataset();

function simulateLatency(ms = 140): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') {
      window.setTimeout(resolve, ms);
    } else {
      setTimeout(resolve, ms);
    }
  });
}

function getDaysBetween(startDate: string, endDate: string): number {
  const s = Date.parse(startDate);
  const e = Date.parse(endDate);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 30;
  return Math.max(1, Math.min(366, Math.round((e - s) / 86_400_000) + 1));
}

function sliceClientRows(clientId: string, startDate: string, endDate: string): DailyClientRecord[] {
  const all = DAILY_DEMO_DATASET[clientId] ?? DAILY_DEMO_DATASET.cli_kaveri;
  const filtered = all.filter((r) => r.date >= startDate && r.date <= endDate);
  return filtered.length > 0 ? filtered : all.slice(-Math.min(30, all.length));
}

function slicePreviousRows(
  clientId: string,
  startDate: string,
  endDate: string,
  comparison: ComparisonMode
): DailyClientRecord[] {
  if (comparison === 'none') return [];
  const days = getDaysBetween(startDate, endDate);
  const shift = comparison === 'prev_month' ? 30 : days;
  const prevStart = addDaysIso(startDate, -shift);
  const prevEnd = addDaysIso(endDate, -shift);
  const all = DAILY_DEMO_DATASET[clientId] ?? DAILY_DEMO_DATASET.cli_kaveri;
  const filtered = all.filter((r) => r.date >= prevStart && r.date <= prevEnd);
  return filtered.length > 0 ? filtered : all.slice(0, Math.min(days, all.length));
}

function sumChannelRows(rows: DailyClientRecord[], channel: ChannelFilter) {
  let spendInr = 0;
  let impressions = 0;
  let googleReach = 0;
  let metaReach = 0;
  let allClicks = 0;
  let linkClicks = 0;
  let platformConv = 0;
  let platformConvValueInr = 0;
  let crmLeads = 0;
  let ga4Sessions = 0;
  let ga4ActiveUsers = 0;
  let ga4EngagedSessions = 0;
  let ga4KeyEvents = 0;
  let missingDays = 0;
  let delayedDays = 0;
  let partialDays = 0;
  let sampledDays = 0;

  let gSpendInr = 0;
  let gImp = 0;
  let gLink = 0;
  let gAll = 0;
  let gConv = 0;
  let gConvValInr = 0;

  let mSpendInr = 0;
  let mImp = 0;
  let mLink = 0;
  let mAll = 0;
  let mConv = 0;
  let mConvValInr = 0;

  for (const r of rows) {
    const includeG = channel === 'all' || channel === 'google';
    const includeM = channel === 'all' || channel === 'meta';
    if (includeG) {
      if (!r.google) {
        missingDays += 1;
      } else {
        gSpendInr += r.google.spendInr;
        gImp += r.google.impressions;
        googleReach += r.google.reach;
        gAll += r.google.allClicks;
        gLink += r.google.linkClicks;
        gConv += r.google.platformConv;
        gConvValInr += r.google.platformConvValueInr;
        if (r.google.freshness === 'Delayed') delayedDays += 1;
        if (r.google.freshness === 'Partial') partialDays += 1;
        if (r.google.freshness === 'Sampled') sampledDays += 1;
      }
    }
    if (includeM) {
      if (!r.meta) {
        missingDays += 1;
      } else {
        mSpendInr += r.meta.spendInr;
        mImp += r.meta.impressions;
        metaReach += r.meta.reach;
        mAll += r.meta.allClicks;
        mLink += r.meta.linkClicks;
        mConv += r.meta.platformConv;
        mConvValInr += r.meta.platformConvValueInr;
        if (r.meta.freshness === 'Delayed') delayedDays += 1;
        if (r.meta.freshness === 'Partial') partialDays += 1;
        if (r.meta.freshness === 'Sampled') sampledDays += 1;
      }
    }
    crmLeads += r.crmLeads;
    if (r.ga4Sessions !== null) ga4Sessions += r.ga4Sessions;
    if (r.ga4ActiveUsers !== null) ga4ActiveUsers += r.ga4ActiveUsers;
    if (r.ga4EngagedSessions !== null) ga4EngagedSessions += r.ga4EngagedSessions;
    if (r.ga4KeyEvents !== null) ga4KeyEvents += r.ga4KeyEvents;
    if (r.ga4Freshness === 'Delayed') delayedDays += 1;
    if (r.ga4Freshness === 'Partial') partialDays += 1;
    if (r.ga4Freshness === 'Sampled') sampledDays += 1;
  }

  spendInr = gSpendInr + mSpendInr;
  impressions = gImp + mImp;
  allClicks = gAll + mAll;
  linkClicks = gLink + mLink;
  platformConv = gConv + mConv;
  platformConvValueInr = gConvValInr + mConvValInr;

  const overallFreshness: DataFreshness =
    missingDays > 0
      ? 'Missing'
      : partialDays > 0
      ? 'Partial'
      : delayedDays > 0
      ? 'Delayed'
      : sampledDays > 0
      ? 'Sampled'
      : 'Fresh';

  return {
    spendInr,
    impressions,
    googleReach: Math.round(googleReach * 0.42), // approximate deduplicated window reach
    metaReach: Math.round(metaReach * 0.39),
    allClicks,
    linkClicks,
    platformConv,
    platformConvValueInr,
    crmLeads,
    ga4Sessions,
    ga4ActiveUsers,
    ga4EngagedSessions,
    ga4KeyEvents,
    missingDays,
    delayedDays,
    partialDays,
    sampledDays,
    overallFreshness,
    g: { spendInr: gSpendInr, impressions: gImp, linkClicks: gLink, allClicks: gAll, conv: gConv, convValInr: gConvValInr },
    m: { spendInr: mSpendInr, impressions: mImp, linkClicks: mLink, allClicks: mAll, conv: mConv, convValInr: mConvValInr },
  };
}

function pctChange(curr: number, prev: number): number {
  if (prev <= 0) return 0;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

export async function fetchAgencyOverview(query: MetricsQuery): Promise<AgencyOverviewData> {
  await simulateLatency(160);
  const days = getDaysBetween(query.startDate, query.endDate);
  const targetClients =
    query.clientId === 'all'
      ? DEMO_CLIENTS
      : DEMO_CLIENTS.filter((c) => c.id === query.clientId);

  let totalSpendInr = 0;
  let totalConvValInr = 0;
  let prevTotalSpendInr = 0;
  let prevTotalLeads = 0;
  let prevTotalConvValInr = 0;
  let totalMissingDays = 0;
  let totalDelayedDays = 0;
  let totalPartialDays = 0;

  const alerts: AgencyAlertItem[] = [];

  const clientHealthList: AgencyClientHealth[] = targetClients.map((client) => {
    const seed = CLIENT_SEEDS[client.id] ?? CLIENT_SEEDS.cli_kaveri;
    const rows = sliceClientRows(client.id, query.startDate, query.endDate);
    const prevRows = slicePreviousRows(client.id, query.startDate, query.endDate, query.comparison);
    const agg = sumChannelRows(rows, query.channel);
    const prevAgg = sumChannelRows(prevRows, query.channel);

    totalSpendInr += agg.spendInr;
    totalConvValInr += agg.platformConvValueInr;
    prevTotalSpendInr += prevAgg.spendInr;
    prevTotalLeads += prevAgg.crmLeads;
    prevTotalConvValInr += prevAgg.platformConvValueInr;
    totalMissingDays += agg.missingDays;
    totalDelayedDays += agg.delayedDays;
    totalPartialDays += agg.partialDays;

    const spend = convertFromInr(agg.spendInr, query.currency);
    const budgetInr = Math.round(seed.monthlyBudgetInr * (days / 30));
    const budget = Math.max(1, convertFromInr(budgetInr, query.currency));
    const pacingPct = Math.min(135, Math.round((spend / budget) * 100));
    const crmLeads = agg.crmLeads;
    const convValue = convertFromInr(agg.platformConvValueInr, query.currency);
    const roas = spend > 0 ? convValue / spend : 0;

    let health: 'good' | 'warning' | 'critical' = 'good';
    let reason = `Pacing at ${pacingPct}% with ${roas.toFixed(1)}x platform ROAS and fresh sync.`;

    const criticalMissingWithHighPacing = agg.missingDays > 0 && pacingPct >= 80;
    if (roas < 2.2 || pacingPct >= 90 || criticalMissingWithHighPacing) {
      health = 'critical';
      reason =
        roas < 2.2
          ? `ROAS dropped to ${roas.toFixed(1)}x with ${pacingPct}% budget pacing and ${agg.overallFreshness.toLowerCase()} data.`
          : pacingPct >= 90
          ? `Budget pacing reached ${pacingPct}% of period allocation.`
          : `${agg.missingDays} missing data day(s) while pacing reached ${pacingPct}%.`;
      alerts.push({
        id: `al_${client.id}_crit`,
        severity: 'critical',
        title:
          roas < 2.2
            ? `Low ROAS (${roas.toFixed(1)}x)`
            : pacingPct >= 90
            ? `High budget pacing (${pacingPct}%)`
            : `Missing data (${pacingPct}% pacing)`,
        clientName: client.name,
        detail: reason,
        timestamp: '14m ago',
      });
    } else if (pacingPct >= 80 || agg.missingDays > 0 || agg.delayedDays > 0 || agg.partialDays > 0) {
      health = 'warning';
      const issue =
        agg.missingDays > 0
          ? `${agg.missingDays} missing Meta day(s) awaiting backfill`
          : agg.delayedDays > 0
          ? 'connector sync delayed on recent days'
          : agg.partialDays > 0
          ? 'partial GA4/channel rows in window'
          : `pacing at ${pacingPct}% of budget`;
      reason = `Watch: ${issue}; platform ROAS at ${roas.toFixed(1)}x.`;
      alerts.push({
        id: `al_${client.id}_warn`,
        severity: 'warning',
        title: agg.missingDays > 0 ? 'Missing data day detected' : agg.delayedDays > 0 ? 'Sync delay detected' : `Pacing watch (${pacingPct}%)`,
        clientName: client.name,
        detail: reason,
        timestamp: '2h ago',
      });
    }

    return {
      client,
      health,
      reason,
      spend,
      budget,
      pacingPct,
      crmLeads,
      cpl: crmLeads > 0 ? spend / crmLeads : 0,
      roas,
      freshness: agg.overallFreshness,
    };
  });

  if (alerts.length < 3 && targetClients.some((c) => c.id === 'cli_atelier')) {
    alerts.push({
      id: 'al_atelier_info',
      severity: 'info',
      title: 'GA4 sampling detected on long window',
      clientName: 'Atelier Lumina',
      detail: 'High-cardinality channel rows include sampled GA4 DEMO snapshots.',
      timestamp: '5h ago',
    });
  }

  const totalSpend = clientHealthList.reduce((s, c) => s + c.spend, 0);
  const totalBudget = clientHealthList.reduce((s, c) => s + c.budget, 0);
  const totalCrmLeads = clientHealthList.reduce((s, c) => s + c.crmLeads, 0);
  const totalPlatformConversions = targetClients.reduce((s, c) => {
    const agg = sumChannelRows(sliceClientRows(c.id, query.startDate, query.endDate), query.channel);
    return s + agg.platformConv;
  }, 0);

  // Spend-weighted blended ROAS so current and prior windows use the exact same basis.
  const avgRoas = totalSpendInr > 0 ? totalConvValInr / totalSpendInr : 0;
  const prevAvgRoas = prevTotalSpendInr > 0 ? prevTotalConvValInr / prevTotalSpendInr : avgRoas;

  const sortedByRoas = [...clientHealthList].sort((a, b) => b.roas - a.roas);
  const hasIncompleteData = totalMissingDays > 0 || totalDelayedDays > 0 || totalPartialDays > 0;

  return {
    totalSpend,
    totalBudget,
    spendDeltaPct: pctChange(totalSpend, convertFromInr(prevTotalSpendInr, query.currency)),
    totalCrmLeads,
    leadsDeltaPct: pctChange(totalCrmLeads, prevTotalLeads),
    totalPlatformConversions,
    avgRoas: Number(avgRoas.toFixed(2)),
    roasDeltaPct: pctChange(avgRoas, prevAvgRoas),
    clients: clientHealthList,
    topClients: sortedByRoas.slice(0, 3),
    bottomClients: [...sortedByRoas].reverse().slice(0, 3),
    alerts: alerts.slice(0, 6),
    pendingApprovals: [
      {
        id: 'ap_1',
        title: 'Shift 15% budget from Reels to Search Brand',
        clientName: 'Kaveri Botanics',
        type: 'Budget Shift',
        requestedBy: 'Rohan Mehta',
        ageLabel: '3h ago',
      },
      {
        id: 'ap_2',
        title: 'Pause Diagnostics Broad Match ad group',
        clientName: 'Verve Health Clinics',
        type: 'Campaign Pause',
        requestedBy: 'Divya Krishnan',
        ageLabel: '6h ago',
      },
      {
        id: 'ap_3',
        title: 'Approve Festive Skincare carousel copy',
        clientName: 'Kaveri Botanics',
        type: 'Content Publish',
        requestedBy: 'Neha Kapoor',
        ageLabel: '1d ago',
      },
    ],
    syncStatuses: [
      {
        id: 'sy_1',
        source: 'Google Ads (DEMO adapter)',
        status: totalPartialDays > 0 ? 'Partial' : 'Fresh',
        lastSync: '18 Dec, 21:45 IST',
        recordsCount: targetClients.length * days,
        note: 'v26 mock snapshot across active accounts',
      },
      {
        id: 'sy_2',
        source: 'Meta Ads (DEMO adapter)',
        status: totalMissingDays > 0 ? 'Missing' : totalDelayedDays > 0 ? 'Delayed' : 'Sampled',
        lastSync: '18 Dec, 03:40 IST',
        recordsCount: Math.max(1, targetClients.length * days - totalMissingDays),
        note: totalMissingDays > 0 ? `${totalMissingDays} missing day(s) preserved as gaps` : 'v27.0 Limited access DEMO tier',
      },
      {
        id: 'sy_3',
        source: 'GA4 Data API (DEMO adapter)',
        status: 'Delayed',
        lastSync: '18 Dec, 18:10 IST',
        recordsCount: targetClients.length * days * 5,
        note: 'v1beta standard 24–48h processing lag',
      },
      {
        id: 'sy_4',
        source: 'DigiManagePro CRM (DEMO)',
        status: 'Partial',
        lastSync: '18 Dec, 21:50 IST',
        recordsCount: totalCrmLeads,
        note: '3 leads awaiting opt-in verification',
      },
    ],
    hasIncompleteData,
    incompleteNote:
      `Aggregated across ${targetClients.length} clients and ${days} days of DEMO data. Includes ${totalDelayedDays} delayed, ${totalPartialDays} partial, and ${totalMissingDays} missing day entries. Missing days are never replaced with zeros.`,
    fetchedAt: '18 Dec 2026, 22:05 IST',
    daysInRange: days,
  };
}

export async function fetchClientDashboard(query: MetricsQuery): Promise<ClientDashboardData> {
  await simulateLatency(160);
  const client = DEMO_CLIENTS.find((c) => c.id === query.clientId) ?? DEMO_CLIENTS[0];
  const rows = sliceClientRows(client.id, query.startDate, query.endDate);
  const prevRows = slicePreviousRows(client.id, query.startDate, query.endDate, query.comparison);
  const days = rows.length;

  const agg = sumChannelRows(rows, query.channel);
  const prevAgg = sumChannelRows(prevRows, query.channel);

  const spend = convertFromInr(agg.spendInr, query.currency);
  const prevSpend = convertFromInr(prevAgg.spendInr, query.currency);
  const convVal = convertFromInr(agg.platformConvValueInr, query.currency);
  const prevConvVal = convertFromInr(prevAgg.platformConvValueInr, query.currency);

  const ctr = agg.impressions > 0 ? (agg.linkClicks / agg.impressions) * 100 : 0;
  const prevCtr = prevAgg.impressions > 0 ? (prevAgg.linkClicks / prevAgg.impressions) * 100 : 0;
  const cpc = agg.linkClicks > 0 ? spend / agg.linkClicks : 0;
  const prevCpc = prevAgg.linkClicks > 0 ? prevSpend / prevAgg.linkClicks : 0;
  const cpa = agg.platformConv > 0 ? spend / agg.platformConv : 0;
  const prevCpa = prevAgg.platformConv > 0 ? prevSpend / prevAgg.platformConv : 0;
  const cpl = agg.crmLeads > 0 ? spend / agg.crmLeads : 0;
  const prevCpl = prevAgg.crmLeads > 0 ? prevSpend / prevAgg.crmLeads : 0;
  const roas = spend > 0 ? convVal / spend : 0;
  const prevRoas = prevSpend > 0 ? prevConvVal / prevSpend : 0;

  const kpis: ClientKpiValue[] = [
    { metricId: 'spend', value: spend, prevValue: prevSpend, changePct: pctChange(spend, prevSpend), freshness: agg.overallFreshness },
    { metricId: 'impressions', value: agg.impressions, prevValue: prevAgg.impressions, changePct: pctChange(agg.impressions, prevAgg.impressions), freshness: 'Fresh' },
    { metricId: 'linkClicks', value: agg.linkClicks, prevValue: prevAgg.linkClicks, changePct: pctChange(agg.linkClicks, prevAgg.linkClicks), freshness: 'Fresh' },
    { metricId: 'allClicks', value: agg.allClicks, prevValue: prevAgg.allClicks, changePct: pctChange(agg.allClicks, prevAgg.allClicks), freshness: 'Fresh' },
    { metricId: 'ctr', value: ctr, prevValue: prevCtr, changePct: pctChange(ctr, prevCtr), freshness: 'Fresh' },
    { metricId: 'cpc', value: cpc, prevValue: prevCpc, changePct: pctChange(cpc, prevCpc), freshness: agg.overallFreshness },
    { metricId: 'crmLeads', value: agg.crmLeads, prevValue: prevAgg.crmLeads, changePct: pctChange(agg.crmLeads, prevAgg.crmLeads), freshness: 'Partial' },
    { metricId: 'cpl', value: cpl, prevValue: prevCpl, changePct: pctChange(cpl, prevCpl), freshness: 'Partial' },
    { metricId: 'cpa', value: cpa, prevValue: prevCpa, changePct: pctChange(cpa, prevCpa), freshness: agg.overallFreshness },
    { metricId: 'roas', value: roas, prevValue: prevRoas, changePct: pctChange(roas, prevRoas), freshness: agg.overallFreshness, attributionWindow: 'Google 30d · Meta 7d/1d' },
    { metricId: 'sessions', value: agg.ga4Sessions, prevValue: prevAgg.ga4Sessions, changePct: pctChange(agg.ga4Sessions, prevAgg.ga4Sessions), freshness: 'Delayed' },
  ];

  // Keep Google and Meta reach strictly separate — never summed
  if (query.channel === 'all' || query.channel === 'google') {
    kpis.push({ metricId: 'reachGoogle', value: agg.googleReach, prevValue: prevAgg.googleReach, changePct: pctChange(agg.googleReach, prevAgg.googleReach), freshness: 'Fresh' });
  }
  if (query.channel === 'all' || query.channel === 'meta') {
    kpis.push({ metricId: 'reachMeta', value: agg.metaReach, prevValue: prevAgg.metaReach, changePct: pctChange(agg.metaReach, prevAgg.metaReach), freshness: 'Sampled' });
  }

  // Group real 90-day rows by requested granularity
  const gran: TrendGranularity = query.granularity ?? 'daily';
  const buckets = new Map<string, ClientTrendPoint>();
  const sourceRows = gran === 'daily' && rows.length > 31 ? rows.slice(-31) : rows;
  for (const r of sourceRows) {
    const key =
      gran === 'weekly'
        ? getIsoWeekLabel(r.date)
        : gran === 'monthly'
        ? getMonthLabel(r.date)
        : formatShortDate(r.date);
    const cur = buckets.get(key) ?? {
      label: key,
      googleSpend: 0,
      metaSpend: 0,
      linkClicks: 0,
      allClicks: 0,
      ga4Sessions: 0,
      platformConversions: 0,
      crmLeads: 0,
    };
    if (query.channel !== 'meta' && r.google) {
      cur.googleSpend += convertFromInr(r.google.spendInr, query.currency);
      cur.linkClicks += r.google.linkClicks;
      cur.allClicks += r.google.allClicks;
      cur.platformConversions += r.google.platformConv;
    }
    if (query.channel !== 'google' && r.meta) {
      cur.metaSpend += convertFromInr(r.meta.spendInr, query.currency);
      cur.linkClicks += r.meta.linkClicks;
      cur.allClicks += r.meta.allClicks;
      cur.platformConversions += r.meta.platformConv;
    }
    if (r.ga4Sessions !== null) cur.ga4Sessions += r.ga4Sessions;
    cur.crmLeads += r.crmLeads;
    buckets.set(key, cur);
  }
  const trend = Array.from(buckets.values());

  const channelBreakdown: ChannelBreakdownRow[] = [];
  if (query.channel === 'all' || query.channel === 'google') {
    const gSpend = convertFromInr(agg.g.spendInr, query.currency);
    const gConvVal = convertFromInr(agg.g.convValInr, query.currency);
    channelBreakdown.push({
      channel: 'Google Ads',
      spend: gSpend,
      impressions: agg.g.impressions,
      reachScoped: agg.googleReach,
      linkClicks: agg.g.linkClicks,
      allClicks: agg.g.allClicks,
      ctr: agg.g.impressions > 0 ? (agg.g.linkClicks / agg.g.impressions) * 100 : 0,
      cpc: agg.g.linkClicks > 0 ? gSpend / agg.g.linkClicks : 0,
      platformConversions: agg.g.conv,
      platformConvValue: gConvVal,
      roas: gSpend > 0 ? gConvVal / gSpend : 0,
      attributionWindow: '30d click · Data-driven',
      freshness: agg.partialDays > 0 ? 'Partial' : 'Fresh',
    });
  }
  if (query.channel === 'all' || query.channel === 'meta') {
    const mSpend = convertFromInr(agg.m.spendInr, query.currency);
    const mConvVal = convertFromInr(agg.m.convValInr, query.currency);
    channelBreakdown.push({
      channel: 'Meta Ads',
      spend: mSpend,
      impressions: agg.m.impressions,
      reachScoped: agg.metaReach,
      linkClicks: agg.m.linkClicks,
      allClicks: agg.m.allClicks,
      ctr: agg.m.impressions > 0 ? (agg.m.linkClicks / agg.m.impressions) * 100 : 0,
      cpc: agg.m.linkClicks > 0 ? mSpend / agg.m.linkClicks : 0,
      platformConversions: agg.m.conv,
      platformConvValue: mConvVal,
      roas: mSpend > 0 ? mConvVal / mSpend : 0,
      attributionWindow: '7d click / 1d view',
      freshness: agg.missingDays > 0 ? 'Missing' : agg.delayedDays > 0 ? 'Delayed' : 'Sampled',
    });
  }

  return {
    client,
    timezone: client.timezone,
    currency: query.currency,
    lastUpdated: client.lastUpdated,
    freshness: agg.overallFreshness,
    kpis,
    trend,
    channelBreakdown,
    hasIncompleteData: agg.missingDays > 0 || agg.delayedDays > 0 || agg.partialDays > 0 || agg.sampledDays > 0,
    incompleteNote:
      agg.missingDays > 0
        ? `Includes ${agg.missingDays} missing Meta day(s) preserved as gaps (never zero-filled), plus standard GA4 24–48h lag.`
        : 'GA4 sessions carry a 24–48h processing delay. Meta reach and channel breakdowns may include sampled rows. Platform conversions and CRM leads are reported separately.',
    daysInRange: days,
  };
}

interface CampaignSeed {
  id: string;
  clientId: string;
  channel: 'Google Ads' | 'Meta Ads';
  name: string;
  objective: string;
  status: 'Active' | 'Paused' | 'Learning';
  shareOfChannel: number;
  dailyBudgetInr: number;
  subLabel: string;
  subCount: number;
  window: string;
  roasBias: number;
}

const CAMPAIGN_SEEDS: CampaignSeed[] = [
  // Kaveri Botanics (3)
  { id: 'cmp_kav_g1', clientId: 'cli_kaveri', channel: 'Google Ads', name: 'Search — Brand & High Intent', objective: 'Conversions', status: 'Active', shareOfChannel: 0.62, dailyBudgetInr: 4500, subLabel: 'Ad Groups', subCount: 6, window: '30d click · Data-driven', roasBias: 1.25 },
  { id: 'cmp_kav_g2', clientId: 'cli_kaveri', channel: 'Google Ads', name: 'PMax — Botanical Serums', objective: 'Sales', status: 'Active', shareOfChannel: 0.38, dailyBudgetInr: 2800, subLabel: 'Asset Groups', subCount: 4, window: '30d click · Data-driven', roasBias: 0.94 },
  { id: 'cmp_kav_m1', clientId: 'cli_kaveri', channel: 'Meta Ads', name: 'Advantage+ Catalog Retargeting', objective: 'Sales', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 5200, subLabel: 'Ad Sets', subCount: 4, window: '7d click / 1d view', roasBias: 1.0 },
  // Northstar Mobility (3)
  { id: 'cmp_nst_g1', clientId: 'cli_northstar', channel: 'Google Ads', name: 'Search — EV Test Drive Cities', objective: 'Leads', status: 'Active', shareOfChannel: 0.65, dailyBudgetInr: 15000, subLabel: 'Ad Groups', subCount: 7, window: '30d click · Data-driven', roasBias: 1.12 },
  { id: 'cmp_nst_g2', clientId: 'cli_northstar', channel: 'Google Ads', name: 'YouTube — Range & Charging Myths', objective: 'Consideration', status: 'Learning', shareOfChannel: 0.35, dailyBudgetInr: 8200, subLabel: 'Ad Groups', subCount: 3, window: '30d click · Data-driven', roasBias: 0.78 },
  { id: 'cmp_nst_m1', clientId: 'cli_northstar', channel: 'Meta Ads', name: 'Meta Lead Gen — Test Drive Forms', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 17000, subLabel: 'Ad Sets', subCount: 5, window: '7d click / 1d view', roasBias: 0.96 },
  // Verve Health Clinics (2)
  { id: 'cmp_vrv_g1', clientId: 'cli_verve', channel: 'Google Ads', name: 'Search — Diagnostics City Terms', objective: 'Leads', status: 'Paused', shareOfChannel: 1.0, dailyBudgetInr: 6200, subLabel: 'Ad Groups', subCount: 5, window: '30d click · Last click', roasBias: 0.92 },
  { id: 'cmp_vrv_m1', clientId: 'cli_verve', channel: 'Meta Ads', name: 'Meta Reels — Preventive Checkups', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 4100, subLabel: 'Ad Sets', subCount: 4, window: '7d click / 1d view', roasBias: 0.85 },
  // Atelier Lumina (3)
  { id: 'cmp_atl_g1', clientId: 'cli_atelier', channel: 'Google Ads', name: 'PMax — Festive Gift Sets', objective: 'Sales', status: 'Learning', shareOfChannel: 0.58, dailyBudgetInr: 9200, subLabel: 'Asset Groups', subCount: 4, window: '30d click · Data-driven', roasBias: 1.1 },
  { id: 'cmp_atl_g2', clientId: 'cli_atelier', channel: 'Google Ads', name: 'Shopping — Designer Lighting', objective: 'Sales', status: 'Active', shareOfChannel: 0.42, dailyBudgetInr: 6400, subLabel: 'Ad Groups', subCount: 5, window: '30d click · Data-driven', roasBias: 0.95 },
  { id: 'cmp_atl_m1', clientId: 'cli_atelier', channel: 'Meta Ads', name: 'Instagram Carousel — Interior Lookbook', objective: 'Sales', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 12800, subLabel: 'Ad Sets', subCount: 4, window: '7d click / 1d view', roasBias: 1.04 },
  // Deccan Fit Studio (2)
  { id: 'cmp_dec_g1', clientId: 'cli_deccan', channel: 'Google Ads', name: 'Search — Local Studio Trials', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 3900, subLabel: 'Ad Groups', subCount: 4, window: '30d click · Data-driven', roasBias: 1.15 },
  { id: 'cmp_dec_m1', clientId: 'cli_deccan', channel: 'Meta Ads', name: 'Meta Reels — 7-Day Pass Offer', objective: 'Traffic & Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 3700, subLabel: 'Ad Sets', subCount: 3, window: '7d click / 1d view', roasBias: 0.94 },
  // Veranda Homes (2)
  { id: 'cmp_vnd_g1', clientId: 'cli_veranda', channel: 'Google Ads', name: 'Search — Modular Kitchens & Villas', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 9100, subLabel: 'Ad Groups', subCount: 6, window: '30d click · Data-driven', roasBias: 1.08 },
  { id: 'cmp_vnd_m1', clientId: 'cli_veranda', channel: 'Meta Ads', name: 'Meta Lead Forms — 3BHK Walkthrough', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 6800, subLabel: 'Ad Sets', subCount: 4, window: '7d click / 1d view', roasBias: 0.88 },
  // Monsoon Coffee Roasters (3)
  { id: 'cmp_mon_g1', clientId: 'cli_monsoon', channel: 'Google Ads', name: 'Search — Single Origin Subscriptions', objective: 'Sales', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 12200, subLabel: 'Ad Groups', subCount: 5, window: '30d click · Data-driven', roasBias: 1.18 },
  { id: 'cmp_mon_m1', clientId: 'cli_monsoon', channel: 'Meta Ads', name: 'Advantage+ Shopping — Gift Tins', objective: 'Sales', status: 'Active', shareOfChannel: 0.6, dailyBudgetInr: 8900, subLabel: 'Ad Sets', subCount: 3, window: '7d click / 1d view', roasBias: 1.14 },
  { id: 'cmp_mon_m2', clientId: 'cli_monsoon', channel: 'Meta Ads', name: 'Meta Video — Roast Story Retargeting', objective: 'Sales', status: 'Active', shareOfChannel: 0.4, dailyBudgetInr: 5600, subLabel: 'Ad Sets', subCount: 2, window: '7d click / 1d view', roasBias: 0.92 },
  // Meridian Industrial Corp (2)
  { id: 'cmp_mer_g1', clientId: 'cli_meridian', channel: 'Google Ads', name: 'Search — Precision Valves B2B', objective: 'Leads', status: 'Active', shareOfChannel: 1.0, dailyBudgetInr: 26500, subLabel: 'Ad Groups', subCount: 8, window: '30d click · Last click', roasBias: 1.05 },
  { id: 'cmp_mer_m1', clientId: 'cli_meridian', channel: 'Meta Ads', name: 'Meta Retargeting — Spec Sheet Downloads', objective: 'Leads', status: 'Paused', shareOfChannel: 1.0, dailyBudgetInr: 12400, subLabel: 'Ad Sets', subCount: 3, window: '7d click / 1d view', roasBias: 0.72 },
];

export async function fetchCampaigns(query: MetricsQuery): Promise<CampaignDetailRecord[]> {
  await simulateLatency(150);

  return CAMPAIGN_SEEDS.filter((r) => (query.clientId === 'all' ? true : r.clientId === query.clientId))
    .filter((r) => {
      if (query.channel === 'all') return true;
      return query.channel === 'google' ? r.channel === 'Google Ads' : r.channel === 'Meta Ads';
    })
    .map((r) => {
      const client = DEMO_CLIENTS.find((c) => c.id === r.clientId) ?? DEMO_CLIENTS[0];
      const rows = sliceClientRows(r.clientId, query.startDate, query.endDate);
      const isGoogle = r.channel === 'Google Ads';
      let spendInr = 0;
      let imp = 0;
      let reach = 0;
      let allClicks = 0;
      let linkClicks = 0;
      let conv = 0;
      let convValInr = 0;
      let sessions = 0;
      let freshness: DataFreshness = 'Fresh';

      const recentTrendRows = rows.slice(-7);
      const trend = recentTrendRows.map((d) => {
        const sl = isGoogle ? d.google : d.meta;
        const dSpend = sl ? convertFromInr(Math.round(sl.spendInr * r.shareOfChannel), query.currency) : 0;
        const dConv = sl ? Math.round(sl.platformConv * r.shareOfChannel) : 0;
        const dLink = sl ? Math.round(sl.linkClicks * r.shareOfChannel) : 0;
        return { date: formatShortDate(d.date), spend: dSpend, conversions: dConv, linkClicks: dLink };
      });

      for (const d of rows) {
        const sl = isGoogle ? d.google : d.meta;
        if (!sl) {
          freshness = 'Missing';
          continue;
        }
        spendInr += Math.round(sl.spendInr * r.shareOfChannel);
        imp += Math.round(sl.impressions * r.shareOfChannel);
        reach += Math.round(sl.reach * r.shareOfChannel * 0.42);
        allClicks += Math.round(sl.allClicks * r.shareOfChannel);
        linkClicks += Math.round(sl.linkClicks * r.shareOfChannel);
        conv += Math.round(sl.platformConv * r.shareOfChannel);
        convValInr += Math.round(sl.platformConvValueInr * r.shareOfChannel * r.roasBias);
        sessions += Math.round((d.ga4Sessions ?? 0) * (isGoogle ? 0.52 : 0.48) * r.shareOfChannel);
        if (sl.freshness === 'Partial' && freshness !== 'Missing') freshness = 'Partial';
        else if (sl.freshness === 'Delayed' && freshness === 'Fresh') freshness = 'Delayed';
        else if (sl.freshness === 'Sampled' && freshness === 'Fresh') freshness = 'Sampled';
      }

      const spend = convertFromInr(spendInr, query.currency);
      const convVal = convertFromInr(convValInr, query.currency);
      return {
        id: r.id,
        clientId: r.clientId,
        clientName: client.name,
        channel: r.channel,
        name: r.name,
        objective: r.objective,
        status: r.status,
        dailyBudget: convertFromInr(r.dailyBudgetInr, query.currency),
        spend,
        impressions: imp,
        reachScoped: reach,
        allClicks,
        linkClicks,
        ctr: imp > 0 ? (linkClicks / imp) * 100 : 0,
        cpc: linkClicks > 0 ? spend / linkClicks : 0,
        platformConversions: conv,
        platformConvValue: convVal,
        roas: spend > 0 ? convVal / spend : 0,
        ga4Sessions: sessions,
        attributionWindow: r.window,
        freshness,
        lastUpdated: client.lastUpdated,
        subUnitsLabel: r.subLabel,
        subUnitsCount: r.subCount,
        trend,
      };
    });
}

export async function fetchGa4Analytics(query: MetricsQuery): Promise<Ga4AnalyticsData> {
  await simulateLatency(150);
  const clients =
    query.clientId === 'all' ? DEMO_CLIENTS : DEMO_CLIENTS.filter((c) => c.id === query.clientId);
  const primaryClient = clients[0] ?? DEMO_CLIENTS[0];

  let sessions = 0;
  let activeUsers = 0;
  let engagedSessions = 0;
  let keyEvents = 0;
  let prevSessions = 0;
  let prevUsers = 0;
  let prevEngaged = 0;
  let prevKeyEvents = 0;
  const dailyMap = new Map<string, { date: string; sessions: number; activeUsers: number; keyEvents: number }>();

  for (const c of clients) {
    const rows = sliceClientRows(c.id, query.startDate, query.endDate);
    const prevRows = slicePreviousRows(c.id, query.startDate, query.endDate, query.comparison);
    for (const r of rows) {
      const s = r.ga4Sessions ?? 0;
      const u = r.ga4ActiveUsers ?? 0;
      const e = r.ga4EngagedSessions ?? 0;
      const k = r.ga4KeyEvents ?? 0;
      sessions += s;
      activeUsers += u;
      engagedSessions += e;
      keyEvents += k;
      const cur = dailyMap.get(r.date) ?? { date: formatShortDate(r.date), sessions: 0, activeUsers: 0, keyEvents: 0 };
      cur.sessions += s;
      cur.activeUsers += u;
      cur.keyEvents += k;
      dailyMap.set(r.date, cur);
    }
    for (const r of prevRows) {
      prevSessions += r.ga4Sessions ?? 0;
      prevUsers += r.ga4ActiveUsers ?? 0;
      prevEngaged += r.ga4EngagedSessions ?? 0;
      prevKeyEvents += r.ga4KeyEvents ?? 0;
    }
  }

  const engagementRate = sessions > 0 ? Number(((engagedSessions / sessions) * 100).toFixed(1)) : 0;
  const prevEngagementRate = prevSessions > 0 ? (prevEngaged / prevSessions) * 100 : engagementRate;

  const sources: Ga4SourceRow[] = [
    { id: 'ga_1', source: 'google', medium: 'cpc', sessions: Math.round(sessions * 0.34), activeUsers: Math.round(activeUsers * 0.33), engagedSessions: Math.round(sessions * 0.34 * 0.68), engagementRate: 68.1, keyEvents: Math.round(keyEvents * 0.38), freshness: 'Delayed' },
    { id: 'ga_2', source: 'meta', medium: 'paid_social', sessions: Math.round(sessions * 0.24), activeUsers: Math.round(activeUsers * 0.25), engagedSessions: Math.round(sessions * 0.24 * 0.54), engagementRate: 54.3, keyEvents: Math.round(keyEvents * 0.21), freshness: 'Sampled' },
    { id: 'ga_3', source: 'google', medium: 'organic', sessions: Math.round(sessions * 0.22), activeUsers: Math.round(activeUsers * 0.22), engagedSessions: Math.round(sessions * 0.22 * 0.71), engagementRate: 71.2, keyEvents: Math.round(keyEvents * 0.24), freshness: 'Fresh' },
    { id: 'ga_4', source: '(direct)', medium: '(none)', sessions: Math.round(sessions * 0.13), activeUsers: Math.round(activeUsers * 0.13), engagedSessions: Math.round(sessions * 0.13 * 0.59), engagementRate: 59.0, keyEvents: Math.round(keyEvents * 0.12), freshness: 'Fresh' },
    { id: 'ga_5', source: 'referral', medium: 'partner', sessions: Math.round(sessions * 0.07), activeUsers: Math.round(activeUsers * 0.07), engagedSessions: Math.round(sessions * 0.07 * 0.63), engagementRate: 63.4, keyEvents: Math.round(keyEvents * 0.05), freshness: 'Partial' },
  ];

  const dailySorted = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

  return {
    sessions,
    sessionsChangePct: pctChange(sessions, prevSessions),
    activeUsers,
    usersChangePct: pctChange(activeUsers, prevUsers),
    engagementRate,
    engagementChangePct: pctChange(engagementRate, prevEngagementRate),
    keyEvents,
    keyEventsChangePct: pctChange(keyEvents, prevKeyEvents),
    sources,
    dailyTrend: dailySorted.length > 31 ? dailySorted.slice(-31) : dailySorted,
    hasIncompleteData: true,
    incompleteNote:
      'GA4 intraday data typically trails 24–48 hours. Paid social breakdown shows Sampled status due to cardinality thresholds.',
    lastUpdated: primaryClient.lastUpdated,
    timezone: primaryClient.timezone,
  };
}

export async function fetchReportRows(query: MetricsQuery): Promise<ReportBuilderRow[]> {
  await simulateLatency(140);
  const campaigns = await fetchCampaigns(query);
  return campaigns.map((c) => ({
    id: c.id,
    clientName: `${c.clientName} · ${c.name}`,
    channel: c.channel,
    freshness: c.freshness,
    metrics: {
      spend: c.spend,
      impressions: c.impressions,
      reachGoogle: c.channel === 'Google Ads' ? c.reachScoped : 0,
      reachMeta: c.channel === 'Meta Ads' ? c.reachScoped : 0,
      allClicks: c.allClicks,
      linkClicks: c.linkClicks,
      ctr: c.ctr,
      cpc: c.cpc,
      platformConversions: c.platformConversions,
      crmLeads: Math.round(c.platformConversions * 0.68),
      cpa: c.platformConversions > 0 ? c.spend / c.platformConversions : 0,
      cpl: c.platformConversions > 0 ? c.spend / Math.max(1, Math.round(c.platformConversions * 0.68)) : 0,
      roas: c.roas,
      sessions: c.ga4Sessions,
      activeUsers: Math.round(c.ga4Sessions * 0.79),
      engagementRate: c.channel === 'Google Ads' ? 66.4 : 53.2,
      webConversions: Math.round(c.platformConversions * 0.82),
    },
  }));
}

// ---------------------------------------------------------------------------
// Saved Reports (exact signatures preserved, backed by Firestore + DEMO fallback)
// ---------------------------------------------------------------------------

function readLocalSavedReports(): SavedReportPreset[] {
  try {
    if (typeof window === 'undefined') return [];
    const raw = window.localStorage.getItem(SAVED_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalSavedReports(next: SavedReportPreset[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SAVED_REPORTS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors in demo mode
  }
}

export function loadSavedReports(): SavedReportPreset[] {
  return readLocalSavedReports();
}

export async function hydrateSavedReportsFromFirestore(): Promise<SavedReportPreset[]> {
  try {
    const orgId = await resolveVerifiedOrgId();
    if (!orgId) return readLocalSavedReports();
    const docs = await listOrgDocs<{
      id: string;
      name: string;
      clientId?: string;
      metrics: MetricId[];
      channel?: ChannelFilter;
      rangePreset?: string;
    }>(orgId, 'savedReports', 25);
    if (docs.length === 0) return readLocalSavedReports();
    const mapped: SavedReportPreset[] = docs.map((d) => ({
      id: d.id,
      name: d.name,
      clientId: d.clientId ?? 'all',
      metrics: Array.isArray(d.metrics) ? d.metrics : ['spend', 'linkClicks', 'sessions', 'crmLeads'],
      channel: d.channel === 'google' || d.channel === 'meta' ? d.channel : 'all',
      startDate: '2026-11-19',
      endDate: '2026-12-18',
      savedAt: 'Synced',
    }));
    writeLocalSavedReports(mapped);
    return mapped;
  } catch {
    return readLocalSavedReports();
  }
}

export function saveReportPreset(preset: Omit<SavedReportPreset, 'id' | 'savedAt'>): SavedReportPreset[] {
  const newPreset: SavedReportPreset = {
    ...preset,
    id: `rpt_${Date.now()}`,
    savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
  const next: SavedReportPreset[] = [newPreset, ...readLocalSavedReports()].slice(0, 12);
  writeLocalSavedReports(next);

  // Best-effort Firestore write when signed into a verified workspace
  void resolveVerifiedOrgId()
    .then((orgId) => {
      if (!orgId) return;
      return saveReportPresetInFirestore(orgId, {
        id: newPreset.id,
        name: newPreset.name,
        clientId: newPreset.clientId,
        metrics: newPreset.metrics,
        channel: newPreset.channel,
        rangePreset: `${newPreset.startDate}:${newPreset.endDate}`,
      });
    })
    .catch(() => {
      // Keep DEMO localStorage fallback silently
    });

  return next;
}

export function deleteReportPreset(id: string): SavedReportPreset[] {
  const next = readLocalSavedReports().filter((r) => r.id !== id);
  writeLocalSavedReports(next);

  void resolveVerifiedOrgId()
    .then((orgId) => {
      if (!orgId) return;
      return deleteReportPresetFromFirestore(orgId, id);
    })
    .catch(() => {
      // Keep DEMO localStorage fallback silently
    });

  return next;
}
