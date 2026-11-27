import { FolderKanban, Shield, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { cn } from '@/shared/lib/cn';

const shellLinks = [
  { label: 'Projects', href: '/', icon: FolderKanban, adminOnly: false },
  { label: 'Admin', href: '/admin', icon: Shield, adminOnly: true },
] as const;

function navLinkClass(isActive: boolean) {
  return cn(
    'flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors',
    isActive
      ? 'bg-primary text-primary-foreground shadow-sm'
      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
  );
}

export function AppSidebar() {
  const isAdmin = useSessionStore((state) => state.user?.systemRole === 'admin');
  const links = shellLinks.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="hidden w-64 shrink-0 lg:block">
      <div className="sticky top-20 space-y-4">
        <div className="card-porcelain rounded-2xl p-3">
          <div className="mb-2 flex items-center gap-2 px-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-3.5" />
            Workspace
          </div>
          <nav className="grid gap-1">
            {links.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={({ isActive }) => navLinkClass(isActive)}
                >
                  <Icon className="size-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </aside>
  );
}
