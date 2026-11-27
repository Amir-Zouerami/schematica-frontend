# Feature Parity Checklist

The old frontend is a reference for user-visible capability, not the contract for implementation.

## Status

Done and covered by a browser run against the real API:

- Sign in, register, sign out, session restore and expiry, change password.
- Project list, create, update, delete.
- Documentation viewer: search, tag navigation, parameters, request bodies, responses, schema fields (following `$ref` on demand) and examples.
- Import: file or paste, preview, findings report, diff summary, apply with the correct revision, history. cURL, Postman and Insomnia are importable as formats.
- Export: all four formats, download, history and re-download.
- Editor: document details, operation summary/description/tags/deprecation, quality report, revision history and restore.
- Project settings: validation policy, members and roles, sending and accepting invitations.
- Admin: users, integrity check, backups, session cleanup.
- Mixed Persian/English text (`dir="auto"` on user content).

Still to build on top of the existing API:

- Creating, moving and deleting operations and paths.
- Editor surfaces for parameters, request bodies, responses and examples, component schemas, webhooks, servers, tags and security.
- Raw OpenAPI document editing (the old app had a code editor).
- Per-operation notes and discussion (comments).
- Environment management screens.
- Activity feed, notifications, presence and edit locks.
- Mock server controls.
- Profile editing, active sessions and personal API tokens.
- Team management, if teams are wanted: the old app had it and the API has no equivalent.
- Admin restore and compaction controls.

## Must preserve or improve

- Local authentication flow.
- Profile and password flows.
- Project dashboard.
- Project metadata and access management.
- Documentation viewer.
- Editor workspace.
- OpenAPI metadata editor.
- Paths and operation editors.
- Request body and response editors.
- Components/schema editor.
- cURL import flow, now backed by v3 backend import APIs.
- Import preview, diff, and apply flow.
- Export jobs and artifacts.
- Environment management.
- Comments, activity, notifications, presence, and locks.
- Admin tools.
- Mixed Persian/English title and content rendering.

## Explicit rewrite changes already approved

- Separate docs viewer and editor routes.
- Dark and light themes from day one.
- Luma-influenced styling layered over the dark-first brand.
