import { useEffect, useState } from 'react';
import { getMe } from './api/client';
import type { CurrentUser, Role } from './api/types';
import AppShell from './components/AppShell';
import { PermissionProvider, type PermissionState } from './lib/permissions';
import { matchBatchId, readQuery, replaceQuery, usePath } from './lib/router';
import ImportDetailPage from './pages/ImportDetailPage';
import ImportListPage from './pages/ImportListPage';
import ImportWizardPage from './pages/ImportWizardPage';

function initialRole(): Role {
  const value = readQuery('role');
  return value === 'operator' || value === 'viewer' ? value : 'admin';
}

function NotFound() {
  return (
    <div className="card card-pad">
      <h1 className="page-title">页面不存在</h1>
      <p className="page-sub">请从导入中心进入批次列表。</p>
    </div>
  );
}

function IdentitySkeleton() {
  return (
    <div>
      <div className="page-head">
        <div>
          <div className="skeleton-row" style={{ width: 180, height: 26, marginBottom: 10 }} />
          <div className="skeleton-row" style={{ width: 320, height: 14 }} />
        </div>
      </div>
      <div className="card table-card" data-testid="identity-loading" role="status" aria-label="正在读取身份与权限">
        <div className="skeleton-table">
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="skeleton-grid" key={index}>
              {Array.from({ length: 9 }).map((__, cell) => (
                <div className="skeleton-row" key={cell} style={{ height: cell === 0 ? 20 : 14 }} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Route({ path, skeleton }: { path: string; skeleton: boolean }) {
  const batchId = matchBatchId(path);
  if (path === '/data/imports' || path === '/') return <ImportListPage skeleton={skeleton} />;
  if (path === '/data/imports/new') return <ImportWizardPage />;
  if (batchId) return <ImportDetailPage batchId={batchId} />;
  return <NotFound />;
}

export default function App() {
  const path = usePath();
  const [role, setRole] = useState<Role>(initialRole);
  const [state, setState] = useState<PermissionState>({ user: null, loading: true, error: null });

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));
    getMe(role)
      .then((user: CurrentUser) => {
        if (alive) setState({ user, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (alive) {
          setState({
            user: null,
            loading: false,
            error: error instanceof Error ? error.message : '无法读取当前身份',
          });
        }
      });
    return () => {
      alive = false;
    };
  }, [role]);

  const skeleton = readQuery('state') === 'loading';

  const handleRoleChange = (next: Role) => {
    setRole(next);
    replaceQuery('role', next);
  };

  // 身份未就绪时先展示骨架：权限码决定按钮是否渲染，避免先渲染后消失的闪烁。
  const pending = state.loading;

  return (
    <PermissionProvider value={state}>
      <AppShell role={role} user={state.user} onRoleChange={handleRoleChange}>
        {pending ? <IdentitySkeleton /> : <Route path={path} skeleton={skeleton} />}
      </AppShell>
    </PermissionProvider>
  );
}
