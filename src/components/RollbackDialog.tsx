import { useEffect, useState } from 'react';
import { Alert, Dialog, Input, Textarea } from 'tdesign-react';

interface Props {
  visible: boolean;
  batchNo: string;
  loading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (reason: string, confirmCode: string) => void;
}

export default function RollbackDialog({ visible, batchNo, loading, error, onCancel, onConfirm }: Props) {
  const [reason, setReason] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const normalize = (value: string) => value.trim().toLowerCase().replace(/[-\s]/g, '');
  const batchPrefix = normalize(batchNo).slice(0, 8);
  const prefix = batchNo.slice(0, 8);

  useEffect(() => {
    if (visible) {
      setReason('');
      setConfirmCode('');
    }
  }, [visible]);

  const normalizedCode = normalize(confirmCode);
  const codeMatches =
    normalizedCode.length >= 8 && batchPrefix.length === 8 && normalizedCode.slice(0, 8) === batchPrefix;
  const disabled = loading || reason.trim().length < 5 || !codeMatches;

  return (
    <Dialog
      visible={visible}
      header="确认回滚该批次"
      theme="warning"
      width={540}
      onClose={onCancel}
      onCancel={onCancel}
      onConfirm={() => onConfirm(reason.trim(), normalizedCode.slice(0, 8))}
      confirmBtn={{ content: '确认回滚', theme: 'danger', loading, disabled }}
      cancelBtn="取消"
      destroyOnClose
    >
      <p className="dialog-note" style={{ marginTop: 0 }}>
        回滚将撤销该批次全部写入：删除新增会员、恢复更新前的字段快照，并记录操作原因。该操作不可再次撤销。
      </p>

      <div className="field-block" style={{ marginTop: 16 }}>
        <label className="field-label" htmlFor="rollback-reason">回滚原因<span className="req">*</span></label>
        <Textarea
          id="rollback-reason"
          value={reason}
          maxlength={200}
          onChange={(value) => setReason(String(value))}
          data-testid="rollback-reason"
        />
        <div className="field-hint">原因会写入批次时间线与审计日志，至少 5 个字符。</div>
      </div>

      <div className="field-block" style={{ marginTop: 16 }}>
        <span className="field-label">批次号确认<span className="req">*</span></span>
        <Input
          value={confirmCode}
          onChange={(value) => setConfirmCode(String(value))}
        />
        <div className="field-hint">
          输入批次号前 8 位（不区分大小写与连字符，也可直接粘贴完整批次号）后确认按钮才可点击；当前期望：<span className="mono">{prefix}</span>
        </div>
      </div>

      {!codeMatches && confirmCode.length > 0 ? (
        <div className="field-error" data-testid="rollback-code-error">批次号前 8 位不匹配，确认按钮保持禁用。</div>
      ) : null}

      {error ? <Alert theme="error" message={`回滚失败：${error}`} style={{ marginTop: 14 }} /> : null}
    </Dialog>
  );
}
