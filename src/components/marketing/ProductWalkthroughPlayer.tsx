import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bot,
  ChevronLeft,
  ChevronRight,
  FileText,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Users,
} from 'lucide-react';
import { MARKETING_CONFIG, parseVideoUrl } from '../../config/marketing';

interface WalkthroughSlide {
  id: 'dashboard' | 'campaigns' | 'crm' | 'copilot' | 'reports';
  label: string;
  title: string;
  subtitle: string;
  icon: typeof BarChart3;
}

const SLIDES: WalkthroughSlide[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    title: 'Multi-client agency overview',
    subtitle: 'Track spend pacing, client health reasons, sync freshness, and pending approvals in one governed view.',
    icon: BarChart3,
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    title: 'Channel drill-downs without double counting',
    subtitle: 'Keep link clicks separate from all clicks, GA4 sessions separate from ad clicks, and Meta reach separate from Google reach.',
    icon: Layers,
  },
  {
    id: 'crm',
    label: 'Lead CRM',
    title: 'Kanban pipeline with consent safeguards',
    subtitle: 'Manage stages, owners, UTM attribution, duplicate warnings, and DPDP consent status alongside CRM-confirmed leads.',
    icon: Users,
  },
  {
    id: 'copilot',
    label: 'AI Copilot',
    title: 'Evidence-backed explanations with human sign-off',
    subtitle: 'Every recommendation shows supporting numbers, date ranges, caveats, and confidence levels before a human approves any step.',
    icon: Bot,
  },
  {
    id: 'reports',
    label: 'Reports',
    title: 'Governed report builder and scheduled digests',
    subtitle: 'Build filtered tables, export CSVs, and preview white-label PDFs with automatic data provenance footnotes.',
    icon: FileText,
  },
];

function SlidePreview({ id }: { id: WalkthroughSlide['id'] }) {
  if (id === 'dashboard') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Active clients', value: '8 brands', meta: 'INR · USD · EUR · GBP' },
            { label: 'Ad spend (DEMO)', value: '₹14.6L', meta: 'vs ₹18.0L budget' },
            { label: 'CRM leads (DEMO)', value: '642', meta: 'Verified separately' },
            { label: 'Pending approvals', value: '3 items', meta: 'Human review' },
          ].map((k) => (
            <div key={k.label} className="rounded-lg border border-[#E5E7EB] bg-white p-3">
              <p className="text-[11px] text-[#64748B]">{k.label}</p>
              <p className="text-base sm:text-lg font-semibold text-[#0F172A] tabular-nums mt-0.5">{k.value}</p>
              <p className="text-[10px] text-[#64748B] mt-0.5 truncate">{k.meta}</p>
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
          <div className="flex items-center justify-between text-xs mb-3">
            <span className="font-medium text-[#0F172A]">Daily spend pacing (DEMO preview)</span>
            <span className="text-[#64748B]">Google Ads · Meta Ads</span>
          </div>
          <div className="flex items-end gap-2 h-24 sm:h-28">
            {[48, 62, 54, 72, 68, 84, 78, 90, 74, 86, 80, 92].map((h, idx) => (
              <div key={idx} className="flex-1 flex flex-col justify-end gap-1 h-full">
                <div
                  className="w-full rounded-t bg-[#4F46E5]/85 transition-opacity duration-200"
                  style={{ height: `${Math.round(h * 0.55)}%` }}
                />
                <div
                  className="w-full rounded-t bg-[#14B8A6]/80 transition-opacity duration-200"
                  style={{ height: `${Math.round(h * 0.35)}%` }}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (id === 'campaigns') {
    return (
      <div className="rounded-lg border border-[#E5E7EB] bg-white overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[460px]">
          <thead className="bg-[#F8FAFC] border-b border-[#E5E7EB] text-[#64748B]">
            <tr>
              <th className="py-2.5 px-3 font-medium">Campaign (DEMO)</th>
              <th className="py-2.5 px-3 font-medium">Channel</th>
              <th className="py-2.5 px-3 font-medium text-right">Link Clicks</th>
              <th className="py-2.5 px-3 font-medium text-right">All Clicks</th>
              <th className="py-2.5 px-3 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9] text-[#334155]">
            <tr>
              <td className="py-2.5 px-3 font-medium text-[#0F172A]">Search — Brand & High Intent</td>
              <td className="py-2.5 px-3">Google Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">4,820</td>
              <td className="py-2.5 px-3 text-right tabular-nums">5,980</td>
              <td className="py-2.5 px-3 text-right text-[#0F766E]">Fresh</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-medium text-[#0F172A]">Advantage+ Catalog Retargeting</td>
              <td className="py-2.5 px-3">Meta Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">5,930</td>
              <td className="py-2.5 px-3 text-right tabular-nums">8,140</td>
              <td className="py-2.5 px-3 text-right text-[#B45309]">Delayed</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-medium text-[#0F172A]">Search — EV Test Drive Cities</td>
              <td className="py-2.5 px-3">Google Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">3,110</td>
              <td className="py-2.5 px-3 text-right tabular-nums">3,860</td>
              <td className="py-2.5 px-3 text-right text-[#0F766E]">Fresh</td>
            </tr>
            <tr>
              <td className="py-2.5 px-3 font-medium text-[#0F172A]">Lead Gen — Test Drive Forms</td>
              <td className="py-2.5 px-3">Meta Ads</td>
              <td className="py-2.5 px-3 text-right tabular-nums">2,480</td>
              <td className="py-2.5 px-3 text-right tabular-nums">3,510</td>
              <td className="py-2.5 px-3 text-right text-[#B45309]">Partial</td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  if (id === 'crm') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { stage: 'New', count: '2', cards: [{ name: 'A. Mehta · Search CPC', note: 'Consent: Granted' }, { name: 'R. Nair · Meta Form', note: 'Duplicate check' }] },
          { stage: 'Qualified', count: '2', cards: [{ name: 'S. Kulkarni · Organic', note: 'Owner: Divya' }, { name: 'K. Verma · Search CPC', note: 'Due: 21 Dec' }] },
          { stage: 'Proposal', count: '1', cards: [{ name: 'N. Joshi · Referral', note: 'UTM: q4_brand' }] },
        ].map((col) => (
          <div key={col.stage} className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#0F172A]">
              <span>{col.stage}</span>
              <span className="text-[#64748B] tabular-nums">{col.count}</span>
            </div>
            {col.cards.map((card) => (
              <div key={card.name} className="rounded-md border border-[#E5E7EB] bg-white p-2.5 text-xs">
                <p className="font-medium text-[#0F172A] truncate">{card.name}</p>
                <p className="text-[11px] text-[#64748B] mt-1">{card.note}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (id === 'copilot') {
    return (
      <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[#64748B]">
          <span className="font-medium text-[#0F172A]">Sample question: Check data freshness & alerts</span>
          <span>DEMO mode · 2026-11-19 to 2026-12-18</span>
        </div>
        <div className="rounded-lg bg-[#F8FAFC] border border-[#E5E7EB] p-3.5 space-y-2 text-[#334155]">
          <p className="leading-relaxed">
            Review shows delayed Meta snapshots and one missing day preserved explicitly without zero-filling. Any budget adjustment stays queued until human approval.
          </p>
          <ul className="list-disc pl-4 space-y-1 text-[11px]">
            <li>Meta Ads connector flagged Delayed on recent 2 days (DEMO adapter).</li>
            <li>Missing day retained as gap rather than converted into zero spend.</li>
            <li>Confidence: Medium · Caveat: GA4 lags 24–48 hours.</li>
          </ul>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-md bg-[#4F46E5] text-white font-medium">Review in Approvals</span>
          <span className="text-[#64748B]">No silent campaign edits</span>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2.5">
        <div>
          <p className="font-semibold text-[#0F172A]">Monthly Governed Channel Report (DEMO)</p>
          <p className="text-[11px] text-[#64748B]">CSV export · Print-ready PDF preview · Scheduled digests</p>
        </div>
        <span className="text-[11px] text-[#0F766E] font-medium">Provenance footnote included</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          { k: 'Metric registry', v: 'Standardized definitions' },
          { k: 'Attribution notes', v: 'Per-channel windows' },
          { k: 'Access control', v: 'Cost fields role-gated' },
        ].map((item) => (
          <div key={item.k} className="rounded-md bg-[#F8FAFC] border border-[#E5E7EB] p-2.5">
            <p className="text-[11px] text-[#64748B]">{item.k}</p>
            <p className="font-medium text-[#0F172A] mt-0.5">{item.v}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductWalkthroughPlayer({
  startSignal,
}: {
  startSignal: number;
}) {
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [imageError, setImageError] = useState(false);

  const parsedVideo = parseVideoUrl(MARKETING_CONFIG.VIDEO_URL);

  useEffect(() => {
    if (startSignal > 0) {
      setStarted(true);
      setPlaying(true);
    }
  }, [startSignal]);

  useEffect(() => {
    if (!started || !playing || parsedVideo) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, MARKETING_CONFIG.WALKTHROUGH_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [started, playing, parsedVideo]);

  const activeSlide = SLIDES[activeIndex];
  const progressPct = ((activeIndex + 1) / SLIDES.length) * 100;

  return (
    <div className="rounded-2xl border border-[#E5E7EB] bg-white overflow-hidden">
      {/* Main 16:9 Stage */}
      <div className="relative aspect-[16/9] w-full bg-[#F1F5F9] overflow-hidden">
        {!started ? (
          <>
            {!imageError ? (
              <img
                src={MARKETING_CONFIG.VIDEO_POSTER_PATH}
                alt="DigiManagePro workspace analytics dashboard displayed on a laptop on a bright architectural desk"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-100 via-indigo-50 to-teal-50 flex flex-col items-center justify-center p-6 text-center">
                <BarChart3 className="w-12 h-12 text-[#4F46E5] mb-3" aria-hidden="true" />
                <p className="text-base font-semibold text-[#0F172A]">DigiManagePro Product Walkthrough</p>
                <p className="text-xs text-[#64748B] mt-1">Interactive DEMO tour of the workspace</p>
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/25 to-transparent flex flex-col items-center justify-center p-6 text-center">
              <button
                type="button"
                onClick={() => {
                  setStarted(true);
                  setPlaying(true);
                }}
                aria-label={parsedVideo ? 'Play product video' : 'Play interactive product walkthrough'}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white text-[#4F46E5] hover:bg-[#F8FAFC] transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white flex items-center justify-center cursor-pointer"
              >
                <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1" aria-hidden="true" />
              </button>
              <p className="mt-4 text-sm sm:text-base font-semibold text-white">
                {parsedVideo ? 'Watch the product overview' : 'Play interactive walkthrough (DEMO screens)'}
              </p>
              <p className="text-xs text-slate-200 mt-1">
                {parsedVideo
                  ? 'Hosted video player'
                  : '5 guided slides · Dashboard · Campaigns · CRM · AI Copilot · Reports'}
              </p>
            </div>
          </>
        ) : parsedVideo?.kind === 'youtube' ? (
          <iframe
            title="DigiManagePro product video"
            src={parsedVideo.src}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : parsedVideo?.kind === 'mp4' ? (
          <video
            src={parsedVideo.src}
            poster={MARKETING_CONFIG.VIDEO_POSTER_PATH}
            controls
            autoPlay
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-[#F8FAFC] flex flex-col justify-between p-4 sm:p-8 overflow-y-auto">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 max-w-xl">
                <p className="text-xs text-[#64748B]">
                  Step {activeIndex + 1} of {SLIDES.length}
                  <span aria-hidden="true"> · </span>
                  DEMO DATA preview
                </p>
                <h3 className="text-lg sm:text-xl font-semibold text-[#0F172A] tracking-tight">
                  {activeSlide.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  {activeSlide.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStarted(false);
                  setPlaying(false);
                }}
                className="text-xs text-[#64748B] hover:text-[#0F172A] underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to poster
              </button>
            </div>

            <div className="my-4 sm:my-6">
              <SlidePreview id={activeSlide.id} />
            </div>

            {/* Playback Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F1F5F9] text-xs font-medium text-[#0F172A] cursor-pointer"
                >
                  {playing ? (
                    <>
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
                  className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F1F5F9] text-[#334155] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % SLIDES.length)}
                  className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F1F5F9] text-[#334155] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Restart walkthrough"
                  onClick={() => {
                    setActiveIndex(0);
                    setPlaying(true);
                  }}
                  className="p-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F1F5F9] text-[#334155] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 min-w-[120px] max-w-xs h-1.5 rounded-full bg-[#E5E7EB] overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-[#4F46E5] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Interactive slide switcher bar (always visible for direct exploration) */}
      {!parsedVideo && (
        <div
          className="border-t border-[#E5E7EB] bg-white px-3 py-2.5 flex items-center gap-1.5 overflow-x-auto"
          role="tablist"
          aria-label="Walkthrough sections"
        >
          {SLIDES.map((slide, idx) => {
            const Icon = slide.icon;
            const isActive = started && idx === activeIndex;
            return (
              <button
                key={slide.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => {
                  setStarted(true);
                  setActiveIndex(idx);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-indigo-50 text-[#4F46E5]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{slide.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
