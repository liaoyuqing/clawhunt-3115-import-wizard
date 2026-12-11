import { expect } from '@playwright/test';

const baseUrl = process.env.BASE_URL;
if (!baseUrl) {
  console.error('未设置 BASE_URL：先 npm run build 与 npm run preview，再把预览地址（协议 + 主机 + :4191）写入环境变量 BASE_URL。');
  process.exit(1);
}
export const BASE = baseUrl.replace(/\/$/, '');

export const CSV = Buffer.from(
  [
    '会员编号,企业名称,手机号,会员等级,入会日期',
    'M-2001,青禾咖啡（虚构）,13800000001,金卡,2026-01-12',
    'M-2002,远山文创（虚构）,1380000000X,银卡,2026-02-03',
    'M-2003,云栖书店（虚构）,13800000003,金卡,2025-11-20',
  ].join('\n'),
  'utf8',
);

export async function openList(page, role = 'admin') {
  await page.goto(`${BASE}/data/imports?role=${role}`, { waitUntil: 'networkidle' });
  await expect(page.getByText('导入中心').first()).toBeVisible();
}

export async function startWizard(page) {
  await page.getByRole('button', { name: '新建导入' }).click();
  await expect(page.getByText('选择来源类型与所属空间')).toBeVisible();
}

export async function selectSource(page) {
  await page.getByRole('radio', { name: /会员主数据 CSV/ }).click();
  await page.getByRole('radio', { name: /上海总部会员空间/ }).click();
  await expect(page.getByTestId('prereq-list')).toBeVisible();
}

export async function nextFromSource(page) {
  await page.getByTestId('source-next').click();
  await expect(page.getByText('上传导入文件')).toBeVisible();
}

export async function upload(page) {
  await page.setInputFiles('[data-testid="file-input"]', {
    name: 'members_20261211.csv',
    mimeType: 'text/csv',
    buffer: CSV,
  });
  await expect(page.getByText(/解析完成：/)).toBeVisible({ timeout: 20000 });
}

export async function toMapping(page) {
  await page.getByTestId('upload-next').click();
  await expect(page.getByText('选择工作表并确认列映射')).toBeVisible();
}

export async function assignMobile(page) {
  const row = page.getByTestId('unmatched-联系方式');
  await row.locator('.t-select').click();
  await page.locator('.t-select-option', { hasText: '手机号（必填）' }).last().click();
  await expect(page.getByTestId('mapping-next')).not.toHaveClass(/t-is-disabled/);
}

export async function toPreview(page) {
  await page.getByTestId('mapping-next').click();
  await expect(page.getByText('预演校验结果')).toBeVisible({ timeout: 20000 });
}

export async function openCommitDialog(page) {
  await page.getByTestId('preview-next').click();
  await expect(page.getByText('确认正式导入')).toBeVisible();
  await page.getByTestId('open-commit-dialog').click();
  await expect(page.locator('.t-dialog__confirm')).toBeVisible();
}

export async function confirmImport(page) {
  await page.locator('.t-dialog__confirm').click();
  await expect(page.getByTestId('job-panel')).toBeVisible({ timeout: 15000 });
}

export async function waitReport(page) {
  await expect(page.getByText('导入结果与对账报告')).toBeVisible({ timeout: 45000 });
}

export async function openDetail(page) {
  await page.getByTestId('view-detail').click();
  await expect(page.getByText('状态时间线')).toBeVisible({ timeout: 15000 });
}

export async function openRollbackDialog(page) {
  await page.getByTestId('rollback-open').click();
  await expect(page.locator('.t-dialog__confirm')).toBeVisible();
}
