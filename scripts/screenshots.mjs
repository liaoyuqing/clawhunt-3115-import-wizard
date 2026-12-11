import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from '@playwright/test';
import {
  assignMobile,
  confirmImport,
  nextFromSource,
  openCommitDialog,
  openDetail,
  openList,
  openRollbackDialog,
  selectSource,
  startWizard,
  toMapping,
  toPreview,
  upload,
  waitReport,
} from './flow.mjs';

const OUT = process.env.EVIDENCE_DIR ?? path.resolve('evidence');

async function shot(page, name, fullPage = true) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, name), fullPage });
  console.log('saved', name);
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
  });
  const page = await context.newPage();

  await openList(page);
  await startWizard(page);

  await selectSource(page);
  await shot(page, '01-step1-source.png');

  await nextFromSource(page);
  await upload(page);
  await shot(page, '02-step2-upload.png');

  await toMapping(page);
  await shot(page, '03-step3-mapping.png');

  await assignMobile(page);
  await toPreview(page);
  const firstUpdate = page.locator('.t-table__body tr', { hasText: '更新' }).first();
  const expand = firstUpdate.locator('.t-table__expand-box, .t-table__row-expand-icon').first();
  if (await expand.count()) {
    await expand.click().catch(() => {});
    await page.waitForTimeout(300);
  }
  await shot(page, '04-step4-preview.png');

  await openCommitDialog(page);
  await shot(page, '05-step5-commit.png');

  await confirmImport(page);
  await waitReport(page);
  await shot(page, '06-step6-report.png');

  await openDetail(page);
  await openRollbackDialog(page);
  await page.getByTestId('rollback-reason').fill('来源文件手机号列错位，需要整批回滚');
  await page.locator('.t-dialog .t-input__inner').fill('WRONG123');
  await shot(page, '07-detail-rollback.png');

  await context.close();
  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
