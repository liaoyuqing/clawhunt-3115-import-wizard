import type {
  ImportBatch,
  ImportCounts,
  ImportSpace,
  PreviewRow,
  ReportCheck,
  SheetInfo,
  SourceType,
  TimelineEvent,
} from '../api/types';

export const COMPLETED_CHECKS: ReportCheck[] = [
  { code: 'row_count', label: '解析行数与文件一致', status: 'pass', detail: '文件行数与解析结果一致，无格式异常行' },
  { code: 'create_count', label: '新增计数与预演一致', status: 'pass', detail: '预演新增数与实际写入数一致' },
  { code: 'update_count', label: '更新计数与预演一致', status: 'pass', detail: '预演更新数与实际写入数一致' },
  { code: 'skip_count', label: '跳过行已记录原因', status: 'pass', detail: '跳过行均记录原因（内容无变化 / 编号重复）' },
  { code: 'error_skipped', label: '错误行已跳过', status: 'pass', detail: '错误行已按选项跳过，未写入会员库' },
  { code: 'member_unique', label: '会员编号唯一性', status: 'pass', detail: '写入后会员编号无重复' },
  {
    code: 'company_duplicate',
    label: '企业名称重复检查',
    status: 'fail',
    detail: '2 家企业名称重复，已按“保留最新”策略处理，需人工复核',
  },
  { code: 'credit_check', label: '外部征信校验', status: 'skip', detail: '客户未启用外部征信校验' },
];

export const SPACES: ImportSpace[] = [
  {
    id: 'sp-sh-01',
    name: '上海总部会员空间',
    ready: true,
    prerequisites: [
      { key: 'space', label: '所属空间已开通导入能力', ok: true, hint: '空间状态：正常' },
      { key: 'template', label: '导入模板已发布', ok: true, hint: '模板版本 v3.2（2026-11-28 发布）' },
      { key: 'dict', label: '字段字典已同步', ok: true, hint: '会员等级字典 6 项，已同步' },
      { key: 'running', label: '当前无进行中的导入批次', ok: true, hint: '进行中批次 0 个' },
    ],
  },
  {
    id: 'sp-hz-02',
    name: '杭州分会空间',
    ready: false,
    prerequisites: [
      { key: 'space', label: '所属空间已开通导入能力', ok: true, hint: '空间状态：正常' },
      { key: 'template', label: '导入模板已发布', ok: false, hint: '模板 v2.6 草稿待审核，暂不可用' },
      { key: 'dict', label: '字段字典已同步', ok: true, hint: '会员等级字典 4 项，已同步' },
      { key: 'running', label: '当前无进行中的导入批次', ok: true, hint: '进行中批次 0 个' },
    ],
  },
];

export const SHEETS: SheetInfo[] = [
  {
    name: '会员主表',
    rows: 120,
    columns: [
      { column: '会员编号', sample: 'M202600118', suggestedTarget: 'member_no' },
      { column: '企业全称', sample: '星野文创', suggestedTarget: 'company_name' },
      { column: '联系方式', sample: '138****2201', suggestedTarget: null },
      { column: '会员等级', sample: '金卡', suggestedTarget: 'level' },
      { column: '备注', sample: '2026 冬季招商会签到', suggestedTarget: null },
    ],
  },
  {
    name: '会员标签',
    rows: 86,
    columns: [
      { column: '标签编码', sample: 'TAG-018', suggestedTarget: null },
      { column: '标签名称', sample: '年度活跃', suggestedTarget: null },
      { column: '会员编号', sample: 'M202600118', suggestedTarget: 'member_no' },
    ],
  },
];

export const PREVIEW_ROWS: PreviewRow[] = [
  {
    line: 2,
    memberNo: 'M202600118',
    company: '星野文创',
    mobile: '138****2201',
    action: 'create',
    issueCode: null,
    issueMessage: null,
    rawValue: null,
    diff: [],
  },
  {
    line: 3,
    memberNo: 'M202600121',
    company: '云栖商贸',
    mobile: '139****3087',
    action: 'create',
    issueCode: null,
    issueMessage: null,
    rawValue: null,
    diff: [],
  },
  {
    line: 4,
    memberNo: 'M202500067',
    company: '拾光餐饮',
    mobile: '137****6612',
    action: 'update',
    issueCode: null,
    issueMessage: null,
    rawValue: null,
    diff: [
      { field: '企业名称', before: '拾光餐饮', after: '拾光餐饮（上海）' },
      { field: '会员等级', before: '银卡', after: '金卡' },
    ],
  },
  {
    line: 5,
    memberNo: 'M202600124',
    company: '北辰供应链',
    mobile: '1380000',
    action: 'error',
    issueCode: 'E1002',
    issueMessage: '手机号格式不正确，应为 11 位数字或以 * 掩码的 11 位号码',
    rawValue: '1380000',
    diff: [],
  },
  {
    line: 6,
    memberNo: 'M202600125',
    company: '青禾教育',
    mobile: '136****7742',
    action: 'create',
    issueCode: null,
    issueMessage: null,
    rawValue: null,
    diff: [],
  },
  {
    line: 7,
    memberNo: 'M202500031',
    company: '澜山设计',
    mobile: '135****8890',
    action: 'skip',
    issueCode: 'E1005',
    issueMessage: '会员编号已存在且本次内容无变化，按规则跳过',
    rawValue: 'M202500031',
    diff: [],
  },
  {
    line: 8,
    memberNo: 'M202500044',
    company: '序川咨询',
    mobile: '133****5124',
    action: 'update',
    issueCode: null,
    issueMessage: null,
    rawValue: null,
    diff: [{ field: '企业名称', before: '序川咨询', after: '序川咨询（集团）' }],
  },
  {
    line: 9,
    memberNo: '',
    company: '未具名工作室',
    mobile: '131****9034',
    action: 'error',
    issueCode: 'E1001',
    issueMessage: '会员编号为空，无法定位唯一记录',
    rawValue: '(空)',
    diff: [],
  },
];

export const PREVIEW_COUNTS: ImportCounts = { create: 96, update: 18, skip: 4, error: 2, total: 120 };

function timelinePoints(createdAt: string): TimelineEvent[] {
  const base = new Date(createdAt).getTime();
  const at = (minutes: number) => new Date(base + minutes * 60000).toISOString();
  return [
    {
      key: 'upload',
      time: at(0),
      title: '上传并解析文件',
      description: '文件通过格式与大小校验，解析出 1 个工作表、120 行数据',
      state: 'done',
    },
    {
      key: 'mapping',
      time: at(4),
      title: '确认字段映射',
      description: '已匹配 3 个字段，缺失必填字段“手机号”已在映射页补齐',
      state: 'done',
    },
    {
      key: 'preview',
      time: at(9),
      title: '预演校验',
      description: '新增 96 条、更新 18 条、跳过 4 条、错误 2 条',
      state: 'done',
    },
    {
      key: 'commit',
      time: at(15),
      title: '开始正式导入',
      description: '导入任务已创建，每 2 秒轮询一次进度',
      state: 'done',
    },
    {
      key: 'reconcile',
      time: at(29),
      title: '对账完成',
      description: '写入 114 条，2 条错误已跳过，生成对账报告',
      state: 'done',
    },
  ];
}

function batch(
  input: Omit<ImportBatch, 'downloadUrl' | 'reportAvailable' | 'timeline' | 'report' | 'completedAt'> & {
    timeline?: TimelineEvent[];
    completedAt?: string | null;
    report?: ImportBatch['report'];
  },
): ImportBatch {
  return {
    ...input,
    completedAt: input.completedAt ?? null,
    reportAvailable: input.status === 'completed' || input.status === 'rolled_back',
    downloadUrl: '/reports/import-report-sample.xlsx',
    timeline: input.timeline ?? timelinePoints(input.createdAt),
    report:
      input.report ??
      (input.status === 'completed' || input.status === 'rolled_back' ? COMPLETED_CHECKS : []),
  };
}

export function seedBatches(): ImportBatch[] {
  return [
    batch({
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
      timeline: timelinePoints('2026-12-09T02:20:00.000Z'),
      report: COMPLETED_CHECKS,
    }),
    batch({
      id: 'imp-c4e8b671',
      batchNo: 'C4E8B671-2A55',
      sourceType: 'crm_package',
      fileName: 'crm_delta_20261211.zip',
      spaceId: 'sp-sh-01',
      spaceName: '上海总部会员空间',
      status: 'importing',
      counts: { create: 42, update: 7, skip: 0, error: 0, total: 120 },
      operator: '周予安',
      createdAt: '2026-12-11T01:05:00.000Z',
      updatedAt: '2026-12-11T01:31:00.000Z',
      rollbackDeadline: '2026-12-14T01:05:00.000Z',
      timeline: timelinePoints('2026-12-11T01:05:00.000Z').slice(0, 4).map((item, index) => ({
        ...item,
        state: index === 3 ? 'current' : 'done',
      })),
      report: [],
    }),
    batch({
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
      rollbackDeadline: '2026-12-11T06:40:00.000Z',
      timeline: timelinePoints('2026-12-08T06:40:00.000Z').slice(0, 3).map((item, index) => ({
        ...item,
        state: index === 2 ? 'error' : 'done',
      })),
      report: [],
    }),
    batch({
      id: 'imp-7b31e6d0',
      batchNo: '7B31E6D0-4C02',
      sourceType: 'member_csv',
      fileName: 'members_20261110.csv',
      spaceId: 'sp-sh-01',
      spaceName: '上海总部会员空间',
      status: 'completed',
      counts: { create: 208, update: 0, skip: 3, error: 0, total: 211 },
      operator: '林小满',
      createdAt: '2026-11-10T03:10:00.000Z',
      updatedAt: '2026-11-10T03:39:00.000Z',
      completedAt: '2026-11-10T03:39:00.000Z',
      rollbackDeadline: '2026-11-13T03:10:00.000Z',
      timeline: timelinePoints('2026-11-10T03:10:00.000Z'),
      report: COMPLETED_CHECKS,
    }),
    batch({
      id: 'imp-d9a4c218',
      batchNo: 'D9A4C218-6F70',
      sourceType: 'offline_xlsx',
      fileName: 'autumn_event_signup.xlsx',
      spaceId: 'sp-hz-02',
      spaceName: '杭州分会空间',
      status: 'rolled_back',
      counts: { create: 74, update: 0, skip: 0, error: 0, total: 74 },
      operator: '周予安',
      createdAt: '2026-12-01T02:00:00.000Z',
      updatedAt: '2026-12-02T06:20:00.000Z',
      completedAt: '2026-12-01T02:28:00.000Z',
      rollbackDeadline: '2026-12-04T02:00:00.000Z',
      timeline: [
        ...timelinePoints('2026-12-01T02:00:00.000Z'),
        {
          key: 'rollback',
          time: '2026-12-02T06:20:00.000Z',
          title: '批次已回滚',
          description: '原因：名单包含已退会会员，按运营要求整批回滚',
          state: 'done',
        },
      ],
      report: COMPLETED_CHECKS,
    }),
    batch({
      id: 'imp-e2b7f45a',
      batchNo: 'E2B7F45A-9031',
      sourceType: 'member_csv',
      fileName: 'members_20261210.csv',
      spaceId: 'sp-sh-01',
      spaceName: '上海总部会员空间',
      status: 'completed',
      counts: { create: 51, update: 9, skip: 2, error: 1, total: 63 },
      operator: '陈屿',
      createdAt: '2026-12-10T08:15:00.000Z',
      updatedAt: '2026-12-10T08:44:00.000Z',
      completedAt: '2026-12-10T08:44:00.000Z',
      rollbackDeadline: '2026-12-13T08:15:00.000Z',
      rollbackBlockedReason: '该批次已生成下游对账凭证，需财务复核后才能回滚',
      timeline: timelinePoints('2026-12-10T08:15:00.000Z'),
      report: COMPLETED_CHECKS,
    }),
  ];
}

export function downloadName(batchNo: string): string {
  return `对账报告-${batchNo.slice(0, 8)}.xlsx`;
}

export function sourceLabel(type: SourceType): string {
  return type;
}
