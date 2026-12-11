import { useMemo, useState } from 'react';
import { Alert, Button, Tag } from 'tdesign-react';
import { rollbackImport } from '../api/client';
import type { ImportBatch } from '../api/types';
import { formatDateTime } from '../lib/format';
import RollbackDialog from './RollbackDialog';

interface Props {
  batch: ImportBatch;
  onRolledBack: () => void;
}

export default function RollbackCard({ batch, onRolledBack }: Props) {
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const expired = useMemo(
    () => Date.now() > new Date(batch.rollbackDeadline).getTime(),
    [batch.rollbackDeadline],
  );

  const completed = batch.status === 'completed';
  const disabled = !completed || expired;

  const statusText = !completed
    ? batch.status === 'rolled_back'
      ? '该批次已回滚，不能重复回滚'
      : '仅已完成的批次可以回滚'
    : expired
      ? `已超过回滚截止时间（${formatDateTime(batch.rollbackDeadline)}）`
      : '回滚窗口内，可发起回滚';

  const handleConfirm = async (reason: string, confirmCode: string) => {
    setLoading(true);
    setError(null);
    try {
      await rollbackImport(batch.id, { reason, confirmCode });
      setVisible(false);
      onRolledBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : '回滚请求失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card card-pad rollback-card" data-testid="rollback-card">
      <div className="card-title-row">
        <h3 className="card-title">批次回滚</h3>
        <Tag theme={disabled ? 'default' : 'warning'} variant="light" size="small">
          {disabled ? '不可用' : '可回滚'}
        </Tag>
      </div>

      <div className="rollback-deadline">
        <div className="kv-row"><span className="kv-key">回滚截止</span><span className="mono">{formatDateTime(batch.rollbackDeadline)}</span></div>
        <div className="kv-row"><span className="kv-key">当前状态</span><span>{statusText}</span></div>
      </div>

      {batch.rollbackBlockedReason ? (
        <Alert theme="warning" message={batch.rollbackBlockedReason} style={{ marginTop: 12 }} />
      ) : null}

      <p className="dialog-note" style={{ margin: '12px 0' }}>
        回滚需要填写原因并输入批次号前 8 位进行二次确认；回滚会删除该批次新增的数据并恢复更新前快照。
      </p>

      <Button
        theme="danger"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          setError(null);
          setVisible(true);
        }}
        data-testid="rollback-open"
      >
        发起回滚
      </Button>

      <RollbackDialog
        visible={visible}
        batchNo={batch.batchNo}
        loading={loading}
        error={error}
        onCancel={() => setVisible(false)}
        onConfirm={handleConfirm}
      />
    </div>
  );
}
