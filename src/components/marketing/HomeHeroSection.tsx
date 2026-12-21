import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarDays,
  Layers,
  Play,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';
import { MotionPauseToggle } from '../../motion';
import { GoogleLogo, MetaLogo } from '../ui/BrandLogos';
import { HeroProductPanel } from './HeroProductPanel';
import { HERO_SECTION_ID } from './publicShellLogic';

const HERO_CAPABILITIES = [
  { label: 'Unified Analytics', icon: BarChart3, href: '#product-tour' },
  { label: 'Campaign Management', icon: Layers, href: '#product-tour' },
  { label: 'AI Copilot', icon: Bot, href: '#product-tour' },
  { label: 'Lead CRM', icon: Users, href: '#product-tour' },
  { label: 'Content Calendar', icon: CalendarDays, href: '#features' },
  { label: 'Automation', icon: Zap, href: '#features' },
];

export function HomeHeroSection({ onWatchVideo }: { onWatchVideo: () => void }) {
  return (
    <section
      id={HERO_SECTION_ID}
      className="relative w-full overflow-hidden border-b border-[var(--dmp-border)] bg-[var(--dmp-bg)]"
      style={{
        backgroundImage:
          'radial-gradient(64rem 32rem at 85% 12%, rgba(124, 58, 237, 0.14), transparent 62%), radial-gradient(48rem 26rem at 8% 22%, rgba(79, 70, 229, 0.10), transparent 64%), radial-gradient(38rem 20rem at 52% 95%, rgba(20, 184, 166, 0.08), transparent 65%)',
      }}
    >
      {/* Subtle CSS-only grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--dmp-border) 1px, transparent 1px), linear-gradient(to bottom, var(--dmp-border) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 90%)',
          WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.6), transparent 90%)',
        }}
      />

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-14 space-y-10 sm:space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left column: LCP headline & subhead render IMMEDIATELY */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs sm:text-sm font-medium text-[var(--dmp-text-muted)]">
              For agencies, companies, and solo marketers
              <span aria-hidden="true"> · </span>
              DEMO DATA preview
            </p>

            <h1
              className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--dmp-text-heading)] leading-[1.1]"
              style={{ textWrap: 'balance' }}
            >
              Manage Google &amp; Meta Marketing in One Platform with AI
            </h1>

            <p className="text-sm sm:text-base font-medium text-[var(--dmp-primary-text)]">
              Campaigns · Analytics · Leads · Content · Automation
            </p>

            <p className="text-sm sm:text-base text-[var(--dmp-text-body)] leading-relaxed max-w-xl">
              Track ad spend, web sessions, CRM-confirmed leads, approvals, and client reports side by side — with honest definitions and role-based access built in.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/signup?plan=free"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl dmp-btn-gradient bg-[var(--dmp-primary-btn)] hover:bg-[var(--dmp-primary-btn-hover)] text-white text-sm font-medium shadow-[0_8px_20px_-6px_rgba(79,70,229,0.55)] transition-all whitespace-nowrap shrink-0"
              >
                <span>Start free</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={onWatchVideo}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl border border-[var(--dmp-border-strong)] bg-[var(--dmp-surface)] hover:bg-[var(--dmp-surface-muted)] text-[var(--dmp-text-heading)] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 text-[var(--dmp-primary)]" aria-hidden="true" />
                <span>Watch video</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--dmp-text-muted)] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--dmp-accent-text)] shrink-0" aria-hidden="true" />
                Free for 15 days, no card required
              </span>
              <Link
                to="/pricing"
                className="font-medium text-[var(--dmp-primary-text)] hover:underline whitespace-nowrap"
              >
                View pricing
              </Link>
              <MotionPauseToggle compact />
            </div>
          </div>

          {/* Right column: Code-built DEMO panel with floating Google & Meta connector glyphs */}
          <div className="lg:col-span-6 w-full relative">
            {/* Floating connector badges (inline SVG — zero external images) */}
            <div
              aria-hidden="true"
              className="hidden sm:flex items-center gap-2.5 absolute -top-4 right-5 z-10"
            >
              <span className="w-11 h-11 rounded-full bg-white border border-[var(--dmp-border)] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.18)] flex items-center justify-center">
                <GoogleLogo className="w-5 h-5" />
              </span>
              <span className="w-11 h-11 rounded-full bg-white border border-[var(--dmp-border)] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.18)] flex items-center justify-center">
                <MetaLogo className="w-6 h-6" />
              </span>
            </div>

            <HeroProductPanel />
          </div>
        </div>

        {/* 6-column bottom capability strip matching reference Screen 1 */}
        <div className="pt-4 border-t border-[var(--dmp-border)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {HERO_CAPABILITIES.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              className="group rounded-xl border border-transparent hover:border-[var(--dmp-border)] hover:bg-[var(--dmp-surface)] px-3 py-3 flex flex-col items-center text-center gap-2 transition-colors"
            >
              <span className="w-9 h-9 rounded-lg bg-[var(--dmp-primary-soft)] text-[var(--dmp-primary-text)] flex items-center justify-center group-hover:scale-105 transition-transform">
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-xs font-medium text-[var(--dmp-text-heading)] leading-snug">
                {label}
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
