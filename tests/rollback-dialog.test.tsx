import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RollbackDialog from '../src/components/RollbackDialog';

const batchNo = 'A1C9F204-7E31';

function renderDialog() {
  return render(
    <RollbackDialog
      visible
      batchNo={batchNo}
      loading={false}
      error={null}
      onCancel={vi.fn()}
      onConfirm={vi.fn()}
    />,
  );
}

function typeReason(value: string) {
  fireEvent.change(screen.getByTestId('rollback-reason'), { target: { value } });
}

function confirmButton() {
  return screen.getByText('确认回滚').closest('.t-dialog__confirm') as HTMLElement;
}

function typeCode(value: string) {
  const input = document.querySelector('.t-dialog .t-input__inner') as HTMLInputElement;
  fireEvent.change(input, { target: { value } });
}

describe('AC3 回滚二次确认：批次号前 8 位校验', () => {
  it('未填写原因或批次号时确认按钮禁用', () => {
    renderDialog();
    expect(confirmButton()).toHaveClass('t-is-disabled');
  });

  it('批次号前 8 位不匹配时确认按钮不可点击', () => {
    renderDialog();
    typeReason('来源文件手机号列错位需要回滚');
    typeCode('A1C9F2');

    expect(confirmButton()).toHaveClass('t-is-disabled');
    expect(screen.getByTestId('rollback-code-error')).toHaveTextContent('不匹配');
  });

  it('输入完整批次号而非前 8 位时仍然禁用', () => {
    renderDialog();
    typeReason('来源文件手机号列错位需要回滚');
    typeCode(batchNo);

    expect(confirmButton()).toHaveClass('t-is-disabled');
  });

  it('原因与批次号前 8 位都正确时确认按钮可点击并回传参数', () => {
    const onConfirm = vi.fn();
    render(
      <RollbackDialog
        visible
        batchNo={batchNo}
        loading={false}
        error={null}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );
    typeReason('来源文件手机号列错位需要回滚');
    typeCode('a1c9f204');

    const button = confirmButton();
    expect(button).not.toHaveClass('t-is-disabled');
    fireEvent.click(button);
    expect(onConfirm).toHaveBeenCalledWith('来源文件手机号列错位需要回滚', 'a1c9f204');
  });
});
