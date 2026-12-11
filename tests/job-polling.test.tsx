import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { JobState } from '../src/api/types';
import ImportJobPanel, { POLL_INTERVAL_MS } from '../src/components/wizard/ImportJobPanel';

const running: JobState = {
  jobId: 'job-1',
  importId: 'imp-1',
  status: 'running',
  percent: 50,
  processed: 57,
  total: 114,
  message: '正在写入会员主数据',
};

const completed: JobState = {
  ...running,
  status: 'completed',
  percent: 100,
  processed: 114,
  message: '导入完成，正在生成对账报告',
};

describe('AC2 进度轮询间隔与完成回调', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('轮询间隔常量为 2000 毫秒', () => {
    expect(POLL_INTERVAL_MS).toBe(2000);
  });

  it('首次轮询在 2 秒时发生，不足 2 秒不会调用', async () => {
    const pollJob = vi.fn().mockResolvedValue(completed);
    render(<ImportJobPanel importId="imp-1" onCompleted={vi.fn()} onFailed={vi.fn()} pollJob={pollJob} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1999);
    });
    expect(pollJob).not.toHaveBeenCalled();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(pollJob).toHaveBeenCalledTimes(1);
  });

  it('任务完成后停止轮询并触发 onCompleted（用于自动进入第 6 步）', async () => {
    const pollJob = vi
      .fn()
      .mockResolvedValueOnce(running)
      .mockResolvedValueOnce(completed);
    const onCompleted = vi.fn();
    const onFailed = vi.fn();

    render(<ImportJobPanel importId="imp-1" onCompleted={onCompleted} onFailed={onFailed} pollJob={pollJob} />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(pollJob).toHaveBeenCalledTimes(1);
    expect(onCompleted).not.toHaveBeenCalled();
    expect(screen.getByTestId('job-panel')).toHaveTextContent('50%');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(pollJob).toHaveBeenCalledTimes(2);
    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(onCompleted.mock.calls[0][0].status).toBe('completed');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10000);
    });
    expect(pollJob).toHaveBeenCalledTimes(2);
  });
});
