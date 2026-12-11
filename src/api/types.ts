export type Role = 'admin' | 'operator' | 'viewer';

export type SourceType = 'member_csv' | 'crm_package' | 'offline_xlsx';

export type ImportStatus = 'draft' | 'importing' | 'completed' | 'validation_failed' | 'rolled_back';

export type RowAction = 'create' | 'update' | 'skip' | 'error';

export type CheckStatus = 'pass' | 'fail' | 'skip';

export type PermissionCode =
  | 'import:read'
  | 'import:upload'
  | 'import:commit'
  | 'import:rollback';

export interface CurrentUser {
  id: string;
  name: string;
  role: Role;
  roleLabel: string;
  permissions: PermissionCode[];
}

export interface ImportCounts {
  create: number;
  update: number;
  skip: number;
  error: number;
  total: number;
}

export interface TimelineEvent {
  key: string;
  time: string;
  title: string;
  description: string;
  state: 'done' | 'current' | 'error';
}

export interface ReportCheck {
  code: string;
  label: string;
  status: CheckStatus;
  detail: string;
}

export interface ImportBatch {
  id: string;
  batchNo: string;
  sourceType: SourceType;
  fileName: string;
  spaceId: string;
  spaceName: string;
  status: ImportStatus;
  counts: ImportCounts;
  operator: string;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  rollbackDeadline: string;
  rollbackBlockedReason?: string;
  timeline: TimelineEvent[];
  report: ReportCheck[];
  reportAvailable: boolean;
  downloadUrl: string;
}

export interface BatchListParams {
  sourceType?: SourceType | '';
  status?: ImportStatus | '';
  dateFrom?: string;
  dateTo?: string;
}

export interface BatchListResult {
  items: ImportBatch[];
  total: number;
}

export interface SpacePrerequisite {
  key: string;
  label: string;
  ok: boolean;
  hint: string;
}

export interface ImportSpace {
  id: string;
  name: string;
  prerequisites: SpacePrerequisite[];
  ready: boolean;
}

export interface SourceColumn {
  column: string;
  sample: string;
  suggestedTarget: string | null;
}

export interface SheetInfo {
  name: string;
  rows: number;
  columns: SourceColumn[];
}

export interface MappingEntry {
  column: string;
  sample: string;
  target: string | null;
}

export interface CreateImportRequest {
  sourceType: SourceType;
  spaceId: string;
  fileName: string;
}

export interface CreateImportResponse {
  id: string;
  batchNo: string;
}

export interface UploadResponse {
  importId: string;
  sheets: SheetInfo[];
  parsedRows: number;
  /** 服务端回显的原始文件名（会员主数据导出时会带导出名后缀）。 */
  exportName?: string;
}

export interface PreviewRow {
  line: number;
  memberNo: string;
  company: string;
  mobile: string;
  action: RowAction;
  issueCode: string | null;
  issueMessage: string | null;
  rawValue: string | null;
  diff: Array<{ field: string; before: string; after: string }>;
}

export interface PreviewResult {
  importId: string;
  counts: ImportCounts;
  rows: PreviewRow[];
  validatedAt: string;
}

export interface JobState {
  jobId: string;
  importId: string;
  status: 'running' | 'completed' | 'failed';
  percent: number;
  processed: number;
  total: number;
  message: string;
}

export interface CommitRequest {
  skipErrors: boolean;
}

export interface CommitResponse {
  jobId: string;
}

export interface RollbackRequest {
  reason: string;
  confirmCode: string;
}

export interface RollbackResponse {
  ok: boolean;
  batchNo: string;
  rolledBackAt: string;
}

export interface ImportReport {
  importId: string;
  checks: ReportCheck[];
  counts: ImportCounts;
  downloadUrl: string;
  generatedAt: string;
}
