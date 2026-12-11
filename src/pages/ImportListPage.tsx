import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, DateRangePicker, Empty, Select, Table } from 'tdesign-react';
import type { PrimaryTableCol } from 'tdesign-react';
import { listImports } from '../api/client';
import type { BatchListParams, ImportBatch, ImportStatus, SourceType } from '../api/types';
import StatusTag from '../components/StatusTag';
import { formatDateTime, shortBatchNo } from '../lib/format';
import { hasPermission, usePermissions } from '../lib/permissions';
import { navigate } from '../lib/router';
import { SOURCE_LABELS, STATUS_META } from '../lib/status';

const EMPTY_FILTERS: BatchListParams = { sourceType: '', status: '', dateFrom: '', dateTo: '' };

const SOURCE_OPTIONS = [
  { label: '全部来源', value: '' },
  ...(Object.keys(SOURCE_LABELS) as SourceType[]).map((key) => ({ label: SOURCE_LABELS[key], value: key })),
];

const STATUS_OPTIONS = [
  { label: '全部状态', value: '' },
  ...(Object.keys(STATUS_META) as ImportStatus[]).map((key) => ({ label: STATUS_META[key].label, value: key })),
];

interface ListState {
  loading: boolean;
  error: string | null;
  items: ImportBatch[];
  total: number;
}

interface Props {
  /** 仅演示/取证用：直接展示加载骨架（state=loading），不发起请求。 */
  skeleton?: boolean;
}

export default function ImportListPage({ skeleton = false }: Props) {
  const permissions = usePermissions();
  const [filters, setFilters] = useState<BatchListParams>(EMPTY_FILTERS);
  const [state, setState] = useState<ListState>({ loading: true, error: null, items: [], total: 0 });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (skeleton) return undefined;
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    listImports(filters)
      .then((result) => {
        if (alive) setState({ loading: false, error: null, items: result.items, total: result.total });
      })
      .catch((error: unknown) => {
        if (alive) {
          setState({
            loading: false,
            error: error instanceof Error ? error.message : '批次列表加载失败',
            items: [],
            total: 0,
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [filters, reloadKey, skeleton]);

  const updateFilter = useCallback(<K extends keyof BatchListParams>(key: K, value: BatchListParams[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const columns = useMemo<PrimaryTableCol<ImportBatch>[]>(
    () => [
      {
        colKey: 'batchNo',
        title: '批次号（前 8 位）',
        width: 150,
        cell: ({ row }) => (
          <span className="mono" title={row.batchNo}>
            {shortBatchNo(row.batchNo)}
          </span>
        ),
      },
      {
        colKey: 'sourceType',
        title: '来源类型',
        width: 168,
        cell: ({ row }) => SOURCE_LABELS[row.sourceType],
      },
      {
        colKey: 'fileName',
        title: '文件名',
        width: 230,
        ellipsis: true,
        cell: ({ row }) => <span title={row.fileName}>{row.fileName}</span>,
      },
      {
        colKey: 'status',
        title: '状态',
        width: 104,
        cell: ({ row }) => <StatusTag status={row.status} />,
      },
      {
        colKey: 'create',
        title: '新增',
        width: 78,
        align: 'right',
        cell: ({ row }) => <span className="mono">{row.counts.create}</span>,
      },
      {
        colKey: 'update',
        title: '更新',
        width: 78,
        align: 'right',
        cell: ({ row }) => <span className="mono">{row.counts.update}</span>,
      },
      {
        colKey: 'error',
        title: '错误',
        width: 78,
        align: 'right',
        cell: ({ row }) => (
          <span className="mono" style={row.counts.error > 0 ? { color: 'var(--danger)' } : undefined}>
            {row.counts.error}
          </span>
        ),
      },
      {
        colKey: 'operator',
        title: '操作人',
        width: 100,
        cell: ({ row }) => row.operator,
      },
      {
        colKey: 'createdAt',
        title: '创建时间',
        width: 150,
        cell: ({ row }) => <span className="mono">{formatDateTime(row.createdAt)}</span>,
      },
      {
        colKey: 'actions',
        title: '操作',
        width: 96,
        fixed: 'right',
        cell: ({ row }) => (
          <button
            type="button"
            className="link-btn"
            onClick={() => navigate(`/data/imports/${row.id}`)}
          >
            查看详情
          </button>
        ),
      },
    ],
    [],
  );

  const rangeValue =
    filters.dateFrom || filters.dateTo ? [filters.dateFrom ?? '', filters.dateTo ?? ''] : undefined;

  const hasFilter = Boolean(filters.sourceType || filters.status || filters.dateFrom || filters.dateTo);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">导入中心</h1>
          <p className="page-sub">批次列表 · 六步导入向导 · 对账报告与回滚（演示数据，接口由 MSW mock）</p>
        </div>
        <div className="page-head-actions">
          {hasPermission(permissions, 'import:upload') ? (
            <Button theme="primary" onClick={() => navigate('/data/imports/new')}>
              新建导入
            </Button>
          ) : (
            <span className="role-note">当前角色无 import:upload 权限，新建入口已隐藏</span>
          )}
        </div>
      </div>

      <div className="card">
        <div className="filter-bar">
          <div className="filter-item">
            <span className="filter-label">来源类型</span>
            <Select
              style={{ width: 190 }}
              value={filters.sourceType || ''}
              options={SOURCE_OPTIONS}
              onChange={(value) => updateFilter('sourceType', value as SourceType | '')}
            />
          </div>
          <div className="filter-item">
            <span className="filter-label">状态</span>
            <Select
              style={{ width: 150 }}
              value={filters.status || ''}
              options={STATUS_OPTIONS}
              onChange={(value) => updateFilter('status', value as ImportStatus | '')}
            />
          </div>
          <div className="filter-item">
            <span className="filter-label">创建时间</span>
            <DateRangePicker
              style={{ width: 260 }}
              clearable
              valueType="YYYY-MM-DD"
              value={rangeValue ?? []}
              onChange={(value) => {
                const list = Array.isArray(value) ? value.map((item) => String(item)) : [];
                updateFilter('dateFrom', list[0] ?? '');
                updateFilter('dateTo', list[1] ?? '');
              }}
            />
          </div>
          <div className="filter-spacer" />
          <Button
            variant="outline"
            disabled={!hasFilter}
            onClick={() => setFilters(EMPTY_FILTERS)}
          >
            重置筛选
          </Button>
          <Button variant="text" onClick={() => setReloadKey((key) => key + 1)}>
            刷新
          </Button>
        </div>
      </div>

      {state.error ? (
        <Alert
          className="load-error"
          theme="error"
          message={`批次列表加载失败：${state.error}`}
          operation={
            <Button size="small" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
              重试
            </Button>
          }
        />
      ) : null}

      <div className="card table-card">
        {skeleton || state.loading ? (
          <div className="skeleton-table" role="status" aria-label="批次列表加载中" data-testid="list-loading">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="skeleton-grid" key={index}>
                {Array.from({ length: 9 }).map((__, cell) => (
                  <div className="skeleton-row" key={cell} style={{ height: cell === 0 ? 20 : 14 }} />
                ))}
              </div>
            ))}
          </div>
        ) : state.items.length === 0 ? (
          <div className="empty-wrap">
            <Empty description="没有符合筛选条件的导入批次" />
            <Button variant="outline" onClick={() => setFilters(EMPTY_FILTERS)} disabled={!hasFilter}>
              清空筛选条件
            </Button>
          </div>
        ) : (
          <>
            <Table
              data={state.items}
              columns={columns}
              rowKey="id"
              hover
              tableLayout="fixed"
              size="medium"
            />
            <div className="table-foot">
              <span>共 {state.total} 条批次</span>
              <span>批次号列展示前 8 位，完整批次号见详情页</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
