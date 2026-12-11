import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import RollbackDialog from '../src/components/RollbackDialog';

const batchNo = 'A1C9F204-7E31';
const reasonText = '来源文件手机号列错位需要回滚';

function renderDialog(onConfirm = vi.fn()) {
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
  return onConfirm;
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

// 判定规则：输入规范化（trim、去连字符与空格、转小写）后长度 ≥ 8 且前 8 位等于批次号前 8 位即启用。
describe('AC3 回滚二次确认：批次号前 8 位校验', () => {
  it('未填写原因或批次号时确认按钮禁用', () => {
    renderDialog();
    expect(confirmButton()).toHaveClass('t-is-disabled');
  });

  it('只输入前 6 位（A1C9F2）时不匹配，确认按钮不可点击', () => {
    renderDialog();
    typeReason(reasonText);
    typeCode('A1C9F2');

    expect(confirmButton()).toHaveClass('t-is-disabled');
    expect(screen.getByTestId('rollback-code-error')).toHaveTextContent('不匹配');
  });

  it('输入完整批次号 A1C9F204-7E31 也启用，并回传前 8 位', () => {
    const onConfirm = renderDialog();
    typeReason(reasonText);
    typeCode(batchNo);

    const button = confirmButton();
    expect(button).not.toHaveClass('t-is-disabled');
    fireEvent.click(button);
    expect(onConfirm).toHaveBeenCalledWith(reasonText, 'a1c9f204');
  });

  it('输入大写前 8 位 A1C9F204 启用', () => {
    renderDialog();
    typeReason(reasonText);
    typeCode('A1C9F204');

    expect(confirmButton()).not.toHaveClass('t-is-disabled');
  });

  it('大小写混写且带连字符的 a1C9-F204 同样启用', () => {
    renderDialog();
    typeReason(reasonText);
    typeCode(' a1C9-F204 ');

    expect(confirmButton()).not.toHaveClass('t-is-disabled');
  });

  it('输入 WRONG123 时确认按钮禁用（与截图同一状态）', () => {
    renderDialog();
    typeReason(reasonText);
    typeCode('WRONG123');

    expect(confirmButton()).toHaveClass('t-is-disabled');
    expect(screen.getByTestId('rollback-code-error')).toHaveTextContent('不匹配');
  });
});
