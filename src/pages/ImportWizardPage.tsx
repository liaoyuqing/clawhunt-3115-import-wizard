import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Steps } from 'tdesign-react';
import {
  commitImport,
  createImport,
  getReport,
  getSpaces,
  previewImport,
  uploadImport,
} from '../api/client';
import type {
  ImportCounts,
  ImportReport,
  ImportSpace,
  MappingEntry,
  PreviewResult,
  SheetInfo,
  SourceType,
} from '../api/types';
import StepCommit from '../components/wizard/StepCommit';
import StepMapping from '../components/wizard/StepMapping';
import StepPreview from '../components/wizard/StepPreview';
import StepReport from '../components/wizard/StepReport';
import StepSource from '../components/wizard/StepSource';
import StepUpload from '../components/wizard/StepUpload';
import { hasPermission, usePermissions } from '../lib/permissions';
import { navigate } from '../lib/router';

const STEP_TITLES = ['选择来源', '上传文件', '字段映射', '预演校验', '正式导入', '对账报告'];

const MAX_SIZE = 20 * 1024 * 1024;
const ALLOWED = ['.csv', '.xlsx', '.zip'];

function validateFile(file: File): string | null {
  const dot = file.name.lastIndexOf('.');
  const ext = dot >= 0 ? file.name.slice(dot).toLowerCase() : '';
  if (!ALLOWED.includes(ext)) return '文件格式不支持：仅接受 .csv、.xlsx 与 .zip';
  if (file.size > MAX_SIZE) return '文件超过 20 MB 上限，请拆分后再上传';
  return null;
}

function mappingFromSheet(sheet: SheetInfo): MappingEntry[] {
  return sheet.columns.map((column) => ({
    column: column.column,
    sample: column.sample,
    target: column.suggestedTarget,
  }));
}

export default function ImportWizardPage() {
  const permissions = usePermissions();
  const canUpload = hasPermission(permissions, 'import:upload');
  const canCommit = hasPermission(permissions, 'import:commit');

  const [step, setStep] = useState(0);
  const [sourceType, setSourceType] = useState<SourceType | ''>('');
  const [spaceId, setSpaceId] = useState('');
  const [spaces, setSpaces] = useState<ImportSpace[]>([]);
  const [spacesLoading, setSpacesLoading] = useState(true);
  const [spacesError, setSpacesError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sheets, setSheets] = useState<SheetInfo[]>([]);
  const [exportName, setExportName] = useState<string | null>(null);
  const [sheetName, setSheetName] = useState('');

  const [mapping, setMapping] = useState<MappingEntry[]>([]);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [importId, setImportId] = useState<string | null>(null);
  const [batchNo, setBatchNo] = useState('');
  const [skipErrors, setSkipErrors] = useState(true);
  const [starting, setStarting] = useState(false);
  const [started, setStarted] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [report, setReport] = useState<ImportReport | null>(null);

  useEffect(() => {
    let alive = true;
    getSpaces()
      .then((items) => {
        if (alive) {
          setSpaces(items);
          setSpacesLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (alive) {
          setSpacesError(error instanceof Error ? error.message : '空间列表读取失败');
          setSpacesLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, []);

  const handleSelectFile = async (next: File) => {
    const invalid = validateFile(next);
    if (invalid) {
      setUploadError(invalid);
      setFile(null);
      setSheets([]);
      return;
    }
    setFile(next);
    setUploadError(null);
    setSheets([]);
    setMapping([]);
    setPreview(null);
    setUploading(true);
    try {
      // 每次选择文件都新建批次，避免重复上传时批次号沿用上一次的文件信息。
      const created = await createImport({
        sourceType: sourceType as SourceType,
        spaceId,
        fileName: next.name,
      });
      const id = created.id;
      setImportId(id);
      setBatchNo(created.batchNo);
      setPreview(null);
      setStarted(false);
      setStartError(null);
      setReport(null);
      const parsed = await uploadImport(id, next);
      setSheets(parsed.sheets);
      setExportName(parsed.exportName ?? null);
      const first = parsed.sheets[0];
      if (first) {
        setSheetName(first.name);
        setMapping(mappingFromSheet(first));
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : '文件上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleSheetChange = (name: string) => {
    setSheetName(name);
    const sheet = sheets.find((item) => item.name === name);
    if (sheet) setMapping(mappingFromSheet(sheet));
  };

  const handleAssign = (column: string, target: string | null) => {
    setMapping((prev) =>
      prev.map((entry) => {
        if (entry.column === column) return { ...entry, target };
        if (target && entry.target === target) return { ...entry, target: null };
        return entry;
      }),
    );
  };

  const handleMappingNext = async () => {
    if (!importId || previewLoading) return;
    setPreviewError(null);
    setPreviewLoading(true);
    try {
      const result = await previewImport(importId, { sheet: sheetName, mapping });
      setPreview(result);
      setStep(3);
    } catch (error) {
      setPreviewError(error instanceof Error ? error.message : '预演校验失败');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleStart = async () => {
    if (!importId) return;
    setStarting(true);
    setStartError(null);
    try {
      await commitImport(importId, { skipErrors });
      setStarted(true);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : '导入提交失败');
      setStarted(false);
    } finally {
      setStarting(false);
    }
  };

  const handleJobCompleted = useCallback(async () => {
    if (!importId) return;
    try {
      const result = await getReport(importId);
      setReport(result);
      setStep(5);
    } catch (error) {
      setStartError(error instanceof Error ? error.message : '对账报告读取失败');
      setStarted(false);
    }
  }, [importId]);

  const handleJobFailed = useCallback((message: string) => {
    setStartError(message);
    setStarted(false);
  }, []);

  const goBack = () => {
    setStep((prev) => Math.max(0, prev - 1));
  };

  if (!canUpload) {
    return (
      <div className="card card-pad">
        <h1 className="page-title">新建导入</h1>
        <Alert
          theme="warning"
          message="当前角色缺少 import:upload 权限，无法创建导入批次。请联系空间管理员分配上传权限，或切换演示角色。"
          style={{ marginTop: 16 }}
        />
      </div>
    );
  }

  const counts: ImportCounts | null = preview?.counts ?? null;

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">
            <button type="button" className="link-btn" onClick={() => navigate('/data/imports')}>
              导入中心
            </button>
            <span className="crumb-sep">/</span>
            <span>新建导入</span>
          </div>
          <h1 className="page-title">新建导入{batchNo ? <span className="mono page-title-batch">{batchNo}</span> : null}</h1>
          <p className="page-sub">六步导入流程：上传、字段映射、校验、预览、提交、结果</p>
        </div>
      </div>

      <div className="wizard-steps-wrap">
        <Steps current={step}>
          {STEP_TITLES.map((title) => (
            <Steps.StepItem key={title} title={title} />
          ))}
        </Steps>
      </div>

      {previewError ? (
        <Alert theme="error" message={`预演校验失败：${previewError}`} style={{ marginBottom: 14 }} />
      ) : null}
      {spacesError ? (
        <Alert theme="error" message={`空间列表读取失败：${spacesError}`} style={{ marginBottom: 14 }} />
      ) : null}
      {previewLoading ? (
        <div className="parse-state" role="status" style={{ marginBottom: 14 }}>
          <span className="spinner" aria-hidden="true" />
          正在按映射预演校验，生成逐行结果…
        </div>
      ) : null}

      <div className="card wizard-card">
        {step === 0 ? (
          <StepSource
            sourceType={sourceType}
            spaceId={spaceId}
            spaces={spaces}
            spacesLoading={spacesLoading}
            onSourceChange={setSourceType}
            onSpaceChange={setSpaceId}
            onCancel={() => navigate('/data/imports')}
            onNext={() => setStep(1)}
          />
        ) : null}

        {step === 1 ? (
          <StepUpload
            file={file}
            exportName={exportName}
            parsing={uploading}
            sheets={sheets}
            error={uploadError}
            onSelectFile={handleSelectFile}
            onBack={goBack}
            onNext={() => setStep(2)}
          />
        ) : null}

        {step === 2 ? (
          <StepMapping
            sheets={sheets}
            sheetName={sheetName}
            mapping={mapping}
            onSheetChange={handleSheetChange}
            onAssign={handleAssign}
            onBack={goBack}
            onNext={handleMappingNext}
          />
        ) : null}

        {step === 3 && preview ? (
          <StepPreview preview={preview} onBack={goBack} onNext={() => setStep(4)} />
        ) : null}

        {step === 4 ? (
          <StepCommit
            counts={counts}
            canCommit={canCommit}
            skipErrors={skipErrors}
            onSkipErrorsChange={setSkipErrors}
            onStart={handleStart}
            starting={starting}
            startError={startError}
            started={started}
            importId={importId}
            onJobCompleted={handleJobCompleted}
            onJobFailed={handleJobFailed}
            onBack={goBack}
          />
        ) : null}

        {step === 5 && report ? (
          <StepReport
            checks={report.checks}
            counts={report.counts ?? counts ?? { create: 0, update: 0, skip: 0, error: 0, total: 0 }}
            downloadUrl={report.downloadUrl}
            batchId={importId}
            onViewDetail={() => navigate(`/data/imports/${importId ?? ''}`)}
            onBackToList={() => navigate('/data/imports')}
          />
        ) : null}
      </div>
    </div>
  );
}
