import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listImports } from '../src/api/client';
import type { CurrentUser, ImportBatch } from '../src/api/types';
import ImportListPage from '../src/pages/ImportListPage';
import { PermissionProvider } from '../src/lib/permissions';

vi.mock('../src/api/client', () => ({
  listImports: vi.fn(),
}));

const admin: CurrentUser = {
  id: 'u1',
  name: '林小满',
  role: 'admin',
  roleLabel: '空间管理员',
  permissions: ['import:read', 'import:upload', 'import:commit', 'import:rollback'],
};

const rows: ImportBatch[] = [
  {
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
    rollbackDeadline: '2026-12-12T02:20:00.000Z',
    timeline: [],
    report: [],
    reportAvailable: true,
    downloadUrl: '/reports/import-report-sample.xlsx',
  },
  {
    id: 'imp-5f2d90ac',
    batchNo: '5F2D90AC-1188',
    sourceType: 'offline_xlsx',
    fileName: 'winter_event_signup.xlsx',
    spaceId: 'sp-sh-01',
    spaceName: '上海总部会员空间',
    status: 'validation_failed',
    counts: { create: 0, update: 0, skip: 0, error: 37, total: 120 },
    operator: '陈屿',
    createdAt: '2026-12-08T06:40:00.000Z',
    updatedAt: '2026-12-08T06:58:00.000Z',
    completedAt: null,
    rollbackDeadline: '2026-12-11T06:40:00.000Z',
    timeline: [],
    report: [],
    reportAvailable: false,
    downloadUrl: '/reports/import-report-sample.xlsx',
  },
];

function renderPage() {
  return render(
    <PermissionProvider value={{ user: admin, loading: false, error: null }}>
      <ImportListPage />
    </PermissionProvider>,
  );
}

describe('批次列表状态', () => {
  beforeEach(() => {
    vi.mocked(listImports).mockResolvedValue({ items: [], total: 0 });
  });

  it('加载中展示骨架屏而不是空态', async () => {
    let resolve: (value: { items: ImportBatch[]; total: number }) => void = () => {};
    vi.mocked(listImports).mockReturnValue(
      new Promise((res) => {
        resolve = res;
      }),
    );
    renderPage();

    expect(screen.getByTestId('list-loading')).toBeInTheDocument();
    resolve({ items: [], total: 0 });
    await waitFor(() => expect(screen.queryByTestId('list-loading')).not.toBeInTheDocument());
  });

  it('空列表展示空态与清空筛选按钮', async () => {
    renderPage();
    expect(await screen.findByText('没有符合筛选条件的导入批次')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '新建导入' })).toBeInTheDocument();
  });

  it('有数据时展示批次号前 8 位、状态、计数与操作', async () => {
    vi.mocked(listImports).mockResolvedValue({ items: rows, total: 2 });
    renderPage();

    expect(await screen.findByText('A1C9F204')).toBeInTheDocument();
    expect(screen.getByText('5F2D90AC')).toBeInTheDocument();
    expect(screen.getByText('已完成')).toBeInTheDocument();
    expect(screen.getByText('校验失败')).toBeInTheDocument();
    expect(screen.getAllByText('查看详情')).toHaveLength(2);
    expect(screen.getByText('共 2 条批次')).toBeInTheDocument();
    expect(screen.getByText('winter_event_signup.xlsx')).toBeInTheDocument();
  });

  it('接口失败展示错误提示与重试入口', async () => {
    vi.mocked(listImports).mockRejectedValue(new Error('网络不可用'));
    renderPage();

    expect(await screen.findByText(/批次列表加载失败：网络不可用/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重试' })).toBeInTheDocument();
  });
});
