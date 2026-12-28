export type ProjectRole = 'owner' | 'editor' | 'viewer';

export interface AccessList {
  members: { userId: string; role: ProjectRole }[];
  teams: { teamId: string; role: ProjectRole }[];
  deniedUserIds: string[];
}

/** What the project's namespace gives people, until the project gives them access of its own. */
export interface InheritedAccess {
  namespaceId: string;
  namespaceName: string;
  members: { userId: string; role: ProjectRole }[];
  teams: { teamId: string; role: ProjectRole }[];
}

export interface VersionedAccessList extends AccessList {
  etag: string;
  inherited: InheritedAccess;
}

export interface MyAccess {
  role: ProjectRole | null;
  permissions: string[];
}

export interface Invitation {
  id: string;
  email: string;
  role: ProjectRole;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  expiresAt: string;
}

export interface PendingInvitation {
  id: string;
  projectName: string;
  role: ProjectRole;
  inviter: { displayName: string };
  expiresAt: string;
}

export interface AccessGateway {
  mine(projectId: string, signal?: AbortSignal): Promise<MyAccess>;
  get(projectId: string, signal?: AbortSignal): Promise<VersionedAccessList>;
  replace(projectId: string, etag: string, access: AccessList): Promise<VersionedAccessList>;
  invitations(projectId: string, signal?: AbortSignal): Promise<Invitation[]>;
  invite(projectId: string, email: string, role: ProjectRole): Promise<void>;
  revokeInvitation(projectId: string, invitationId: string): Promise<void>;
  myInvitations(signal?: AbortSignal): Promise<PendingInvitation[]>;
  accept(invitationId: string): Promise<void>;
}
