import type { ReactNode } from 'react';

import { Info } from 'lucide-react';

import type { InheritedAccess, VersionedAccessList } from '@/entities/access/accessGateway';

interface NamespaceAccessNoticeProps {
  inherited: InheritedAccess;
  /** The access list as edited, to tell which inherited roles the project already replaces. */
  current: VersionedAccessList;
  personName: (userId: string) => string;
  teamName: (teamId: string) => string;
}

/**
 * Explains how a namespace and a project share the say over who can do what, and lists what the
 * namespace gives, so an administrator knows what a change here will and will not affect.
 */
export function NamespaceAccessNotice({
  inherited,
  current,
  personName,
  teamName,
}: NamespaceAccessNoticeProps) {
  const rows: { key: string; name: ReactNode; role: string; replaced: boolean }[] = [
    ...inherited.members.map((member) => ({
      key: `user:${member.userId}`,
      name: personName(member.userId),
      role: member.role,
      replaced: current.members.some((entry) => entry.userId === member.userId),
    })),
    ...inherited.teams.map((grant) => ({
      key: `team:${grant.teamId}`,
      name: teamName(grant.teamId),
      role: grant.role,
      replaced: current.teams.some((entry) => entry.teamId === grant.teamId),
    })),
  ];

  return (
    <section className="stack">
      <div className="info-box" role="note">
        <Info aria-hidden />
        <div>
          <p>
            This project is in the namespace{' '}
            <bdi className="font-semibold">{inherited.namespaceName}</bdi>. Whoever holds a role on
            that namespace holds it here too.
          </p>
          <p>
            <strong>Access given on this project wins.</strong> A person or team you add below
            replaces their namespace role on this project, whether that makes it higher or lower.
            That includes someone who is in a team you add: their namespace role stops applying
            here, even if another team gave it to them.
          </p>
          <p>
            <strong>Denied beats everything.</strong> A denied person cannot see this project at
            all, whatever the namespace or a team gives them.
          </p>
        </div>
      </div>
      <div>
        <h3 className="section-title !mb-1">From the namespace</h3>
        <p className="hint-text">
          Read-only here. An administrator changes these in the admin panel, under Namespaces.
        </p>
        {rows.length === 0 ? <p className="hint-text py-2">Nobody.</p> : null}
        {rows.map((row) => (
          <div key={row.key} className="member">
            <span className="member-name">
              <bdi>{row.name}</bdi>
              {row.replaced ? (
                <span className="hint-text block">Replaced by access on this project</span>
              ) : null}
            </span>
            <span className="hint-text">{row.role}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
