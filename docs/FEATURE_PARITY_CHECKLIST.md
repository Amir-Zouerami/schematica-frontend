# Feature Parity Checklist

The released v2.0 is the reference for what people can do. Everything it offered is available:

- Sign in with a password or GitLab, sign out, change password, profile picture.
- Confirm an email address by a mailed link, or have an administrator confirm it.
- Notifications across projects: unread count, mark read, load more, open the request, sound.
- Projects: list, create, edit, delete; several API servers with an active one; related links.
- Access: members and teams with a role, a deny list, invitations, administrator override.
- Requests: map and list, add from cURL or a form, edit, delete, status, tags, parameters, request
  and response bodies with examples, shapes and component references, share link, copy cURL, who
  created and last edited.
- Working together: unsaved-changes warning, conflict comparison, edit locks, notes with mentions,
  history with restore, changelog.
- Component schemas, environments and secrets with `.env` import, raw OpenAPI editor.
- Export, including collections with environment variables.
- Administration: users (including creating accounts), teams (edits checked with `If-Match`), who may sign up, audit trail.

Added since v2.0: import with preview and diff, revision history, validation reports, database
integrity checks and backups.

## In the API without a screen

v2.0 had none of these:

- Active sessions and personal API tokens.
- Restoring and compacting from a backup.
- Mock server.
- Editing webhooks, security schemes and tags separately (the raw editor covers them).
