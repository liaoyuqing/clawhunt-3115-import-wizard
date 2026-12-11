import { useMemo, useState } from 'react';
import { Alert, Button, Select, Table, Tag } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import type { PreviewResult, PreviewRow, RowAction } from '../../api/types';
import { ACTION_LABELS, ACTION_THEME, ISSUE_LABELS, ISSUE_LABELS_KEYS } from '../../lib/status';

interface Props {
  preview: PreviewResult;
  onBack: () => void;
  onNext: () => void;
}

const ACTION_OPTIONS = [
  { label: '全部动作', value: '' },
  ...(Object.keys(ACTION_LABELS) as RowAction[]).map((key) => ({ label: ACTION_LABELS[key], value: key })),
];

export default function StepPreview({ preview, onBack, onNext }: Props) {
  const [action, setAction] = useState<RowAction | ''>('');
  const [issueCode, setIssueCode] = useState('');

  // 问题代码筛选项来自完整校验结果（而非当前表格行），切换动作筛选后仍可继续按代码过滤。
  const issueOptions = useMemo(() => {
    const codes = Array.from(new Set(ISSUE_LABELS_KEYS)).sort();
    return [{ label: '全部问题代码', value: '' }, ...codes.map((code) => ({ label: `${code} · ${ISSUE_LABELS[code] ?? ''}`, value: code }))];
  }, []);

  const rows = useMemo(
    () =>
      preview.rows.filter(
        (row) => (!action || row.action === action) && (!issueCode || row.issueCode === issueCode),
      ),
    [preview.rows, action, issueCode],
  );

  const columns: PrimaryTableCol<PreviewRow>[] = [
    { colKey: 'line', title: '行号', width: 76, cell: ({ row }) => <span className="mono">{row.line}</span> },
    { colKey: 'memberNo', title: '会员编号', width: 136, cell: ({ row }) => <span className="mono">{row.memberNo || '—'}</span> },
    { colKey: 'company', title: '企业名称', width: 230, ellipsis: true },
    { colKey: 'mobile', title: '手机号', width: 136 },
    {
      colKey: 'action',
      title: '校验动作',
      width: 96,
      cell: ({ row }) => (
        <Tag theme={ACTION_THEME[row.action]} variant="light" size="small">
          {ACTION_LABELS[row.action]}
        </Tag>
      ),
    },
    {
      colKey: 'issue',
      title: '问题代码 / 说明',
      width: 250,
      cell: ({ row }) =>
        row.issueCode ? (
          <div>
            <span className="tag-code">{row.issueCode}</span>
            <div className="issue-message">{row.issueMessage}</div>
          </div>
        ) : (
          <span className="muted">—</span>
        ),
    },
  ];

  const renderExpanded = ({ row }: { row: PreviewRow }) => (
    <div className="expand-body">
      {row.action === 'update' && row.diff.length > 0 ? (
        <div>
          <div className="expand-title">字段差异（{row.diff.length} 项）</div>
          <div className="diff-table">
            <div className="diff-head">
              <span>字段</span>
              <span>导入前</span>
              <span>导入后</span>
            </div>
            {row.diff.map((item) => (
              <div className="diff-row" key={item.field}>
                <span>{item.field}</span>
                <span className="diff-before">{item.before}</span>
                <span className="diff-after">{item.after}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {row.issueCode ? (
        <div className="expand-issue">
          <div className="expand-title">错误说明</div>
          <div>
            {row.issueCode} · {ISSUE_LABELS[row.issueCode] ?? '未知问题'}：{row.issueMessage}
          </div>
          {row.rawValue ? <div className="muted">原始值：{row.rawValue}</div> : null}
        </div>
      ) : null}
      {!row.issueCode && !(row.action === 'update' && row.diff.length > 0) ? (
        <div className="muted">该行没有字段差异或错误，将直接{ACTION_LABELS[row.action]}。</div>
      ) : null}
    </div>
  );

  return (
    <section aria-labelledby="step-preview-title">
      <h2 className="wizard-section-title" id="step-preview-title">预演校验结果</h2>
      <p className="wizard-section-hint">
        校验在正式写入前完成；错误行不会写入，可在正式导入时选择跳过错误行继续。
      </p>

      <div className="count-grid">
        <div className="count-card"><div className="count-label">新增</div><div className="count-value">{preview.counts.create}</div></div>
        <div className="count-card"><div className="count-label">更新</div><div className="count-value">{preview.counts.update}</div></div>
        <div className="count-card"><div className="count-label">跳过</div><div className="count-value">{preview.counts.skip}</div></div>
        <div className="count-card error"><div className="count-label">错误</div><div className="count-value">{preview.counts.error}</div></div>
        <div className="count-card total"><div className="count-label">总计</div><div className="count-value">{preview.counts.total}</div></div>
      </div>

      {preview.counts.error > 0 ? (
        <Alert
          theme="warning"
          message={`校验发现 ${preview.counts.error} 行错误：错误行不会写入会员库，展开行可查看问题代码与中文说明。`}
          style={{ marginBottom: 14 }}
        />
      ) : null}

      <div className="filter-bar" style={{ padding: '0 0 12px' }}>
        <div className="filter-item">
          <span className="filter-label">校验动作</span>
          <Select style={{ width: 150 }} value={action} options={ACTION_OPTIONS} onChange={(value) => setAction(value as RowAction | '')} />
        </div>
        <div className="filter-item">
          <span className="filter-label">问题代码</span>
          <Select style={{ width: 210 }} value={issueCode} options={issueOptions} onChange={(value) => setIssueCode(String(value))} />
        </div>
        <div className="filter-spacer" />
        <span className="muted">当前展示 {rows.length} / {preview.rows.length} 行</span>
      </div>

      <Table
        data={rows}
        columns={columns}
        rowKey="line"
        tableLayout="fixed"
        expandedRow={renderExpanded}
        size="small"
      />

      <div className="wizard-footer" style={{ margin: '26px -30px 0' }}>
        <Button variant="outline" onClick={onBack}>上一步</Button>
        <Button theme="primary" onClick={onNext} data-testid="preview-next">下一步：确认导入</Button>
      </div>
    </section>
  );
}
