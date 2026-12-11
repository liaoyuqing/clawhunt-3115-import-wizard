import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  commitImport,
  createImport,
  getJob,
  getReport,
  getSpaces,
  previewImport,
  uploadImport,
} from '../src/api/client';
import type {
  CurrentUser,
  ImportReport,
  JobState,
  PreviewResult,
  SheetInfo,
  UploadResponse,
} from '../src/api/types';
import ImportWizardPage from '../src/pages/ImportWizardPage';
import { PermissionProvider } from '../src/lib/permissions';

vi.mock('../src/api/client', () => ({
  getSpaces: vi.fn(),
  createImport: vi.fn(),
  uploadImport: vi.fn(),
  previewImport: vi.fn(),
  commitImport: vi.fn(),
  getJob: vi.fn(),
  getReport: vi.fn(),
}));

const admin: CurrentUser = {
  id: 'u1',
  name: '林小满',
  role: 'admin',
  roleLabel: '空间管理员',
  permissions: ['import:read', 'import:upload', 'import:commit', 'import:rollback'],
};

const spaces = [
  {
    id: 'sp-sh-01',
    name: '上海总部会员空间',
    ready: true,
    prerequisites: [
      { key: 'dict', label: '会员等级字典已同步', ok: true, hint: '最近同步 2026-12-11 09:00' },
      { key: 'quota', label: '本月导入配额充足', ok: true, hint: '剩余 42 万行' },
    ],
  },
];

const sheets: SheetInfo[] = [
  {
    name: '会员主表',
    rows: 120,
    columns: [
      { column: '会员编号', sample: 'M-1001', suggestedTarget: 'member_no' },
      { column: '企业名称', sample: '青禾咖啡（虚构）', suggestedTarget: 'company_name' },
      { column: '手机号', sample: '13800000001', suggestedTarget: 'mobile' },
      { column: '会员等级', sample: '金卡', suggestedTarget: 'level' },
    ],
  },
];

const preview: PreviewResult = {
  importId: 'imp-new',
  counts: { create: 96, update: 18, skip: 4, error: 2, total: 120 },
  validatedAt: '2026-12-11T10:00:00.000Z',
  rows: [
    {
      line: 2,
      memberNo: 'M-1001',
      company: '青禾咖啡（虚构）',
      mobile: '13800000001',
      action: 'create',
      issueCode: null,
      issueMessage: null,
      rawValue: null,
      diff: [],
    },
    {
      line: 3,
      memberNo: 'M-1002',
      company: '远山文创（虚构）',
      mobile: '1380000000X',
      action: 'error',
      issueCode: 'E1002',
      issueMessage: '手机号格式不正确，应为 11 位数字',
      rawValue: '1380000000X',
      diff: [],
    },
  ],
};

const runningJob: JobState = {
  jobId: 'job-1',
  importId: 'imp-new',
  status: 'running',
  percent: 50,
  processed: 57,
  total: 114,
  message: '正在写入会员主数据',
};

const completedJob: JobState = { ...runningJob, status: 'completed', percent: 100, processed: 114, message: '导入完成，正在生成对账报告' };

const report: ImportReport = {
  importId: 'imp-new',
  checks: [
    { code: 'ROW_TOTAL', label: '行数对账', status: 'pass', detail: '120 行全部处理' },
    { code: 'ERROR_SKIPPED', label: '错误行跳过', status: 'fail', detail: '2 行错误已跳过' },
    { code: 'SNAPSHOT', label: '更新快照归档', status: 'skip', detail: '本批次无快照归档需求' },
  ],
  counts: { create: 96, update: 18, skip: 4, error: 2, total: 120 },
  downloadUrl: '/reports/import-report-sample.xlsx',
  generatedAt: '2026-12-11T10:05:00.000Z',
};

function renderWizard() {
  return render(
    <PermissionProvider value={{ user: admin, loading: false, error: null }}>
      <ImportWizardPage />
    </PermissionProvider>,
  );
}

describe('AC2 六步向导：2 秒轮询完成后自动进入第 6 步', () => {
  beforeEach(() => {
    vi.mocked(getSpaces).mockResolvedValue(spaces);
    vi.mocked(createImport).mockResolvedValue({ id: 'imp-new', batchNo: 'B7D3E901-A002' });
    vi.mocked(uploadImport).mockResolvedValue({
      importId: 'imp-new',
      sheets,
      parsedRows: 120,
    } satisfies UploadResponse);
    vi.mocked(previewImport).mockResolvedValue(preview);
    vi.mocked(commitImport).mockResolvedValue({ jobId: 'job-1' });
    vi.mocked(getJob).mockResolvedValueOnce(runningJob).mockResolvedValueOnce(completedJob);
    vi.mocked(getReport).mockResolvedValue(report);
  });

  it('从第 1 步走到第 6 步，轮询完成后展示对账报告', async () => {
    renderWizard();

    fireEvent.click(await screen.findByRole('radio', { name: /会员主数据 CSV/ }));
    fireEvent.click(await screen.findByRole('radio', { name: /上海总部会员空间/ }));
    fireEvent.click(screen.getByTestId('source-next'));

    expect(await screen.findByText('上传导入文件')).toBeInTheDocument();
    const file = new File(['member_no,company_name,mobile\nM-1001,青禾咖啡,13800000001'], 'members_20261211.csv', {
      type: 'text/csv',
    });
    fireEvent.change(screen.getByTestId('file-input'), { target: { files: [file] } });

    expect(await screen.findByText(/解析完成：1 个工作表/)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('upload-next'));

    expect(await screen.findByText('选择工作表并确认列映射')).toBeInTheDocument();
    const mappingNext = screen.getByTestId('mapping-next');
    expect(mappingNext).toBeEnabled();
    fireEvent.click(mappingNext);

    expect(await screen.findByText('预演校验结果')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('preview-next'));

    expect(await screen.findByText('确认正式导入')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('open-commit-dialog'));
    fireEvent.click(await screen.findByText('确认导入'));

    expect(await screen.findByTestId('job-panel')).toBeInTheDocument();
    expect(screen.getByTestId('job-panel')).toHaveTextContent('每 2 秒刷新一次进度');

    expect(
      await screen.findByText('导入结果与对账报告', undefined, { timeout: 12000 }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('report-checks')).toHaveTextContent('行数对账');
    expect(screen.getByTestId('download-report')).toHaveAttribute('href', '/reports/import-report-sample.xlsx');
    expect(vi.mocked(getJob).mock.calls.length).toBe(2);
    expect(vi.mocked(getReport)).toHaveBeenCalledWith('imp-new');
  }, 30000);
});
