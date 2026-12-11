import type { ImportStatus, RowAction, SourceType } from '../api/types';

export interface StatusMeta {
  label: string;
  theme: 'default' | 'primary' | 'success' | 'warning' | 'danger';
}

export const STATUS_META: Record<ImportStatus, StatusMeta> = {
  draft: { label: '待上传', theme: 'default' },
  importing: { label: '导入中', theme: 'primary' },
  completed: { label: '已完成', theme: 'success' },
  validation_failed: { label: '校验失败', theme: 'danger' },
  rolled_back: { label: '已回滚', theme: 'warning' },
};

export const SOURCE_LABELS: Record<SourceType, string> = {
  member_csv: '会员主数据 CSV',
  crm_package: 'CRM 增量包',
  offline_xlsx: '线下活动名单 XLSX',
};

export const SOURCE_HINTS: Record<SourceType, string> = {
  member_csv: '从会员中台导出的会员主数据，按会员编号去重。',
  crm_package: 'CRM 每日增量包，含新增与变更会员。',
  offline_xlsx: '招商活动收集的线下名单，需要人工核对列映射。',
};

export const ACTION_LABELS: Record<RowAction, string> = {
  create: '新增',
  update: '更新',
  skip: '跳过',
  error: '错误',
};

export const ACTION_THEME: Record<RowAction, 'success' | 'primary' | 'default' | 'danger'> = {
  create: 'success',
  update: 'primary',
  skip: 'default',
  error: 'danger',
};

export const ISSUE_LABELS: Record<string, string> = {
  E1001: '会员编号为空',
  E1002: '手机号格式不正确',
  E1003: '企业名称为空',
  E1004: '会员等级不在字典内',
  E1005: '内容无变化已跳过',
};

export const ISSUE_LABELS_KEYS = Object.keys(ISSUE_LABELS);
