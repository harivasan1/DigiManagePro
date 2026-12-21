import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Layers, Search, Target, UserCheck, Users } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ANALYTICS_MODULES } from '../../services/moduleBlueprintData';
import { fetchCampaigns, type CampaignDetailRecord } from '../../services/metricsService';
import { fetchLeads } from '../../services/stage4Service';
import type { CrmLead } from '../../types/stage4';
import { filterClientsByQuery, filterNavByQuery } from '../../utils/workspaceShortcuts';

interface PaletteAction {
  key: string;
  section: 'Navigation' | 'Clients' | 'Campaigns' | 'Leads' | 'Modules';
  title: string;
  meta: string;
  run: () => void;
}

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    visibleNavItems,
    clients,
    setActiveClientId,
    can,
    currency,
    pushToast,
  } = useWorkspace();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [campaigns, setCampaigns] = useState<CampaignDetailRecord[]>([]);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  useEffect(() => {
    if (!commandPaletteOpen) {
      prevFocusRef.current?.focus();
      prevFocusRef.current = null;
      return;
    }
    prevFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setQuery('');
    setActiveIndex(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);

    if (can('campaigns:view')) {
      void fetchCampaigns({
        startDate: '2026-11-19',
        endDate: '2026-12-18',
        clientId: 'all',
        channel: 'all',
        comparison: 'prev_period',
        currency,
      })
        .then(setCampaigns)
        .catch(() => setCampaigns([]));
    }
    if (can('crm:view')) {
      void fetchLeads()
        .then((res) => setLeads(res.leads))
        .catch(() => setLeads([]));
    }

    return () => window.clearTimeout(t);
  }, [commandPaletteOpen, can, currency]);

  const actions = useMemo<PaletteAction[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteAction[] = [];

    const navMatches = filterNavByQuery(visibleNavItems, q).slice(0, q ? 8 : 6);
    for (const item of navMatches) {
      list.push({
        key: `nav_${item.id}`,
        section: 'Navigation',
        title: item.label,
        meta: item.group,
        run: () => navigate(item.path),
      });
    }

    const clientMatches = filterClientsByQuery(clients, q).slice(0, q ? 6 : 4);
    for (const client of clientMatches) {
      list.push({
        key: `cli_${client.id}`,
        section: 'Clients',
        title: client.name,
        meta: `${client.currency} · ${client.timezone}`,
        run: () => {
          setActiveClientId(client.id);
          navigate(`/clients/${client.id}`);
          pushToast({
            title: `Switched to ${client.name}`,
            description: `${client.currency} · ${client.timezone}`,
            variant: 'info',
          });
        },
      });
    }

    if (can('campaigns:view')) {
      const campMatches = campaigns
        .filter((c) => !q || c.name.toLowerCase().includes(q) || c.clientName.toLowerCase().includes(q) || c.channel.toLowerCase().includes(q))
        .slice(0, q ? 5 : 2);
      for (const c of campMatches) {
        list.push({
          key: `cmp_${c.id}`,
          section: 'Campaigns',
          title: c.name,
          meta: `${c.clientName} · ${c.channel}`,
          run: () => navigate(`/campaigns?client=${c.clientId}`),
        });
      }
    }

    if (can('crm:view')) {
      const leadMatches = leads
        .filter((l) => !q || l.name.toLowerCase().includes(q) || l.company.toLowerCase().includes(q) || l.utmCampaign.toLowerCase().includes(q))
        .slice(0, q ? 4 : 2);
      for (const l of leadMatches) {
        list.push({
          key: `lead_${l.id}`,
          section: 'Leads',
          title: `${l.name} — ${l.company}`,
          meta: l.stage,
          run: () => navigate('/leads'),
        });
      }
    }

    const modMatches = (
      q ? ANALYTICS_MODULES.filter((m) => m.name.toLowerCase().includes(q)) : ANALYTICS_MODULES
    ).slice(0, q ? 4 : 2);
    for (const mod of modMatches) {
      list.push({
        key: `mod_${mod.id}`,
        section: 'Modules',
        title: mod.name,
        meta: mod.phase,
        run: () => navigate('/modules'),
      });
    }

    return list;
  }, [query, visibleNavItems, clients, campaigns, leads, can, navigate, setActiveClientId, pushToast]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!commandPaletteOpen) return null;

  const sections: PaletteAction['section'][] = ['Navigation', 'Clients', 'Campaigns', 'Leads', 'Modules'];

  const execute = (action: PaletteAction) => {
    action.run();
    setCommandPaletteOpen(false);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (actions.length === 0 ? 0 : (idx + 1) % actions.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (actions.length === 0 ? 0 : (idx - 1 + actions.length) % actions.length));
    } else if (e.key === 'Enter' && actions[activeIndex]) {
      e.preventDefault();
      execute(actions[activeIndex]);
    }
  };

  const iconFor = (section: PaletteAction['section']) => {
    switch (section) {
      case 'Clients':
        return <Users className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />;
      case 'Campaigns':
        return <Target className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />;
      case 'Leads':
        return <UserCheck className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />;
      case 'Modules':
        return <Layers className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />;
      default:
        return <ArrowRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />;
    }
  };

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#0F172A]/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Global command palette"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="w-full max-w-xl bg-white border border-[#E5E7EB] rounded-xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] overflow-hidden dmp-animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-12 border-b border-[#E5E7EB] flex items-center gap-3">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search pages, clients, campaigns, or leads..."
            aria-label="Search commands"
            className="w-full h-full text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            className="px-1.5 py-0.5 rounded border border-[#E5E7EB] text-[11px] text-[#64748B] hover:text-[#0F172A] shrink-0"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3" role="listbox" aria-label="Command palette results">
          {sections.map((section) => {
            const groupItems = actions.filter((a) => a.section === section);
            if (groupItems.length === 0) return null;
            return (
              <div key={section}>
                <p className="px-2.5 py-1 text-xs font-medium text-[#64748B]">{section}</p>
                <div className="space-y-0.5">
                  {groupItems.map((action) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const active = idx === activeIndex;
                    return (
                      <button
                        key={action.key}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => execute(action)}
                        className={`w-full px-2.5 py-2 rounded-lg text-left text-sm flex items-center justify-between gap-2 transition-colors ${
                          active ? 'bg-indigo-50 text-[#4F46E5]' : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          {iconFor(action.section)}
                          <span className="truncate font-medium">{action.title}</span>
                        </span>
                        <span className="text-xs text-[#64748B] shrink-0">{action.meta}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {actions.length === 0 && (
            <p className="py-8 text-center text-sm text-[#64748B]">No results for &ldquo;{query}&rdquo;</p>
          )}
        </div>

        <div className="px-4 py-2 border-t border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-between text-[11px] text-[#64748B]">
          <span>Use ↑/↓ to navigate, Enter to open, Esc to close</span>
          <span>DEMO workspace index</span>
        </div>
      </div>
    </div>
  );
}
