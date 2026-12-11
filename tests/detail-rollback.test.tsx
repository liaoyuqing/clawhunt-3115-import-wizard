import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getBatch } from '../src/api/client';
import type { CurrentUser, ImportBatch } from '../src/api/types';
import ImportDetailPage from '../src/pages/ImportDetailPage';
import { PermissionProvider } from '../src/lib/permissions';

vi.mock('../src/api/client', () => ({
  getBatch: vi.fn(),
  rollbackImport: vi.fn(),
}));

const batch: ImportBatch = {
  id: 'imp-a1c9f204',
  batchNo: 'A1C9F204-7E31',
  sourceType: 'member_csv',
  fileName: 'members_20261209.csv',
  spaceId: 'sp-sh-01',
  spaceName: '上海总部会员空间',
  status: 'completed',
  counts: { create: 96, update: 18, skip: 4, error: 2, total: 120 },
  operator: '林小满',
  createdAt: '2026-12-09T02:20:00.000Z',
  updatedAt: '2026-12-09T02:52:00.000Z',
  completedAt: '2026-12-09T02:52:00.000Z',
  rollbackDeadline: '2027-12-12T02:20:00.000Z',
  timeline: [
    { key: 'upload', time: '2026-12-09T02:20:00.000Z', title: '上传并解析文件', description: '解析 120 行', state: 'done' },
    { key: 'reconcile', time: '2026-12-09T02:52:00.000Z', title: '对账完成', description: '写入 114 条', state: 'done' },
  ],
  report: [
    { code: 'ROW_TOTAL', label: '行数对账', status: 'pass', detail: '120 行全部处理' },
    { code: 'ERROR_SKIPPED', label: '错误行跳过', status: 'fail', detail: '2 行错误已跳过' },
  ],
  reportAvailable: true,
  downloadUrl: '/reports/import-report-sample.xlsx',
};

function user(role: 'admin' | 'viewer'): CurrentUser {
  return {
    id: 'u1',
    name: role === 'admin' ? '林小满' : '外部审计',
    role,
    roleLabel: role === 'admin' ? '空间管理员' : '只读访客',
    permissions: role === 'admin' ? ['import:read', 'import:upload', 'import:commit', 'import:rollback'] : ['import:read'],
  };
}

function renderDetail(role: 'admin' | 'viewer') {
  return render(
    <PermissionProvider value={{ user: user(role), loading: false, error: null }}>
      <ImportDetailPage batchId={batch.id} />
    </PermissionProvider>,
  );
}

describe('AC4 回滚入口的权限渲染', () => {
  beforeEach(() => {
    vi.mocked(getBatch).mockResolvedValue(batch);
  });

  it('无 import:rollback 权限时详情页不渲染回滚按钮', async () => {
    renderDetail('viewer');
    await screen.findByRole('heading', { name: /批次 A1C9F204-7E31/ });

    expect(screen.queryByTestId('rollback-card')).not.toBeInTheDocument();
    expect(screen.queryByTestId('rollback-open')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '发起回滚' })).not.toBeInTheDocument();
  });

  it('具备 import:rollback 权限时渲染回滚入口', async () => {
    renderDetail('admin');
    await screen.findByRole('heading', { name: /批次 A1C9F204-7E31/ });

    expect(screen.getByTestId('rollback-card')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '发起回滚' })).toBeEnabled();
  });

  it('详情页展示状态时间线与对账检查项', async () => {
    renderDetail('admin');
    await waitFor(() => expect(screen.getByText('状态时间线')).toBeInTheDocument());

    expect(screen.getByText('上传并解析文件')).toBeInTheDocument();
    expect(screen.getByText('对账完成')).toBeInTheDocument();
    expect(screen.getByText('行数对账')).toBeInTheDocument();
    expect(screen.getByText('错误行跳过')).toBeInTheDocument();
  });

  it('已过回滚截止时间时按钮禁用并展示截止时间', async () => {
    vi.mocked(getBatch).mockResolvedValue({
      ...batch,
      rollbackDeadline: '2026-01-01T00:00:00.000Z',
    });
    renderDetail('admin');
    await screen.findByRole('heading', { name: /批次 A1C9F204-7E31/ });

    expect(screen.getByText('发起回滚').closest('.t-button')).toHaveClass('t-is-disabled');
    expect(screen.getByText(/已超过回滚截止时间/)).toBeInTheDocument();
  });
});
