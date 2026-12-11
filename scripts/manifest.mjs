import { createHash } from 'node:crypto';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve('.');
const EVIDENCE = path.join(ROOT, 'evidence');

const DESCRIPTIONS = {
  '01-step1-source.png': '步骤 1 选择来源：来源类型三卡片（会员主数据 CSV 选中）、所属空间「上海总部会员空间 / 条件满足」，前置条件四项全部绿色通过，底部「下一步：上传文件」可用',
  '02-step2-upload.png': '步骤 2 上传文件：拖拽区提示 20 MB 上限，已选 members_20261211.csv（247 B，已通过大小与格式校验），解析完成 2 个工作表共 206 行（会员主表 120 行 / 会员标签 86 行）',
  '03-step3-mapping.png': '步骤 3 字段映射：三栏已匹配 3 / 未匹配 2 / 缺失必填 1（手机号），顶部橙色提示「缺失 1 个必填字段映射」，底部「下一步：预演校验」为浅色禁用态并提示「还有 1 个必填字段未映射，无法进入下一步」',
  '04-step4-preview.png': '步骤 4 预演校验：五张计数卡（新增 3 / 更新 2 / 跳过 1 / 错误 2 / 总计 8），校验动作与问题代码两个筛选器，第 4 行更新展开显示 2 项字段差异（企业名称、会员等级），错误行显示 E1002 / E1001 与中文说明',
  '05-step5-commit.png': '步骤 5 正式导入：确认弹窗显示新增 3 / 更新 2 / 跳过 1 / 错误 2 与已勾选的「跳过错误行，继续写入其余行」，底部「返回检查 / 确认导入」；背后页面可见导入范围、错误行处理、回滚窗口三行说明',
  '06-step6-report.png': '步骤 6 对账报告：顶部绿色「导入完成：新增 3 条，更新 2 条，跳过 1 条，错误 2 条」，8 项检查按通过（6 项）/ 失败（企业名称重复检查）/ 跳过（外部征信校验）三种图标展示，「下载对账报告（XLSX）」与「查看批次详情」',
  '07-detail-rollback.png': '批次详情 + 回滚弹窗：批次 3FA4F499-W001 已完成，状态时间线与对账报告在底层；弹窗已填回滚原因 17/200 字，批次号输入 WRONG123 不匹配，红色提示「批次号前 8 位不匹配，确认按钮保持禁用」，确认按钮为禁用态',
  '08-list-data.png': '批次列表数据态：6 条批次，列为批次号前 8 位、来源类型、文件名、状态标签、新增/更新/错误计数、操作人、创建时间与查看详情',
  '09-list-loading.png': '批次列表加载态：表格骨架屏，身份已就绪（右上角 林小满 · 空间管理员），不出现空态文案',
  '10-list-empty.png': '批次列表空态：筛选「线下活动名单 XLSX」+「已完成」后展示「没有符合筛选条件的导入批次」与重置入口',
  '11-validation-failed.png': '校验失败批次详情：状态标签「校验失败」，错误计数高亮，时间线与对账区提示校验失败批次未进入正式导入，回滚入口置灰',
  '12-submit-failed.png': '提交失败：取消「跳过错误行」后确认导入，页面红色告警说明仍有错误行未处理，第 5 步停留可重试',
  '13-rollback-success.png': '回滚成功：详情页绿色提示回滚成功（新增数据已删除、更新前快照已恢复、写入审计日志），状态标签变为已回滚，时间线追加回滚节点',
  '14-rollback-failure.png': '回滚失败：弹窗内红色提示该批次已生成下游对账凭证需财务复核，批次状态仍为已完成',
};

function pngSize(buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const files = (await readdir(EVIDENCE)).filter((name) => name.endsWith('.png')).sort();
const rows = [];
const generatedAt = new Date().toISOString();

for (const name of files) {
  const full = path.join(EVIDENCE, name);
  const buffer = await readFile(full);
  const size = pngSize(buffer);
  const bytes = (await stat(full)).size;
  const sha256 = createHash('sha256').update(buffer).digest('hex');
  rows.push(`| ${name} | ${size.width} | ${size.height} | ${bytes} | ${sha256} | ${DESCRIPTIONS[name] ?? ''} |`);
}

const doc = [
  '# 截图清单（MANIFEST）',
  '',
  `- 采集时间：${generatedAt}`,
  '- 采集方式：Playwright（Chromium，viewport 1440x1000，deviceScaleFactor 1，fullPage 截图），脚本 scripts/screenshots.mjs 与 scripts/ac-states.mjs',
  '- 运行对象：npm run build 产物经 npm run preview 提供（MSW 在浏览器内 mock 全部接口，无外部网络请求）',
  '- 本文件由 scripts/manifest.mjs 依据实际文件字节生成，宽高/字节/sha256 均为实测值',
  '- 全部数据虚构',
  '',
  '| 文件 | 宽度 | 高度 | 字节 | sha256 | 画面状态 |',
  '| --- | --- | --- | --- | --- | --- |',
  ...rows,
  '',
].join('\n');

await writeFile(path.join(EVIDENCE, 'MANIFEST.md'), doc, 'utf8');
console.log(`manifest: ${rows.length} 张截图，写入 evidence/MANIFEST.md`);