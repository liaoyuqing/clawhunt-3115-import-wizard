import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { Alert, Button } from 'tdesign-react';
import type { SheetInfo } from '../../api/types';
import { formatBytes } from '../../lib/format';

interface Props {
  file: File | null;
  exportName: string | null;
  parsing: boolean;
  sheets: SheetInfo[];
  error: string | null;
  onSelectFile: (file: File) => void;
  onBack: () => void;
  onNext: () => void;
}

const ACCEPT = '.csv,.xlsx,.zip';

export default function StepUpload({ file, exportName, parsing, sheets, error, onSelectFile, onBack, onNext }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (next: File | null | undefined) => {
    if (next) onSelectFile(next);
  };

  const onDrop = (event: DragEvent<HTMLButtonElement>) => {
    event.preventDefault();
    setDragging(false);
    pick(event.dataTransfer.files?.[0]);
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    pick(event.target.files?.[0]);
    event.target.value = '';
  };

  return (
    <section aria-labelledby="step-upload-title">
      <h2 className="wizard-section-title" id="step-upload-title">上传导入文件</h2>
      <p className="wizard-section-hint">支持 CSV、XLSX 与 CRM 增量包（ZIP），单个文件不超过 20 MB。</p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        style={{ display: 'none' }}
        onChange={onChange}
        data-testid="file-input"
      />

      <button
        type="button"
        className={`dropzone ${dragging ? 'dragging' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        aria-label="拖拽文件到此处，或按回车选择文件"
      >
        <div className="upload-icon" aria-hidden="true">⇪</div>
        <div className="dropzone-title">将文件拖到此区域，或点击选择</div>
        <div className="dropzone-hint">上限 20 MB · 解析过程中会显示加载状态，请勿关闭页面</div>
      </button>

      {error ? <Alert theme="error" message={error} style={{ marginTop: 16 }} /> : null}

      {file ? (
        <div className="file-card">
          <span className="brand-mark" aria-hidden="true" style={{ width: 38, height: 38, fontSize: 12 }}>FILE</span>
          <div className="file-meta">
            <div className="file-name">{exportName ?? file.name}</div>
            <div className="file-sub">
              {exportName && exportName !== file.name ? `${file.name} · ` : ''}
              {formatBytes(file.size)} · 已通过大小与格式校验
            </div>
          </div>
          {sheets.length > 0 ? (
            <div className="file-sub" data-testid="parse-done">
              解析完成：{sheets.length} 个工作表，共 {sheets.reduce((sum, sheet) => sum + sheet.rows, 0)} 行
            </div>
          ) : null}
        </div>
      ) : null}

      {parsing ? (
        <div className="parse-state" role="status" data-testid="parsing">
          <span className="spinner" aria-hidden="true" />
          正在解析工作表与列信息，请稍候…
        </div>
      ) : null}

      {sheets.length > 0 ? (
        <div style={{ marginTop: 18 }}>
          <div className="field-label" style={{ marginBottom: 8 }}>已解析的工作表</div>
          <div className="prereq-list">
            {sheets.map((sheet) => (
              <div className="prereq-item" key={sheet.name}>
                <span className="prereq-icon ok" aria-hidden="true">✓</span>
                <div>
                  <div className="prereq-title">{sheet.name}</div>
                  <div className="prereq-hint">{sheet.rows} 行 · {sheet.columns.length} 列</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onBack}>上一步</Button>
        <Button
          theme="primary"
          disabled={parsing || sheets.length === 0}
          onClick={onNext}
          data-testid="upload-next"
        >
          下一步：字段映射
        </Button>
      </div>
    </section>
  );
}
