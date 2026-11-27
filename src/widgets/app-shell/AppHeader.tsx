import { Link } from 'react-router-dom';

import { UserMenu } from '@/features/auth/ui/UserMenu';
import { ThemeToggle } from '@/features/theme-toggle/ui/ThemeToggle';
import { appEnv } from '@/shared/config/env';

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
            S
          </div>
          <div className="leading-tight">
            <div className="font-semibold tracking-tight">{appEnv.appName}</div>
            <div className="text-xs text-muted-foreground">API design system</div>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
