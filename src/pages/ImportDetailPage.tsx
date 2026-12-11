import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Tag } from 'tdesign-react';
import { getBatch } from '../api/client';
import type { ImportBatch } from '../api/types';
import RollbackCard from '../components/RollbackCard';
import StatusTag from '../components/StatusTag';
import { formatDateTime } from '../lib/format';
import { hasPermission, usePermissions } from '../lib/permissions';
import { REPORT_ICONS, REPORT_LABELS } from '../lib/report';
import { navigate } from '../lib/router';
import { SOURCE_LABELS } from '../lib/status';

interface Props {
  batchId: string;
}

export default function ImportDetailPage({ batchId }: Props) {
  const permissions = usePermissions();
  const canRollback = hasPermission(permissions, 'import:rollback');

  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    getBatch(batchId)
      .then((result) => {
        if (alive) {
          setBatch(result);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (alive) {
          setError(err instanceof Error ? err.message : '批次详情读取失败');
          setLoading(false);
        }
      });
    return () => {
      alive = false;
    };
  }, [batchId, reloadKey]);

  const handleRolledBack = useCallback(() => {
    setBatch((prev) =>
      prev
        ? {
            ...prev,
            status: 'rolled_back',
            updatedAt: new Date().toISOString(),
            timeline: [
              ...prev.timeline,
              {
                key: 'rolled_back',
                time: new Date().toISOString(),
                title: '已回滚',
                description: '回滚完成，新增数据已删除，更新数据已恢复快照。',
                state: 'done',
              },
            ],
          }
        : prev,
    );
    setSuccess('回滚成功：该批次新增数据已删除，更新前快照已恢复，操作已写入审计日志。');
  }, []);

  if (loading) {
    return (
      <div>
        <div className="page-head">
          <div className="skeleton-row" style={{ width: 260, height: 26 }} />
        </div>
        <div className="card card-pad">
          <div className="skeleton-row" style={{ width: '60%', height: 18, marginBottom: 14 }} />
          <div className="skeleton-row" style={{ width: '90%', height: 14, marginBottom: 10 }} />
          <div className="skeleton-row" style={{ width: '80%', height: 14, marginBottom: 10 }} />
          <div className="skeleton-row" style={{ width: '70%', height: 14 }} />
        </div>
      </div>
    );
  }

  if (error || !batch) {
    return (
      <div className="card card-pad">
        <h1 className="page-title">批次详情</h1>
        <Alert
          theme="error"
          message={`批次详情读取失败：${error ?? '批次不存在'}`}
          style={{ marginTop: 16 }}
          operation={
            <Button size="small" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              重试
            </Button>
          }
        />
        <Button variant="outline" style={{ marginTop: 16 }} onClick={() => navigate('/data/imports')}>
          返回批次列表
        </Button>
      </div>
    );
  }

  const expired = Date.now() > new Date(batch.rollbackDeadline).getTime();

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="crumb">
            <button type="button" className="link-btn" onClick={() => navigate('/data/imports')}>
              导入中心
            </button>
            <span className="crumb-sep">/</span>
            <span>批次详情</span>
          </div>
          <h1 className="page-title">
            批次 <span className="mono">{batch.batchNo}</span> <StatusTag status={batch.status} />
          </h1>
          <p className="page-sub">
            {SOURCE_LABELS[batch.sourceType]} · {batch.fileName} · {batch.spaceName}
          </p>
        </div>
        <div className="page-head-actions">
          {batch.reportAvailable ? (
            <a className="download-link" href={batch.downloadUrl} download={`对账报告-${batch.batchNo.slice(0, 8)}.xlsx`}>
              下载对账报告
            </a>
          ) : null}
          <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>刷新</Button>
        </div>
      </div>

      {success ? <Alert theme="success" message={success} style={{ marginBottom: 14 }} /> : null}

      <div className="detail-grid">
        <div className="detail-main">
          <div className="card card-pad">
            <h3 className="card-title">批次基本信息</h3>
            <div className="kv-grid">
              <div className="kv-row"><span className="kv-key">批次号</span><span className="mono">{batch.batchNo}</span></div>
              <div className="kv-row"><span className="kv-key">来源类型</span><span>{SOURCE_LABELS[batch.sourceType]}</span></div>
              <div className="kv-row"><span className="kv-key">文件名</span><span>{batch.fileName}</span></div>
              <div className="kv-row"><span className="kv-key">所属空间</span><span>{batch.spaceName}</span></div>
              <div className="kv-row"><span className="kv-key">操作人</span><span>{batch.operator}</span></div>
              <div className="kv-row"><span className="kv-key">创建时间</span><span className="mono">{formatDateTime(batch.createdAt)}</span></div>
              <div className="kv-row"><span className="kv-key">最后更新</span><span className="mono">{formatDateTime(batch.updatedAt)}</span></div>
              <div className="kv-row">
                <span className="kv-key">完成时间</span>
                <span className="mono">{batch.completedAt ? formatDateTime(batch.completedAt) : '—'}</span>
              </div>
            </div>
            <div className="count-grid" style={{ marginTop: 18 }}>
              <div className="count-card"><div className="count-label">新增</div><div className="count-value">{batch.counts.create}</div></div>
              <div className="count-card"><div className="count-label">更新</div><div className="count-value">{batch.counts.update}</div></div>
              <div className="count-card"><div className="count-label">跳过</div><div className="count-value">{batch.counts.skip}</div></div>
              <div className="count-card error"><div className="count-label">错误</div><div className="count-value">{batch.counts.error}</div></div>
              <div className="count-card total"><div className="count-label">总计</div><div className="count-value">{batch.counts.total}</div></div>
            </div>
          </div>

          <div className="card card-pad">
            <h3 className="card-title">状态时间线</h3>
            <ol className="timeline">
              {batch.timeline.map((event) => (
                <li className={`timeline-item ${event.state}`} key={event.key}>
                  <span className="timeline-dot" aria-hidden="true" />
                  <div className="timeline-body">
                    <div className="timeline-head">
                      <span className="timeline-title">{event.title}</span>
                      <span className="timeline-time mono">{formatDateTime(event.time)}</span>
                    </div>
                    <div className="timeline-desc">{event.description}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="card card-pad">
            <div className="card-title-row">
              <h3 className="card-title">对账报告</h3>
              <Tag theme="default" variant="light" size="small">导入完成时生成</Tag>
            </div>
            <div className="check-list">
              {batch.report.length === 0 ? (
                <div className="muted">
                  {batch.status === 'validation_failed'
                    ? '校验失败批次未进入正式导入，未生成对账报告；请在批次列表中重新发起导入。'
                    : '该批次仍在进行中，导入完成后自动生成对账报告。'}
                </div>
              ) : null}
              {batch.report.map((check) => (
                <div className={`check-row ${check.status}`} key={check.code}>
                  <span className={`check-icon ${check.status}`} aria-hidden="true">{REPORT_ICONS[check.status]}</span>
                  <div className="check-main">
                    <div className="check-title">
                      {check.label}
                      <span className="check-status">{REPORT_LABELS[check.status]}</span>
                    </div>
                    <div className="check-detail">{check.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="detail-side">
          {canRollback ? <RollbackCard batch={batch} onRolledBack={handleRolledBack} /> : null}

          <div className="card card-pad">
            <h3 className="card-title">回滚窗口</h3>
            <div className="kv-row"><span className="kv-key">截止时间</span><span className="mono">{formatDateTime(batch.rollbackDeadline)}</span></div>
            <div className="kv-row">
              <span className="kv-key">窗口状态</span>
              <span>
                {batch.status === 'rolled_back'
                  ? '该批次已回滚，不可再次操作'
                  : expired
                    ? '已过期，仅可查看记录'
                    : '回滚窗口内'}
              </span>
            </div>
            {!canRollback ? (
              <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>
                当前角色无 import:rollback 权限，回滚入口不对该角色渲染。
              </p>
            ) : null}
          </div>

          <div className="card card-pad">
            <h3 className="card-title">操作提示</h3>
            <ul className="tip-list">
              <li>回滚只对「已完成」批次开放，且需在完成时间起 72 小时内操作。</li>
              <li>回滚需要填写原因并输入批次号前 8 位，提交后立即生效。</li>
              <li>下载的对账报告包含逐行结果与问题代码，可直接归档。</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
