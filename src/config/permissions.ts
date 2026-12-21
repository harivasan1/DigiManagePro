import rbacConfig from './rbac.json';
import type { DemoRole, PermissionKey, SidebarSectionId } from '../types/app';

export interface PermissionDefinition {
  key: PermissionKey;
  label: string;
  group: 'Workspace' | 'Marketing' | 'Workflow' | 'Admin';
  description: string;
}

export interface RoleProfile {
  role: DemoRole;
  shortLabel: string;
  scope: 'Platform' | 'Organization' | 'Assigned Clients' | 'Single Client';
  orgWide: boolean;
  summary: string;
  userName: string;
  email: string;
  avatarUrl: string;
  permissions: PermissionKey[];
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] =
  rbacConfig.permissions as PermissionDefinition[];

export const ALL_ROLES: DemoRole[] = Object.keys(rbacConfig.roles) as DemoRole[];

export const ROLE_PROFILES: Record<DemoRole, RoleProfile> = Object.fromEntries(
  ALL_ROLES.map((role) => {
    const raw = rbacConfig.roles[role];
    return [
      role,
      {
        role,
        shortLabel: raw.shortLabel,
        scope: raw.scope as RoleProfile['scope'],
        orgWide: raw.orgWide,
        summary: raw.summary,
        userName: raw.userName,
        email: raw.email,
        avatarUrl: raw.avatarUrl,
        permissions: raw.permissions as PermissionKey[],
      },
    ];
  })
) as Record<DemoRole, RoleProfile>;

export function hasPermission(role: DemoRole, permission?: PermissionKey): boolean {
  if (!permission) return true;
  return ROLE_PROFILES[role].permissions.includes(permission);
}

export function isOrgWideRole(role: DemoRole): boolean {
  return ROLE_PROFILES[role].orgWide;
}

export function getDeniedReason(role: DemoRole, permission: PermissionKey): string {
  const def = PERMISSION_DEFINITIONS.find((p) => p.key === permission);
  const label = def?.label ?? permission;
  const requiredRoles = ALL_ROLES.filter((r) => hasPermission(r, permission));
  const preview = requiredRoles.slice(0, 3).map((r) => ROLE_PROFILES[r].shortLabel).join(', ');
  return `${role} does not have "${label}" permission. Available to: ${preview}${requiredRoles.length > 3 ? ` (+${requiredRoles.length - 3})` : ''}.`;
}

export function getSectionRequiredPermission(sectionId: SidebarSectionId): PermissionKey | undefined {
  switch (sectionId) {
    case 'overview':
      return undefined;
    case 'clients':
      return 'clients:view';
    case 'campaigns':
      return 'campaigns:view';
    case 'analytics':
      return 'analytics:view';
    case 'leads':
      return 'crm:view';
    case 'content':
      return 'content:view';
    case 'reports':
      return 'reports:export';
    case 'approvals':
      return 'campaigns:view';
    case 'automation':
      return 'automation:manage';
    case 'ai-copilot':
      return 'copilot:use';
    case 'integrations':
      return 'integrations:manage';
    case 'billing':
      return 'billing:view';
    case 'team-roles':
      return 'team:view';
    case 'admin':
      return 'security:audit';
    case 'settings':
      return 'security:audit';
  }
}
