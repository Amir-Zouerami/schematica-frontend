import type { ProjectRole } from '@/entities/access/accessGateway';

export interface Namespace {
  id: string;
  name: string;
  description: string | null;
  /** Whether every member of the instance may create projects here. */
  openCreation: boolean;
  /** The one that always exists and cannot be deleted. */
  isDefault: boolean;
  /** Whether the signed-in person may create projects here. */
  canCreateProjects: boolean;
  /** Sent back when changing the namespace. */
  etag: string;
}

/** A namespace together with who holds which role in it, as administrators see it. */
export interface NamespaceAccess extends Namespace {
  members: { userId: string; role: ProjectRole }[];
  teams: { teamId: string; role: ProjectRole }[];
}

export interface NamespaceInput {
  name: string;
  description: string;
  openCreation: boolean;
  members: { userId: string; role: ProjectRole }[];
  teams: { teamId: string; role: ProjectRole }[];
}

export interface NamespaceGateway {
  list(signal?: AbortSignal): Promise<Namespace[]>;
  /** Administrators only. */
  listWithAccess(signal?: AbortSignal): Promise<NamespaceAccess[]>;
  create(input: NamespaceInput): Promise<NamespaceAccess>;
  /** Refused if the namespace changed since `namespace` was loaded. */
  update(namespace: Pick<Namespace, 'id' | 'etag'>, input: NamespaceInput): Promise<void>;
  /** Refused while the namespace still holds projects. */
  remove(namespaceId: string): Promise<void>;
}
