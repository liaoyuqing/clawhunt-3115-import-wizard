import { Alert, Button, Select, Tag } from 'tdesign-react';
import type { MappingEntry, SheetInfo } from '../../api/types';
import { TARGET_FIELDS, missingRequired, targetLabel } from '../../lib/fields';

interface Props {
  sheets: SheetInfo[];
  sheetName: string;
  mapping: MappingEntry[];
  onSheetChange: (name: string) => void;
  onAssign: (column: string, target: string | null) => void;
  onBack: () => void;
  onNext: () => void;
}

const IGNORE = '__ignore__';

export default function StepMapping({
  sheets,
  sheetName,
  mapping,
  onSheetChange,
  onAssign,
  onBack,
  onNext,
}: Props) {
  const missing = missingRequired(mapping);
  const matched = mapping.filter((entry) => entry.target);
  const unmatched = mapping.filter((entry) => !entry.target);

  const options = [
    { label: '— 忽略此列 —', value: IGNORE },
    ...TARGET_FIELDS.map((field) => ({
      label: `${field.label}${field.required ? '（必填）' : ''}`,
      value: field.key,
    })),
  ];

  return (
    <section aria-labelledby="step-mapping-title">
      <h2 className="wizard-section-title" id="step-mapping-title">选择工作表并确认列映射</h2>
      <p className="wizard-section-hint">
        未匹配的来源列可以指定目标字段或忽略；缺失必填字段未解决时，下一步按钮保持禁用。
      </p>

      <div className="field-row" style={{ marginTop: 0, marginBottom: 18 }}>
        <div className="field-block">
          <span className="field-label">工作表</span>
          <Select
            style={{ width: 300 }}
            value={sheetName}
            options={sheets.map((sheet) => ({ label: `${sheet.name}（${sheet.rows} 行）`, value: sheet.name }))}
            onChange={(value) => onSheetChange(String(value))}
          />
        </div>
      </div>

      {missing.length > 0 ? (
        <Alert
          theme="warning"
          message={`缺失 ${missing.length} 个必填字段映射：${missing.map((field) => field.label).join('、')}。请从未匹配列的下拉框中指定来源列，或返回检查文件是否缺少必填列。`}
          style={{ marginBottom: 16 }}
          data-testid="mapping-warning"
        />
      ) : null}

      <div className="mapping-grid">
        <div className="mapping-panel">
          <div className="mapping-panel-head">
            <span className="mapping-panel-title">已匹配</span>
            <span className="panel-count">{matched.length}</span>
          </div>
          <div className="mapping-panel-body">
            {matched.length === 0 ? <div className="mapping-empty">还没有已匹配的列</div> : null}
            {matched.map((entry) => (
              <div className="mapping-row" key={entry.column}>
                <div className="mapping-row-head">
                  <span className="mapping-col">{entry.column}</span>
                  <Tag theme="success" variant="light" size="small">{targetLabel(entry.target)}</Tag>
                </div>
                <div className="mapping-sample">样例：{entry.sample}</div>
                <button type="button" className="link-btn" style={{ marginTop: 6 }} onClick={() => onAssign(entry.column, null)}>
                  取消映射
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mapping-panel">
          <div className="mapping-panel-head">
            <span className="mapping-panel-title">未匹配（可指定目标字段或忽略）</span>
            <span className="panel-count">{unmatched.length}</span>
          </div>
          <div className="mapping-panel-body">
            {unmatched.length === 0 ? <div className="mapping-empty">所有来源列都已处理</div> : null}
            {unmatched.map((entry) => (
              <div className="mapping-row" key={entry.column} data-testid={`unmatched-${entry.column}`}>
                <div className="mapping-row-head">
                  <span className="mapping-col">{entry.column}</span>
                </div>
                <div className="mapping-sample">样例：{entry.sample}</div>
                <div className="mapping-select">
                  <Select
                    style={{ width: '100%' }}
                    aria-label={`为 ${entry.column} 选择目标字段`}
                    value={entry.target ?? IGNORE}
                    options={options}
                    onChange={(value) => onAssign(entry.column, value === IGNORE ? null : String(value))}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mapping-panel">
          <div className="mapping-panel-head">
            <span className="mapping-panel-title">缺失必填</span>
            <span className="panel-count">{missing.length}</span>
          </div>
          <div className="mapping-panel-body" data-testid="missing-required">
            {missing.length === 0 ? (
              <div className="mapping-empty">所有必填字段均已映射</div>
            ) : (
              missing.map((field) => (
                <div className="missing-item" key={field.key}>
                  <span className="missing-name">{field.label}</span>
                  <Tag theme="danger" variant="light" size="small">必填未映射</Tag>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onBack}>上一步</Button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {missing.length > 0 ? (
            <span className="footer-hint">还有 {missing.length} 个必填字段未映射，无法进入下一步</span>
          ) : null}
          <Button
            theme="primary"
            disabled={missing.length > 0 || !sheetName}
            onClick={onNext}
            data-testid="mapping-next"
          >
            下一步：预演校验
          </Button>
        </div>
      </div>
    </section>
  );
}
