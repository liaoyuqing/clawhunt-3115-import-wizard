import { Button, Tag } from 'tdesign-react';
import type { ImportSpace, SourceType } from '../../api/types';
import { SOURCE_HINTS, SOURCE_LABELS } from '../../lib/status';

interface Props {
  sourceType: SourceType | '';
  spaceId: string;
  spaces: ImportSpace[];
  spacesLoading: boolean;
  onSourceChange: (value: SourceType) => void;
  onSpaceChange: (value: string) => void;
  onCancel: () => void;
  onNext: () => void;
}

export default function StepSource({
  sourceType,
  spaceId,
  spaces,
  spacesLoading,
  onSourceChange,
  onSpaceChange,
  onCancel,
  onNext,
}: Props) {
  const space = spaces.find((item) => item.id === spaceId);
  const canNext = Boolean(sourceType && space && space.ready);

  return (
    <section aria-labelledby="step-source-title">
      <h2 className="wizard-section-title" id="step-source-title">选择来源类型与所属空间</h2>
      <p className="wizard-section-hint">
        导入前请确认所属空间的前置条件全部满足；条件不满足时无法进入下一步。
      </p>

      <div className="field-block" style={{ width: '100%' }}>
        <span className="field-label">来源类型<span className="req">*</span></span>
        <div className="source-options" role="radiogroup" aria-label="来源类型">
          {(Object.keys(SOURCE_LABELS) as SourceType[]).map((key) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={sourceType === key}
              className={`source-option ${sourceType === key ? 'selected' : ''}`}
              onClick={() => onSourceChange(key)}
            >
              <div className="source-option-title">{SOURCE_LABELS[key]}</div>
              <div className="source-option-desc">{SOURCE_HINTS[key]}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="field-block" style={{ width: '100%', marginTop: 20 }}>
        <span className="field-label">所属空间<span className="req">*</span></span>
        <div className="space-options" role="radiogroup" aria-label="所属空间">
          {spaces.map((item) => (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={spaceId === item.id}
              className={`space-option ${spaceId === item.id ? 'selected' : ''}`}
              onClick={() => onSpaceChange(item.id)}
            >
              <span className="space-name">{item.name}</span>
              <Tag theme={item.ready ? 'success' : 'danger'} variant="light" size="small">
                {item.ready ? '条件满足' : '存在未满足条件'}
              </Tag>
            </button>
          ))}
          {spacesLoading ? <span className="muted" style={{ fontSize: 12 }}>正在读取空间…</span> : null}
        </div>
      </div>

      {space ? (
        <div style={{ marginTop: 18 }}>
          <div className="field-label" style={{ marginBottom: 8 }}>
            前置条件检查
            {space.ready ? (
              <Tag theme="success" variant="light" size="small" style={{ marginLeft: 8 }}>全部满足</Tag>
            ) : (
              <Tag theme="danger" variant="light" size="small" style={{ marginLeft: 8 }}>未满足</Tag>
            )}
          </div>
          <div className="prereq-list" data-testid="prereq-list">
            {space.prerequisites.map((item) => (
              <div className={`prereq-item ${item.ok ? '' : 'bad'}`} key={item.key}>
                <span className={`prereq-icon ${item.ok ? 'ok' : 'bad'}`} aria-hidden="true">
                  {item.ok ? '✓' : '!'}
                </span>
                <div>
                  <div className="prereq-title">{item.label}</div>
                  <div className="prereq-hint">{item.hint}</div>
                </div>
              </div>
            ))}
          </div>
          {!space.ready ? (
            <p className="field-hint" style={{ color: 'var(--danger)', fontSize: 12, marginTop: 10 }}>
              当前空间存在未满足的前置条件，请先在空间设置中处理后再导入。
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onCancel}>取消</Button>
        <Button theme="primary" disabled={!canNext} onClick={onNext} data-testid="source-next">
          下一步：上传文件
        </Button>
      </div>
    </section>
  );
}
