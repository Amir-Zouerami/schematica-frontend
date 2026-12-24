/**
 * Every cache key the app uses. A key is a prefix of the keys below it, so invalidating
 * `projects.all` also refreshes each list and each project.
 */
export const queryKeys = {
  me: () => ['auth', 'me'] as const,
  externalSignIn: (token: string | undefined) => ['auth', 'external', token] as const,
  systemInfo: () => ['system-info'] as const,
  signUpOptions: () => ['sign-up-options'] as const,
  emailConfirmation: (token: string) => ['email-confirmation', token] as const,

  people: () => ['people'] as const,
  teams: () => ['teams'] as const,
  picture: (userId: string | undefined) => ['picture', userId] as const,

  /** Under one key, so a change to a namespace refreshes both of its lists. */
  namespaces: {
    all: () => ['namespaces'] as const,
    list: () => ['namespaces', 'list'] as const,
    withAccess: () => ['namespaces', 'access'] as const,
  },
  projects: {
    all: () => ['projects'] as const,
    list: (scope: string, page: number) => ['projects', 'list', scope, page] as const,
    detail: (projectId: string) => ['projects', 'detail', projectId] as const,
  },
  access: {
    /** Every project's, for changes that reach many projects at once. */
    every: () => ['access'] as const,
    all: (projectId: string) => ['access', projectId] as const,
    mine: (projectId: string) => ['access', projectId, 'mine'] as const,
    list: (projectId: string) => ['access', projectId, 'list'] as const,
  },
  invitations: (projectId: string) => ['invitations', projectId] as const,
  myInvitations: () => ['my-invitations'] as const,

  document: (projectId: string) => ['api-document', projectId] as const,
  revisions: (projectId: string) => ['revisions', projectId] as const,
  validation: (projectId: string, revision: number) => ['validation', projectId, revision] as const,
  environments: (projectId: string) => ['environments', projectId] as const,
  imports: (projectId: string) => ['imports', projectId] as const,
  exports: (projectId: string) => ['exports', projectId] as const,

  activity: (projectId: string) => ['activity', projectId] as const,
  /** Under the activity key, so saving a request refreshes it along with the history. */
  authorship: (projectId: string, method: string, path: string) =>
    ['activity', projectId, 'authorship', method, path] as const,
  notes: (projectId: string, method: string, path: string) =>
    ['notes', projectId, method, path] as const,
  locks: (projectId: string) => ['locks', projectId] as const,
  notifications: () => ['notifications'] as const,

  admin: {
    users: () => ['admin', 'users'] as const,
    signUpSettings: () => ['admin', 'sign-up-settings'] as const,
    audit: (page: number, filter: object) => ['admin', 'audit', page, filter] as const,
    integrity: () => ['admin', 'integrity'] as const,
    backups: () => ['admin', 'backups'] as const,
  },

  highlight: (language: string, code: string) => ['highlight', language, code] as const,
};
