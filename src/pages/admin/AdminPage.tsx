import { Navigate } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { DataPanel, UsersPanel } from '@/features/admin/ui/AdminPanels';

function AdminPage() {
  const isAdmin = useSessionStore((state) => state.user?.systemRole === 'admin');
  if (!isAdmin) return <Navigate to="/" replace />;

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
      <UsersPanel />
      <DataPanel />
    </div>
  );
}

export default AdminPage;
