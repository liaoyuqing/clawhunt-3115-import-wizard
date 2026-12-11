import { createContext, useContext, type ReactNode } from 'react';
import type { CurrentUser, PermissionCode, Role } from '../api/types';

export interface PermissionState {
  user: CurrentUser | null;
  loading: boolean;
  error: string | null;
}

const EMPTY: PermissionState = { user: null, loading: true, error: null };

const PermissionContext = createContext<PermissionState>(EMPTY);

export function PermissionProvider({ value, children }: { value: PermissionState; children: ReactNode }) {
  return <PermissionContext.Provider value={value}>{children}</PermissionContext.Provider>;
}

export function usePermissions(): PermissionState {
  return useContext(PermissionContext);
}

export function hasPermission(state: PermissionState, code: PermissionCode): boolean {
  return Boolean(state.user?.permissions.includes(code));
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: '空间管理员',
  operator: '导入专员',
  viewer: '只读访客',
};
