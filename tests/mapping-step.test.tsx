import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { MappingEntry, SheetInfo } from '../src/api/types';
import StepMapping from '../src/components/wizard/StepMapping';

const sheet: SheetInfo = {
  name: '会员主表',
  rows: 120,
  columns: [
    { column: '会员编号', sample: 'M-1001', suggestedTarget: 'member_no' },
    { column: '企业名称', sample: '青禾咖啡（虚构）', suggestedTarget: 'company_name' },
    { column: '手机号', sample: '13800000001', suggestedTarget: null },
  ],
};

const complete: MappingEntry[] = [
  { column: '会员编号', sample: 'M-1001', target: 'member_no' },
  { column: '企业名称', sample: '青禾咖啡（虚构）', target: 'company_name' },
  { column: '手机号', sample: '13800000001', target: 'mobile' },
];

function renderStep(mapping: MappingEntry[], onNext = vi.fn()) {
  return render(
    <StepMapping
      sheets={[sheet]}
      sheetName="会员主表"
      mapping={mapping}
      onSheetChange={vi.fn()}
      onAssign={vi.fn()}
      onBack={vi.fn()}
      onNext={onNext}
    />,
  );
}

describe('AC1 第 3 步必填映射守卫', () => {
  it('缺失必填映射时“下一步”按钮为禁用状态并展示缺失清单', () => {
    const onNext = vi.fn();
    renderStep(
      complete.map((entry) => (entry.column === '手机号' ? { ...entry, target: null } : entry)),
      onNext,
    );

    const next = screen.getByTestId('mapping-next');
    expect(next).toHaveClass('t-is-disabled');
    fireEvent.click(next);
    expect(onNext).not.toHaveBeenCalled();
    expect(screen.getByText(/缺失 1 个必填字段映射：手机号/)).toBeInTheDocument();
    expect(screen.getByTestId('missing-required')).toHaveTextContent('手机号');
  });

  it('补齐手机号映射后“下一步”按钮恢复可用', () => {
    renderStep(complete);

    expect(screen.getByTestId('mapping-next')).not.toHaveClass('t-is-disabled');
    expect(screen.queryByText(/缺失 .* 个必填字段映射/)).not.toBeInTheDocument();
    expect(screen.getByTestId('missing-required')).toHaveTextContent('所有必填字段均已映射');
  });

  it('必填字段全部缺失时禁用并列出全部字段', () => {
    const onNext = vi.fn();
    renderStep(complete.map((entry) => ({ ...entry, target: null })), onNext);

    expect(screen.getByTestId('mapping-next')).toHaveClass('t-is-disabled');
    fireEvent.click(screen.getByTestId('mapping-next'));
    expect(onNext).not.toHaveBeenCalled();
    expect(screen.getByText(/缺失 3 个必填字段映射/)).toBeInTheDocument();
  });
});
