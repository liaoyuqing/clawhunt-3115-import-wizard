import type { MappingEntry } from '../api/types';

export interface TargetField {
  key: string;
  label: string;
  required: boolean;
}

export const TARGET_FIELDS: TargetField[] = [
  { key: 'member_no', label: '会员编号', required: true },
  { key: 'company_name', label: '企业名称', required: true },
  { key: 'mobile', label: '手机号', required: true },
  { key: 'level', label: '会员等级', required: false },
  { key: 'joined_at', label: '入会日期', required: false },
  { key: 'credit_code', label: '统一社会信用代码', required: false },
];

export const REQUIRED_FIELDS = TARGET_FIELDS.filter((field) => field.required);

export function targetLabel(key: string | null): string {
  if (!key) return '忽略';
  return TARGET_FIELDS.find((field) => field.key === key)?.label ?? key;
}

export function mappedTargets(mapping: MappingEntry[]): Set<string> {
  return new Set(mapping.map((entry) => entry.target).filter((value): value is string => Boolean(value)));
}

export function missingRequired(mapping: MappingEntry[]): TargetField[] {
  const mapped = mappedTargets(mapping);
  return REQUIRED_FIELDS.filter((field) => !mapped.has(field.key));
}
