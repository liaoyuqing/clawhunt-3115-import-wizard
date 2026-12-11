import { useEffect, useRef, useState } from 'react';
import { getJob } from '../../api/client';
import type { JobState } from '../../api/types';

export interface ImportJobPanelProps {
  importId: string;
  onCompleted: (job: JobState) => void;
  onFailed: (message: string) => void;
  pollJob?: (importId: string) => Promise<JobState>;
  intervalMs?: number;
}

export const POLL_INTERVAL_MS = 2000;

export default function ImportJobPanel({
  importId,
  onCompleted,
  onFailed,
  pollJob = getJob,
  intervalMs = POLL_INTERVAL_MS,
}: ImportJobPanelProps) {
  const [job, setJob] = useState<JobState | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const aliveRef = useRef(true);
  const doneRef = useRef(false);

  useEffect(() => {
    aliveRef.current = true;
    doneRef.current = false;

    let timer: ReturnType<typeof setTimeout> | null = null;

    const tick = async () => {
      try {
        const next = await pollJob(importId);
        if (!aliveRef.current) return;
        setJob(next);
        setPollError(null);
        if (next.status === 'completed') {
          doneRef.current = true;
          onCompleted(next);
          return;
        }
        if (next.status === 'failed') {
          doneRef.current = true;
          onFailed(next.message || '导入任务失败');
          return;
        }
      } catch (error) {
        if (!aliveRef.current) return;
        const message = error instanceof Error ? error.message : '轮询导入进度失败';
        setPollError(message);
        onFailed(message);
        return;
      }
      if (aliveRef.current && !doneRef.current) {
        timer = setTimeout(tick, intervalMs);
      }
    };

    timer = setTimeout(tick, intervalMs);

    return () => {
      aliveRef.current = false;
      if (timer) clearTimeout(timer);
    };
  }, [importId, pollJob, onCompleted, onFailed, intervalMs]);

  const percent = job?.percent ?? 0;

  return (
    <div className="job-panel" role="status" aria-label="导入任务进度" data-testid="job-panel">
      <div className="job-head">
        <div>
          <div className="job-title">正在写入会员库</div>
          <div className="job-sub">
            导入任务已在后台执行，离开本页不会中断；每 {POLL_INTERVAL_MS / 1000} 秒刷新一次进度。
          </div>
        </div>
        <div className="job-percent">{percent}%</div>
      </div>
      <div className="progress-track" aria-hidden="true">
        <div className="progress-bar" style={{ width: `${percent}%` }} />
      </div>
      <div className="job-meta">
        <span>已处理 {job?.processed ?? 0} / {job?.total ?? 0} 行</span>
        <span>{job?.message ?? '任务已排队，首次进度将在 2 秒后返回'}</span>
      </div>
      {pollError ? <div className="job-error">进度读取失败：{pollError}</div> : null}
    </div>
  );
}
