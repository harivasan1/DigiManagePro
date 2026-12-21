import { CalendarDays, CheckCircle2, Clock, GripVertical } from 'lucide-react';
import { Badge } from './Feedback';

export function KanbanCardPreview({
  title,
  company,
  channel,
  valueLabel,
  consent,
}: {
  title: string;
  company: string;
  channel: string;
  valueLabel: string;
  consent: 'Granted' | 'Pending' | 'Withdrawn';
}) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-3.5 hover:border-[#CBD5E1] transition-colors space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#0F172A] truncate">{title}</p>
          <p className="text-xs text-[#64748B] truncate">{company} · {channel}</p>
        </div>
        <GripVertical className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
      </div>
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
        <span className="text-xs font-medium text-[#0F172A] tabular-nums">{valueLabel}</span>
        {consent === 'Granted' ? (
          <Badge variant="success" icon={<CheckCircle2 className="w-3 h-3" aria-hidden="true" />}>
            Consent Granted
          </Badge>
        ) : consent === 'Pending' ? (
          <Badge variant="warning" icon={<Clock className="w-3 h-3" aria-hidden="true" />}>
            Pending
          </Badge>
        ) : (
          <Badge variant="error">Withdrawn</Badge>
        )}
      </div>
    </div>
  );
}

export function CalendarMiniPreview() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const items: Record<number, { label: string; status: 'Approved' | 'Review' | 'Draft' }> = {
    0: { label: 'IG Carousel', status: 'Approved' },
    2: { label: 'LinkedIn Post', status: 'Review' },
    4: { label: 'GBP Update', status: 'Draft' },
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
        <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Week Preview (DEMO)</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {days.map((day, idx) => {
          const item = items[idx];
          return (
            <div
              key={day}
              className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-2 min-h-[76px] flex flex-col justify-between"
            >
              <span className="text-xs font-medium text-[#64748B] tabular-nums">{day} {14 + idx}</span>
              {item ? (
                <div className="rounded-md bg-white border border-[#E5E7EB] px-1.5 py-1">
                  <p className="text-[11px] font-medium text-[#0F172A] truncate">{item.label}</p>
                  <p className="text-[10px] text-[#64748B]">{item.status}</p>
                </div>
              ) : (
                <span className="text-[10px] text-[#94A3B8]">—</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
