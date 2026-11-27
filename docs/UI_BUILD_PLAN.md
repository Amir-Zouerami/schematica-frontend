# UI build plan

Design reference: `design-proposals/final/design.html` (beside this repository). Feature reference: its `FEATURES.md`, taken from the released v2.0.

Each stage ends with typecheck, lint, tests and a browser run against the real API. Old screens stay reachable until the stage that replaces them, so nothing disappears on the way.

## Stages

| Stage               | Contents                                                                           | State       |
| ------------------- | ---------------------------------------------------------------------------------- | ----------- |
| 1. Document model   | Document to requests; cURL, fetch, axios, TypeScript, schema                       | Done        |
| 2. Shell            | Porcelain tokens, light and dark, project circles, dock, account menu              | Done        |
| 3. Reading requests | Map and List by tag, Request and Response tabs                                     | Done        |
| 4. Writing requests | cURL or form, edit, delete, status, conflicts, `QUERY`, several responses per code | Done        |
| 5. Around a request | Notes, history and restore, edit locks, notifications, changelog                   | Done        |
| 6. Around a project | Schemas, environments, import, export, raw editor, access, project settings        | Not started |
| 7. Administration   | Users, teams, audit trail, profile pictures, GitLab sign-in                        | Not started |

Until stage 6, the dock still opens the earlier Docs, Editor, Import, Export and Settings screens.
The earlier Admin screen covers the user list.

## Not yet matching the design

- Sign-in screen and the earlier screens use the new colours but not the new layouts.
- Notifications are per project (the bell is inside a project) and make no sound.
- Inserting a component reference with `#` waits for the schemas screen.

## API work still needed

- Related project links, a deny list and team access.
- Teams, profile pictures, accounts created by an administrator, a global audit trail, GitLab sign-in.
