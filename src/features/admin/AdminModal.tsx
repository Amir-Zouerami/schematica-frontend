import { useState } from 'react';

import { AuditPanel } from '@/features/admin/AuditPanel';
import { MaintenancePanel } from '@/features/admin/MaintenancePanel';
import { NamespacesPanel } from '@/features/admin/NamespacesPanel';
import { SignUpPanel } from '@/features/admin/SignUpPanel';
import { TeamsPanel } from '@/features/admin/TeamsPanel';
import { UsersPanel } from '@/features/admin/UsersPanel';
import { Modal } from '@/shared/ui/porcelain/Modal';

const tabs = [
  { key: 'users', label: 'Users', Panel: UsersPanel },
  { key: 'teams', label: 'Teams', Panel: TeamsPanel },
  { key: 'namespaces', label: 'Namespaces', Panel: NamespacesPanel },
  { key: 'sign-up', label: 'Sign-up', Panel: SignUpPanel },
  { key: 'audit', label: 'Audit trail', Panel: AuditPanel },
  { key: 'maintenance', label: 'Maintenance', Panel: MaintenancePanel },
] as const;

function AdminModal({ onClose }: { onClose: () => void }) {
  const [active, setActive] = useState<(typeof tabs)[number]['key']>('users');
  const { Panel } = tabs.find((tab) => tab.key === active) ?? tabs[0];

  return (
    <Modal size="huge" title="Admin panel" onClose={onClose}>
      <div className="modal-tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={tab.key === active}
            onClick={() => setActive(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="modal-body flex-1">
        <Panel />
      </div>
    </Modal>
  );
}

export default AdminModal;
