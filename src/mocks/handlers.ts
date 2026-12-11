import { delay, http, HttpResponse } from 'msw';
import type {
  CommitRequest,
  CreateImportRequest,
  ImportBatch,
  ImportCounts,
  JobState,
  MappingEntry,
  PermissionCode,
  PreviewResult,
  Role,
  RollbackRequest,
} from '../api/types';
import { missingRequired } from '../lib/fields';
import { COMPLETED_CHECKS, PREVIEW_COUNTS, PREVIEW_ROWS, SHEETS, SPACES, seedBatches } from './data';

let batches: ImportBatch[] = seedBatches();
const jobs = new Map<string, JobState>();
const previews = new Map<string, PreviewResult>();
let sequence = 0;

const ROLE_PERMISSIONS: Record<Role, PermissionCode[]> = {
  admin: ['import:read', 'import:upload', 'import:commit', 'import:rollback'],
  operator: ['import:read', 'import:upload', 'import:commit'],
  viewer: ['import:read'],
};

const ROLE_NAMES: Record<Role, string> = {
  admin: '林小满',
  operator: '周予安',
  viewer: '外部审计（只读）',
};

function roleOf(value: string | null): Role {
  return value === 'operator' || value === 'viewer' ? value : 'admin';
}

function findBatch(id: string): ImportBatch | undefined {
  return batches.find((item) => item.id === id);
}

function nextBatchNo(): string {
  sequence += 1;
  const alphabet = 'ABCDEF0123456789';
  let prefix = '';
  const seed = Date.now() + sequence * 7919;
  for (let i = 0; i < 8; i += 1) {
    prefix += alphabet[(seed >> (i * 3)) % alphabet.length];
  }
  return `${prefix}-W${String(sequence).padStart(3, '0')}`;
}

function notFound() {
  return HttpResponse.json({ code: 'NOT_FOUND', message: '导入批次不存在' }, { status: 404 });
}

function countRows() {
  const counts = { create: 0, update: 0, skip: 0, error: 0, total: 0 };
  for (const row of PREVIEW_ROWS) counts[row.action] += 1;
  counts.total = PREVIEW_ROWS.length;
  void PREVIEW_COUNTS;
  return counts;
}

function nowIso(): string {
  return new Date().toISOString();
}

export const handlers = [
  http.get('/api/me', async ({ request }) => {
    await delay(80);
    const role = roleOf(new URL(request.url).searchParams.get('role'));
    return HttpResponse.json({
      id: `user-${role}`,
      name: ROLE_NAMES[role],
      role,
      roleLabel: role === 'admin' ? '空间管理员' : role === 'operator' ? '导入专员' : '只读访客',
      permissions: ROLE_PERMISSIONS[role],
    });
  }),

  http.get('/api/spaces', async () => {
    await delay(120);
    return HttpResponse.json(SPACES);
  }),

  http.get('/api/imports', async ({ request }) => {
    await delay(450);
    const url = new URL(request.url);
    const sourceType = url.searchParams.get('sourceType');
    const status = url.searchParams.get('status');
    const dateFrom = url.searchParams.get('dateFrom');
    const dateTo = url.searchParams.get('dateTo');
    const items = batches
      .filter((item) => (sourceType ? item.sourceType === sourceType : true))
      .filter((item) => (status ? item.status === status : true))
      .filter((item) => (dateFrom ? item.createdAt.slice(0, 10) >= dateFrom : true))
      .filter((item) => (dateTo ? item.createdAt.slice(0, 10) <= dateTo : true))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return HttpResponse.json({ items, total: items.length });
  }),

  http.get('/api/imports/:id', async ({ params }) => {
    await delay(320);
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    return HttpResponse.json(batch);
  }),

  http.post('/api/imports', async ({ request }) => {
    await delay(180);
    const body = (await request.json()) as CreateImportRequest;
    if (!body.sourceType || !body.spaceId) {
      return HttpResponse.json({ code: 'INVALID_ARGUMENT', message: '来源类型与所属空间不能为空' }, { status: 400 });
    }
    const id = `imp-w${Date.now().toString(36)}`;
    const batch = {
      id,
      batchNo: nextBatchNo(),
      sourceType: body.sourceType,
      fileName: body.fileName,
      spaceId: body.spaceId,
      spaceName: SPACES.find((space) => space.id === body.spaceId)?.name ?? '未知空间',
      status: 'draft' as const,
      counts: { create: 0, update: 0, skip: 0, error: 0, total: 0 },
      operator: ROLE_NAMES.admin,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      completedAt: null,
      rollbackDeadline: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      timeline: [
        {
          key: 'upload',
          time: nowIso(),
          title: '上传并解析文件',
          description: `已接收 ${body.fileName}，正在解析工作表`,
          state: 'current' as const,
        },
      ],
      report: [],
      reportAvailable: false,
      downloadUrl: '/reports/import-report-sample.xlsx',
    } satisfies ImportBatch;
    batches = [batch, ...batches];
    return HttpResponse.json({ id, batchNo: batch.batchNo }, { status: 201 });
  }),

  http.post('/api/imports/:id/upload', async ({ request, params }) => {
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof (file as File).size !== 'number') {
      return HttpResponse.json({ code: 'NO_FILE', message: '未收到上传文件' }, { status: 400 });
    }
    if ((file as File).size > 20 * 1024 * 1024) {
      return HttpResponse.json({ code: 'FILE_TOO_LARGE', message: '文件超过 20 MB 上限' }, { status: 413 });
    }
    batch.updatedAt = nowIso();
    await delay(900);
    return HttpResponse.json({
      importId: batch.id,
      sheets: SHEETS,
      parsedRows: 120,
      exportName: (file as File).name,
    });
  }),

  http.post('/api/imports/:id/preview', async ({ request, params }) => {
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    const body = (await request.json()) as { sheet: string; mapping: MappingEntry[] };
    const missing = missingRequired(body.mapping ?? []);
    if (missing.length > 0) {
      return HttpResponse.json(
        {
          code: 'MAPPING_INCOMPLETE',
          message: `以下必填字段尚未映射：${missing.map((field) => field.label).join('、')}`,
        },
        { status: 400 },
      );
    }
    await delay(650);
    const result: PreviewResult = {
      importId: batch.id,
      counts: countRows(),
      rows: PREVIEW_ROWS,
      validatedAt: nowIso(),
    };
    previews.set(batch.id, result);
    batch.counts = result.counts;
    batch.status = 'validation_failed';
    batch.updatedAt = nowIso();
    return HttpResponse.json(result);
  }),

  http.post('/api/imports/:id/commit', async ({ request, params }) => {
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    const preview = previews.get(batch.id);
    if (!preview) {
      return HttpResponse.json(
        { code: 'PREVIEW_REQUIRED', message: '请先完成预演校验再正式导入' },
        { status: 409 },
      );
    }
    const body = (await request.json()) as CommitRequest;
    if (preview.counts.error > 0 && !body.skipErrors) {
      return HttpResponse.json(
        {
          code: 'UNSKIPPED_ERROR_ROWS',
          message: `还有 ${preview.counts.error} 行错误记录未处理。请勾选“跳过错误行”，或在文件中修正后重新上传。`,
        },
        { status: 422 },
      );
    }
    await delay(400);
    const written = preview.counts.create + preview.counts.update;
    const job: JobState = {
      jobId: `job-${batch.id}`,
      importId: batch.id,
      status: 'running',
      percent: 10,
      processed: Math.round((written * 10) / 100),
      total: written,
      message: '正在写入会员主数据',
    };
    jobs.set(batch.id, job);
    batch.status = 'importing';
    batch.updatedAt = nowIso();
    batch.counts = preview.counts;
    return HttpResponse.json({ jobId: job.jobId }, { status: 202 });
  }),

  http.get('/api/imports/:id/job', async ({ params }) => {
    await delay(240);
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    const job = jobs.get(batch.id);
    if (!job) return HttpResponse.json({ code: 'JOB_NOT_FOUND', message: '导入任务不存在' }, { status: 404 });
    if (job.status === 'running') {
      job.percent = Math.min(100, job.percent + 20);
      job.processed = Math.round((job.total * job.percent) / 100);
      if (job.percent >= 100) {
        job.status = 'completed';
        job.processed = job.total;
        job.message = '导入完成，正在生成对账报告';
        batch.status = 'completed';
        batch.completedAt = nowIso();
        batch.updatedAt = nowIso();
        batch.reportAvailable = true;
        batch.report = COMPLETED_CHECKS;
        batch.timeline = [
          ...batch.timeline.filter((event) => event.key !== 'reconcile'),
          {
            key: 'reconcile',
            time: nowIso(),
            title: '对账完成',
            description: `写入 ${job.total} 条，${batch.counts.error} 条错误已跳过，生成对账报告`,
            state: 'done',
          },
        ];
      }
    }
    return HttpResponse.json(job);
  }),

  http.get('/api/imports/:id/report', async ({ params }) => {
    await delay(280);
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    return HttpResponse.json({
      importId: batch.id,
      checks: batch.report.length > 0 ? batch.report : COMPLETED_CHECKS,
      counts: batch.counts,
      downloadUrl: batch.downloadUrl,
      generatedAt: batch.updatedAt,
    });
  }),

  http.post('/api/imports/:id/rollback', async ({ request, params }) => {
    const batch = findBatch(String(params.id));
    if (!batch) return notFound();
    const body = (await request.json()) as RollbackRequest;
    if (!body.reason || body.reason.trim().length < 5) {
      return HttpResponse.json({ code: 'REASON_REQUIRED', message: '请填写不少于 5 个字的回滚原因' }, { status: 400 });
    }
    if (body.confirmCode.trim().toUpperCase() !== batch.batchNo.slice(0, 8).toUpperCase()) {
      return HttpResponse.json({ code: 'CONFIRM_MISMATCH', message: '批次号前 8 位不匹配' }, { status: 400 });
    }
    if (batch.status === 'rolled_back') {
      return HttpResponse.json({ code: 'ALREADY_ROLLED_BACK', message: '该批次已回滚' }, { status: 409 });
    }
    if (batch.status !== 'completed') {
      return HttpResponse.json(
        { code: 'NOT_ROLLBACKABLE', message: '仅已完成的批次可以回滚' },
        { status: 409 },
      );
    }
    if (batch.rollbackBlockedReason) {
      return HttpResponse.json(
        { code: 'ROLLBACK_BLOCKED', message: batch.rollbackBlockedReason },
        { status: 409 },
      );
    }
    if (new Date(batch.rollbackDeadline).getTime() < Date.now()) {
      return HttpResponse.json(
        { code: 'ROLLBACK_EXPIRED', message: '已超过 72 小时回滚期限' },
        { status: 409 },
      );
    }
    await delay(600);
    const rolledBackAt = nowIso();
    batch.status = 'rolled_back';
    batch.updatedAt = rolledBackAt;
    batch.timeline = [
      ...batch.timeline,
      {
        key: 'rollback',
        time: rolledBackAt,
        title: '批次已回滚',
        description: `原因：${body.reason.trim()}`,
        state: 'done',
      },
    ];
    return HttpResponse.json({ ok: true, batchNo: batch.batchNo, rolledBackAt });
  }),
];
