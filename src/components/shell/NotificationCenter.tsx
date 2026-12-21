import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export function NotificationCenter({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useWorkspace();
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label="Notifications"
      className="fixed sm:absolute right-4 sm:right-0 top-14 sm:top-full sm:mt-2 w-[calc(100vw-2rem)] sm:w-96 z-50 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_10px_25px_-5px_rgba(15,23,42,0.12)] overflow-hidden dmp-animate-in"
    >
      <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-[#0F172A]">Notifications</h3>
          <span className="text-xs text-[#64748B] tabular-nums">{unreadCount} unread</span>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-medium text-[#4F46E5] hover:text-[#4338CA] transition-colors whitespace-nowrap"
          >
            Mark all read
          </button>
        )}
      </div>

      <div className="max-h-80 overflow-y-auto divide-y divide-[#F1F5F9]">
        {notifications.map((n) => {
          const icon =
            n.severity === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" aria-hidden="true" />
            ) : n.severity === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
            ) : n.severity === 'error' ? (
              <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
            );
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markNotificationRead(n.id);
                navigate(n.targetPath);
                onClose();
              }}
              className={`w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-[#F8FAFC] transition-colors ${
                n.read ? 'opacity-70' : 'bg-indigo-50/25'
              }`}
            >
              {icon}
              <div className="min-w-0 flex-1">
                <p className={`text-xs ${n.read ? 'font-normal text-[#334155]' : 'font-medium text-[#0F172A]'}`}>
                  {n.title}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">{n.description}</p>
                <p className="text-[11px] text-[#94A3B8] mt-1 tabular-nums">{n.timeLabel}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
