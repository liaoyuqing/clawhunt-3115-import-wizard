import type { CheckStatus } from '../api/types';

export const REPORT_ICONS: Record<CheckStatus, string> = { pass: '✓', fail: '✕', skip: '–' };

export const REPORT_LABELS: Record<CheckStatus, string> = { pass: '通过', fail: '失败', skip: '跳过' };
