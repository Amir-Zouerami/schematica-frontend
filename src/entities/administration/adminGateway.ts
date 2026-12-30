import type { SystemRole, User } from '@/entities/auth/authGateway';
import type { Team } from '@/entities/people/peopleGateway';
import type { Page } from '@/entities/project/projectGateway';

export interface AuditEvent {
  id: string;
  projectId: string | null;
  action: string;
  actor: { id?: string | undefined; displayName?: string | undefined };
  subject: { type: string; id?: string | undefined };
  summary: string;
  metadata: Record<string, unknown>;
  occurredAt: string;
}

export interface AuditFilter {
  actorId?: string;
  action?: string;
  targetId?: string;
}

export interface IntegrityReport {
  checkedAt: string;
  valid: boolean;
  provider: string;
  recordCount: number;
  schemaVersion: number;
  issues: { code: string; message: string }[];
}

export interface Backup {
  id: string;
  createdAt: string;
  sizeBytes: number;
}

export interface BackupDetail {
  summary: Backup;
  snapshot: Record<string, unknown>;
}

/** Which ways a person may create their own account. */
export interface SignUpSettings {
  password: boolean;
  /** By signing in through GitLab for the first time. */
  external: boolean;
}

export interface AdminGateway {
  signUpSettings(signal?: AbortSignal): Promise<SignUpSettings>;
  /** Only the switches given are changed. */
  updateSignUpSettings(changes: Partial<SignUpSettings>): Promise<SignUpSettings>;
  users(signal?: AbortSignal): Promise<User[]>;
  createUser(input: {
    email: string;
    displayName: string;
    password: string;
    systemRole: SystemRole;
  }): Promise<User>;
  updateUser(
    userId: string,
    change: {
      status?: User['status'];
      systemRole?: SystemRole;
      displayName?: string;
      emailVerified?: true;
    },
  ): Promise<void>;
  resetPassword(userId: string, password: string): Promise<void>;
  setPicture(userId: string, data: string): Promise<void>;
  createTeam(input: { name: string; memberIds: string[] }): Promise<Team>;
  /** Refused if the team changed since `team` was loaded. */
  updateTeam(
    team: Pick<Team, 'id' | 'etag'>,
    change: { name?: string; memberIds?: string[] },
  ): Promise<void>;
  deleteTeam(teamId: string): Promise<void>;
  auditEvents(page: number, filter: AuditFilter, signal?: AbortSignal): Promise<Page<AuditEvent>>;
  integrity(signal?: AbortSignal): Promise<IntegrityReport>;
  backups(signal?: AbortSignal): Promise<Backup[]>;
  readBackup(backupId: string, signal?: AbortSignal): Promise<BackupDetail>;
  createBackup(): Promise<void>;
  deleteBackup(backupId: string): Promise<void>;
  pruneSessions(): Promise<void>;
}
