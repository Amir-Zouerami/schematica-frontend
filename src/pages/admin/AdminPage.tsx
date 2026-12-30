import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  Clock,
  Database,
  FolderOpen,
  LayoutDashboard,
  Menu,
  Moon,
  Shield,
  Sun,
  UserCog,
  Users,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { useGateways } from '@/entities/gateways/gateways';
import { namespaceAccessQuery } from '@/entities/namespace/queries';
import { Avatar } from '@/entities/people/Avatar';
import { teamsQuery } from '@/entities/people/queries';
import { useSessionStore } from '@/entities/session/sessionStore';
import { AuditPanel } from '@/features/admin/AuditPanel';
import { MaintenancePanel } from '@/features/admin/MaintenancePanel';
import { NamespacesPanel } from '@/features/admin/NamespacesPanel';
import { type AdminSectionKey, OverviewPanel } from '@/features/admin/OverviewPanel';
import { adminUsersQuery } from '@/features/admin/queries';
import { SignUpPanel } from '@/features/admin/SignUpPanel';
import { TeamsPanel } from '@/features/admin/TeamsPanel';
import { UsersPanel } from '@/features/admin/UsersPanel';
import { queryKeys } from '@/shared/api/queryKeys';
import { LogoMark } from '@/shared/ui/porcelain/LogoMark';

const sections: {
  key: AdminSectionKey;
  label: string;
  group: 'admin' | 'instance';
  Icon: typeof LayoutDashboard;
}[] = [
  { key: 'overview', label: 'Overview', group: 'admin', Icon: LayoutDashboard },
  { key: 'users', label: 'Users', group: 'admin', Icon: Users },
  { key: 'teams', label: 'Teams', group: 'admin', Icon: UserCog },
  { key: 'namespaces', label: 'Namespaces', group: 'admin', Icon: FolderOpen },
  { key: 'sign-up', label: 'Sign-up & access', group: 'instance', Icon: Shield },
  { key: 'audit', label: 'Audit trail', group: 'instance', Icon: Clock },
  { key: 'maintenance', label: 'Maintenance', group: 'instance', Icon: Database },
];

function isAdminSection(value: string | null): value is AdminSectionKey {
  return sections.some((section) => section.key === value);
}

function AdminPage() {
  const { admin, auth, namespaces: namespaceGateway, people } = useGateways();
  const user = useSessionStore((state) => state.user);
  const { resolvedTheme, setTheme } = useTheme();
  const [params, setParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openNewUser, setOpenNewUser] = useState(false);

  const activeParam = params.get('tab');
  const active: AdminSectionKey = isAdminSection(activeParam) ? activeParam : 'overview';
  const activeMeta = sections.find((s) => s.key === active) ?? sections[0];

  const isAdmin = user?.systemRole === 'admin';
  const users = useQuery({ ...adminUsersQuery(admin), enabled: isAdmin });
  const teams = useQuery({ ...teamsQuery(people), enabled: isAdmin });
  const namespaces = useQuery({ ...namespaceAccessQuery(namespaceGateway), enabled: isAdmin });
  const integrity = useQuery({
    queryKey: queryKeys.admin.integrity(),
    queryFn: ({ signal }) => admin.integrity(signal),
    enabled: isAdmin,
  });
  const info = useQuery({
    queryKey: queryKeys.systemInfo(),
    queryFn: ({ signal }) => auth.systemInfo(signal),
    enabled: isAdmin,
  });

  if (!isAdmin) {
    return (
      <div className="empty pt-40">
        <p>Only administrators can access this page.</p>
        <Link className="link-button" to="/">
          Back to projects
        </Link>
      </div>
    );
  }

  const navigate = (next: AdminSectionKey) => {
    setMenuOpen(false);
    setOpenNewUser(false);
    setParams(next === 'overview' ? {} : { tab: next }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openCreateUser = () => {
    setMenuOpen(false);
    setOpenNewUser(true);
    setParams({ tab: 'users' }, { replace: true });
  };

  const counts: Partial<Record<AdminSectionKey, number | undefined>> = {
    users: users.data?.length,
    teams: teams.data?.length,
    namespaces: namespaces.data?.length,
  };

  const report = integrity.data;
  const dark = resolvedTheme === 'dark';

  const navGroup = (group: 'admin' | 'instance') =>
    sections
      .filter((s) => s.group === group)
      .map(({ key, label, Icon }) => {
        const count = counts[key];
        return (
          <button
            key={key}
            type="button"
            className="admin-nav-item"
            aria-current={key === active ? 'page' : undefined}
            onClick={() => navigate(key)}
          >
            <Icon />
            <span>{label}</span>
            {count === undefined ? null : <span className="admin-nav-count">{count}</span>}
          </button>
        );
      });

  return (
    <div className="admin-shell">
      <div
        className={`admin-scrim${menuOpen ? ' is-open' : ''}`}
        aria-hidden="true"
        onClick={() => setMenuOpen(false)}
      />

      <aside className={`admin-sidebar${menuOpen ? ' is-open' : ''}`}>
        <Link className="admin-brand" to="/admin">
          <LogoMark />
          <span>Schematica</span>
          {info.data === undefined ? null : (
            <span className="admin-brand-version">v{info.data.application.version}</span>
          )}
        </Link>

        <Link className="admin-back" to="/">
          <ChevronLeft />
          <span>Back to projects</span>
        </Link>

        <div className="admin-nav-label">Administration</div>
        {navGroup('admin')}

        <div className="admin-nav-label">Instance</div>
        {navGroup('instance')}

        <div className="admin-sidebar-footer">
          {report === undefined ? null : (
            <div className={`admin-health-pill${report.valid ? '' : ' is-bad'}`}>
              <span className="admin-health-dot" />
              <span>{report.valid ? `${report.provider} healthy` : 'Integrity issue'}</span>
              <small>v{report.schemaVersion}</small>
            </div>
          )}
          <div className="admin-me">
            <Avatar userId={user.id} name={user.displayName} />
            <div className="admin-me-info">
              <span className="admin-me-name">
                <bdi>{user.displayName}</bdi>
              </span>
              <span className="admin-me-role">Administrator</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="icon-button admin-menu-btn"
            aria-label="Open navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <Menu />
          </button>
          <div className="admin-crumb">
            <span>Admin</span>
            <span>/</span>
            <strong>{activeMeta?.label ?? 'Overview'}</strong>
          </div>
          <div className="admin-topbar-actions">
            <button
              type="button"
              className="icon-button"
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setTheme(dark ? 'light' : 'dark')}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </header>

        <main className="admin-content">
          {active === 'overview' ? (
            <OverviewPanel onNavigate={navigate} onCreateUser={openCreateUser} />
          ) : null}
          {active === 'users' ? (
            <UsersPanel key={openNewUser ? 'create' : 'list'} startCreating={openNewUser} />
          ) : null}
          {active === 'teams' ? <TeamsPanel /> : null}
          {active === 'namespaces' ? <NamespacesPanel /> : null}
          {active === 'sign-up' ? <SignUpPanel /> : null}
          {active === 'audit' ? <AuditPanel /> : null}
          {active === 'maintenance' ? <MaintenancePanel /> : null}
        </main>
      </div>
    </div>
  );
}

export default AdminPage;
