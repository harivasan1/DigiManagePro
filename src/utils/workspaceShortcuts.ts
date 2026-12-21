import type { DemoClient, NavItemConfig } from '../types/app';

export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  const tag = (el.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (el.isContentEditable) return true;
  return false;
}

export function matchCommandPaletteItems<T extends { label?: string; name?: string; title?: string }>(
  items: T[],
  query: string,
  getText: (item: T) => string,
  limit = 6
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items.slice(0, limit);
  return items.filter((item) => getText(item).toLowerCase().includes(q)).slice(0, limit);
}

export function filterNavByQuery(items: NavItemConfig[], query: string): NavItemConfig[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      item.path.toLowerCase().includes(q)
  );
}

export function filterClientsByQuery(clients: DemoClient[], query: string): DemoClient[] {
  const q = query.trim().toLowerCase();
  if (!q) return clients;
  return clients.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.industry.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q)
  );
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = String(value ?? '');
  if (raw.includes('"') || raw.includes(',') || raw.includes('\n')) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...bodyLines].join('\n');
}

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '•••';
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] ?? '•'}•@${domain}`;
  return `${local.slice(0, 2)}${'•'.repeat(Math.min(5, Math.max(2, local.length - 2)))}@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `••••••${digits.slice(-4)}`;
}

export interface ShortcutDefinition {
  keys: string;
  label: string;
  scope: 'Global' | 'Approvals Inbox';
}

export const WORKSPACE_SHORTCUTS: ShortcutDefinition[] = [
  { keys: 'Ctrl + K / Cmd + K', label: 'Open global search & command palette', scope: 'Global' },
  { keys: 'g then o', label: 'Jump to Agency Overview', scope: 'Global' },
  { keys: '?', label: 'Open keyboard shortcuts dialog', scope: 'Global' },
  { keys: 'Esc', label: 'Close active dialog, drawer, or palette', scope: 'Global' },
  { keys: 'j / k', label: 'Move focus to next / previous approval item', scope: 'Approvals Inbox' },
  { keys: 'a', label: 'Open approve modal for focused pending item', scope: 'Approvals Inbox' },
  { keys: 'r', label: 'Open reject modal for focused pending item', scope: 'Approvals Inbox' },
];
