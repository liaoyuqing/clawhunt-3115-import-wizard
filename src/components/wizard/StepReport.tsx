import { Alert, Button } from 'tdesign-react';
import type { ImportCounts, ReportCheck } from '../../api/types';

interface Props {
  checks: ReportCheck[];
  counts: ImportCounts;
  downloadUrl: string;
  batchId: string | null;
  onViewDetail: () => void;
  onBackToList: () => void;
}

const ICONS: Record<ReportCheck['status'], string> = { pass: '✓', fail: '✕', skip: '–' };

const LABELS: Record<ReportCheck['status'], string> = { pass: '通过', fail: '失败', skip: '跳过' };

export default function StepReport({ checks, counts, downloadUrl, batchId, onViewDetail, onBackToList }: Props) {
  return (
    <section aria-labelledby="step-report-title">
      <h2 className="wizard-section-title" id="step-report-title">导入结果与对账报告</h2>
      <p className="wizard-section-hint">
        导入任务已完成，以下为对账检查项；失败项已写入对账报告，建议下载留存。
      </p>

      <Alert
        theme="success"
        message={`导入完成：新增 ${counts.create} 条，更新 ${counts.update} 条，跳过 ${counts.skip} 条，错误 ${counts.error} 条。可在批次详情页查看状态时间线，并在回滚窗口内发起回滚。`}
        style={{ marginBottom: 16 }}
      />

      <div className="check-list" data-testid="report-checks">
        {checks.map((check) => (
          <div className={`check-row ${check.status}`} key={check.code}>
            <span className={`check-icon ${check.status}`} aria-hidden="true">{ICONS[check.status]}</span>
            <div className="check-main">
              <div className="check-title">
                {check.label}
                <span className="check-status">{LABELS[check.status]}</span>
              </div>
              <div className="check-detail">{check.detail}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="report-actions">
        <a
          className="download-link"
          href={downloadUrl}
          download={batchId ? `对账报告-${batchId.slice(0, 8)}.xlsx` : '对账报告.xlsx'}
          data-testid="download-report"
        >
          下载对账报告（XLSX）
        </a>
        <span className="muted">包含逐行结果、问题代码与汇总检查项</span>
      </div>

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onBackToList}>返回批次列表</Button>
        <Button theme="primary" onClick={onViewDetail} data-testid="view-detail">查看批次详情</Button>
      </div>
    </section>
  );
}
