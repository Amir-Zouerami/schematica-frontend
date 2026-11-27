# UI build plan

Design reference: `design-proposals/final/design.html` (beside this repository). Feature reference: its `FEATURES.md`, taken from the released v2.0.

Each stage ends with typecheck, lint, tests and a browser run against the real API. Old screens stay reachable until the stage that replaces them, so nothing disappears on the way.

## Stages

1. **Document model.** OpenAPI document to requests (parameters, bodies, examples, responses, tags, servers) and the generated cURL, fetch, axios, TypeScript and schema text.
2. **Shell.** Porcelain tokens (light and dark), sign-in, the project circles, dock, account menu.
3. **Reading requests.** Map and List grouped by tag, the request panel with Request and Response tabs.
4. **Writing requests.** Add from cURL or a form, edit, delete, status, conflict handling with `If-Match`. API: `QUERY`, several responses per status code.
5. **Around a request.** Notes, history, edit locks, notifications, changelog.
6. **Around a project.** Schemas, environments, import, export, raw editor, access, project settings. API: related links, deny list, team access.
7. **Administration.** Users, teams, audit trail, profile pictures, GitLab sign-in. API work needed for all but the user list.

## Where the API needs work

| Need                                                                                         | State                                                    |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Whole-request writes with `If-Match`                                                         | Exists (`rawOperation`)                                  |
| `QUERY` method                                                                               | Missing                                                  |
| Several responses for one status code                                                        | Stored in the document as named variants (frontend only) |
| Request status (draft, in review, published)                                                 | Stored as an extension on the operation (frontend only)  |
| First request in an empty project                                                            | Check; may need an endpoint that creates the document    |
| Note editing and mentions                                                                    | Missing                                                  |
| Related links, deny list, teams, profile pictures, admin-created users, global audit, GitLab | Missing                                                  |
