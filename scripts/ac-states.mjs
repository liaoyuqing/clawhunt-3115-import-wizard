import { chromium } from 'playwright';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';
import {
  BASE, openList, startWizard, selectSource, nextFromSource, upload, toMapping,
  assignMobile, toPreview, openCommitDialog, confirmImport, waitReport,
} from './flow.mjs';

const out = (name) => fileURLToPath(new URL('../evidence/' + name, import.meta.url));
const shot = async (page, name) => {
  await page.screenshot({ path: out(name), fullPage: true });
  console.log('saved', name);
};

const browser = await chromium.launch({ channel: undefined });

// 08 列表（数据态）
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await openList(page);
  await expect(page.getByText('共 6 条批次')).toBeVisible();
  await shot(page, '08-list-data.png');
  await page.close();
}

// 09 列表（加载骨架）
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(BASE + '/data/imports?role=admin&state=loading', { waitUntil: 'networkidle' });
  await page.waitForSelector('.user-chip >> text=林小满', { timeout: 8000 });
  await page.waitForSelector('[data-testid="list-loading"]', { timeout: 8000 });
  await shot(page, '09-list-loading.png');
  await page.close();
}

// 10 列表（空结果）
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await openList(page);
  await page.locator('.filter-item .t-select').first().click();
  await page.locator('.t-select-option', { hasText: '线下活动名单 XLSX' }).last().click();
  await page.locator('.filter-item .t-select').nth(1).click();
  await page.locator('.t-select-option', { hasText: '已完成' }).last().click();
  await expect(page.getByText('没有符合筛选条件的导入批次')).toBeVisible();
  await shot(page, '10-list-empty.png');
  await page.close();
}

// 11 校验失败批次详情
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(BASE + '/data/imports/imp-5f2d90ac?role=admin', { waitUntil: 'networkidle' });
  await expect(page.locator('h1').getByText('5F2D90AC-1188')).toBeVisible();
  await expect(page.getByText('校验失败').first()).toBeVisible();
  await shot(page, '11-validation-failed.png');
  await page.close();
}

// 12 提交失败（未跳过错误行 -> 422）
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await openList(page);
  await startWizard(page);
  await selectSource(page);
  await nextFromSource(page);
  await upload(page);
  await toMapping(page);
  await assignMobile(page);
  await toPreview(page);
  await openCommitDialog(page);
  await page.locator('.t-dialog .t-checkbox').click();
  await page.locator('.t-dialog__confirm').click();
  await expect(page.getByText(/导入提交失败/)).toBeVisible({ timeout: 15000 });
  await page.waitForSelector('.t-dialog', { state: 'hidden' }).catch(() => {});
  await page.waitForTimeout(600);
  await shot(page, '12-submit-failed.png');
  await page.close();
}

// 13 回滚成功
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(BASE + '/data/imports/imp-a1c9f204?role=admin', { waitUntil: 'networkidle' });
  await page.getByTestId('rollback-open').click();
  await page.getByTestId('rollback-reason').fill('来源文件手机号列错位，需整批回滚后重新导入');
  await page.locator('.t-dialog .t-input__inner').fill('a1c9f204');
  await page.locator('.t-dialog__confirm').click();
  await expect(page.getByText(/回滚成功/)).toBeVisible({ timeout: 15000 });
  await shot(page, '13-rollback-success.png');
  await page.close();
}

// 14 回滚失败（下游凭证已生成，接口拒绝）
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(BASE + '/data/imports/imp-e2b7f45a?role=admin', { waitUntil: 'networkidle' });
  await page.getByTestId('rollback-open').click();
  await page.getByTestId('rollback-reason').fill('发现企业全称列存在合并单元格，需回滚');
  await page.locator('.t-dialog .t-input__inner').fill('E2B7F45A');
  await page.locator('.t-dialog__confirm').click();
  await expect(page.getByText(/回滚失败/)).toBeVisible({ timeout: 15000 });
  await shot(page, '14-rollback-failure.png');
  await page.close();
}

await browser.close();
console.log('ac states done');
