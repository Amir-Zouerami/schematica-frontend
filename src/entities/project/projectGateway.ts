export type LintPolicy = 'off' | 'warn' | 'strict';

export interface ProjectLink {
  name: string;
  url: string;
}

export interface Project {
  id: string;
  name: string;
  description: string | null;
  validation: { lintPolicy: LintPolicy };
  links: ProjectLink[];
  /** Sent back when updating, so nobody's change is silently undone. */
  etag: string;
  createdAt: string;
  updatedAt: string;
}

export interface Page<TItem> {
  items: TItem[];
  meta: { page: number; pageSize: number; totalItems: number; totalPages: number };
}

export interface ProjectInput {
  name: string;
  description: string;
  validation: { lintPolicy: LintPolicy };
  links: ProjectLink[];
}

export type ProjectScope = 'mine' | 'all';

export interface ProjectGateway {
  list(page: number, scope: ProjectScope, signal?: AbortSignal): Promise<Page<Project>>;
  get(projectId: string, signal?: AbortSignal): Promise<Project>;
  create(input: ProjectInput): Promise<Project>;
  update(projectId: string, etag: string, input: ProjectInput): Promise<Project>;
  /** Refused if the project changed since this version of it was loaded. */
  remove(project: Pick<Project, 'id' | 'etag'>): Promise<void>;
}
