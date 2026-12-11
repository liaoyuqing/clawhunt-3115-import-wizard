import { useState } from 'react';
import { Alert, Button, Checkbox, Dialog } from 'tdesign-react';
import type { ImportCounts } from '../../api/types';
import ImportJobPanel from './ImportJobPanel';

interface Props {
  counts: ImportCounts | null;
  canCommit: boolean;
  skipErrors: boolean;
  onSkipErrorsChange: (value: boolean) => void;
  onStart: () => void;
  starting: boolean;
  startError: string | null;
  started: boolean;
  importId: string | null;
  onJobCompleted: () => void;
  onJobFailed: (message: string) => void;
  onBack: () => void;
}

export default function StepCommit({
  counts,
  canCommit,
  skipErrors,
  onSkipErrorsChange,
  onStart,
  starting,
  startError,
  started,
  importId,
  onJobCompleted,
  onJobFailed,
  onBack,
}: Props) {
  const [visible, setVisible] = useState(false);

  const confirm = () => {
    setVisible(false);
    onStart();
  };

  return (
    <section aria-labelledby="step-commit-title">
      <h2 className="wizard-section-title" id="step-commit-title">确认正式导入</h2>
      <p className="wizard-section-hint">
        确认后将按预演结果写入会员库；提交后任务在后台执行，关闭页面不会中断。
      </p>

      {!canCommit ? (
        <Alert
          theme="warning"
          message="当前角色缺少 import:commit 权限，无法提交导入。请联系空间管理员授予提交权限，或切换到具备权限的账号。"
          style={{ marginBottom: 16 }}
        />
      ) : null}

      <div className="confirm-box">
        <div className="confirm-row">
          <span className="confirm-key">导入范围</span>
          <span>新增 {counts?.create ?? 0} · 更新 {counts?.update ?? 0} · 跳过 {counts?.skip ?? 0} · 错误 {counts?.error ?? 0}</span>
        </div>
        <div className="confirm-row">
          <span className="confirm-key">错误行处理</span>
          <span>{skipErrors ? '跳过错误行，继续写入其余行' : '遇到错误行时整体终止'}</span>
        </div>
        <div className="confirm-row">
          <span className="confirm-key">回滚窗口</span>
          <span>导入完成后 72 小时内可在批次详情页发起回滚</span>
        </div>
      </div>

      {startError ? (
        <Alert
          theme="error"
          message={`导入提交失败：${startError.replace(/[。！？!?.]+$/, '')}。可调整“跳过错误行”选项后重试，或返回预演结果核对错误行。`}
          style={{ marginTop: 16 }}
        />
      ) : null}

      {started && importId ? (
        <ImportJobPanel importId={importId} onCompleted={onJobCompleted} onFailed={onJobFailed} />
      ) : null}

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onBack} disabled={started}>上一步</Button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {!canCommit ? <span className="footer-hint">缺少 import:commit 权限</span> : null}
          <Button
            theme="primary"
            disabled={!canCommit || started || !counts}
            loading={starting}
            onClick={() => setVisible(true)}
            data-testid="open-commit-dialog"
          >
            开始导入
          </Button>
        </div>
      </div>

      <Dialog
        visible={visible}
        header="确认正式导入"
        onClose={() => setVisible(false)}
        onCancel={() => setVisible(false)}
        onConfirm={confirm}
        confirmBtn={{ content: '确认导入', theme: 'primary', loading: starting, disabled: !canCommit }}
        cancelBtn="返回检查"
        width={520}
        destroyOnClose
      >
        <div className="dialog-counts">
          <div><span className="count-label">新增</span><strong>{counts?.create ?? 0}</strong></div>
          <div><span className="count-label">更新</span><strong>{counts?.update ?? 0}</strong></div>
          <div><span className="count-label">跳过</span><strong>{counts?.skip ?? 0}</strong></div>
          <div><span className="count-label">错误</span><strong style={{ color: 'var(--danger)' }}>{counts?.error ?? 0}</strong></div>
        </div>
        <div className="dialog-option">
          <Checkbox
            checked={skipErrors}
            onChange={(checked) => onSkipErrorsChange(Boolean(checked))}
            label="跳过错误行，继续写入其余行"
          />
          <p className="dialog-note">
            不勾选时，只要存在错误行整个导入就会终止；无论是否跳过，错误行都会被记录到对账报告。
          </p>
        </div>
      </Dialog>
    </section>
  );
}
