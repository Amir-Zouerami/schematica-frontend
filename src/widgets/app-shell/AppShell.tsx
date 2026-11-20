import { Outlet } from 'react-router-dom';

import { AppHeader } from '@/widgets/app-shell/AppHeader';
import { AppSidebar } from '@/widgets/app-shell/AppSidebar';

export function AppShell() {
  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <AppSidebar />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
