import type {
  BatchListParams,
  BatchListResult,
  CommitRequest,
  CommitResponse,
  CreateImportRequest,
  CreateImportResponse,
  CurrentUser,
  ImportBatch,
  ImportReport,
  ImportSpace,
  JobState,
  MappingEntry,
  PreviewResult,
  RollbackRequest,
  RollbackResponse,
  UploadResponse,
} from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const text = await response.text();
  let payload: unknown = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const body = (payload ?? {}) as { message?: string; code?: string };
    throw new ApiError(body.message ?? `请求失败（HTTP ${response.status}）`, response.status, body.code);
  }
  return payload as T;
}

function query(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export function getMe(role?: string): Promise<CurrentUser> {
  return request<CurrentUser>(`/me${query({ role })}`);
}

export function listImports(params: BatchListParams): Promise<BatchListResult> {
  return request<BatchListResult>(
    `/imports${query({
      sourceType: params.sourceType || undefined,
      status: params.status || undefined,
      dateFrom: params.dateFrom || undefined,
      dateTo: params.dateTo || undefined,
    })}`,
  );
}

export function getBatch(id: string): Promise<ImportBatch> {
  return request<ImportBatch>(`/imports/${encodeURIComponent(id)}`);
}

export function getSpaces(): Promise<ImportSpace[]> {
  return request<ImportSpace[]>('/spaces');
}

export function createImport(body: CreateImportRequest): Promise<CreateImportResponse> {
  return request<CreateImportResponse>('/imports', { method: 'POST', body: JSON.stringify(body) });
}

export async function uploadImport(id: string, file: File): Promise<UploadResponse> {
  const form = new FormData();
  form.append('file', file);
  const response = await fetch(`/api/imports/${encodeURIComponent(id)}/upload`, { method: 'POST', body: form });
  const payload = (await response.json()) as UploadResponse & { message?: string; code?: string };
  if (!response.ok) {
    throw new ApiError(payload.message ?? '上传失败', response.status, payload.code);
  }
  return payload;
}

export function previewImport(
  id: string,
  body: { sheet: string; mapping: MappingEntry[] },
): Promise<PreviewResult> {
  return request<PreviewResult>(`/imports/${encodeURIComponent(id)}/preview`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function commitImport(id: string, body: CommitRequest): Promise<CommitResponse> {
  return request<CommitResponse>(`/imports/${encodeURIComponent(id)}/commit`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getJob(id: string): Promise<JobState> {
  return request<JobState>(`/imports/${encodeURIComponent(id)}/job`);
}

export function getReport(id: string): Promise<ImportReport> {
  return request<ImportReport>(`/imports/${encodeURIComponent(id)}/report`);
}

export function rollbackImport(id: string, body: RollbackRequest): Promise<RollbackResponse> {
  return request<RollbackResponse>(`/imports/${encodeURIComponent(id)}/rollback`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function reportDownloadUrl(id: string): string {
  return `/reports/import-report-sample.xlsx?batch=${encodeURIComponent(id)}`;
}
