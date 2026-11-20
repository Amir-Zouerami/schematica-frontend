# Frontend Foundation

This scaffold starts the v3 rewrite from a clean repository while preserving the approved architectural direction.

## Approved direction

- React 19, Vite, TypeScript, Tailwind CSS, ShadCN/Radix primitives.
- Dark-first identity with light theme available from day one.
- Luma-influenced design tokens: soft gradients, layered panels, calm borders, subtle shadowing, and strong hierarchy.
- Feature-Sliced organization with clean architecture boundaries.
- No TypeScript `any`.
- JSDoc is used only where there is nuance or business logic.
- No package additions without approval unless they are ShadCN component dependencies.

## Route split

- `/` project dashboard.
- `/projects/:projectId/docs` documentation viewer.
- `/projects/:projectId/editor` editing workspace.
- `/projects/:projectId/imports` import workflows.
- `/projects/:projectId/exports` export workflows.
- `/projects/:projectId/settings` project configuration.
- `/admin` admin tools.

## API rules

- Bootstrap from `/api/v3/system/info`.
- Preserve `x-request-id` and contract/version headers in errors and diagnostics.
- Store ETags from relevant reads.
- Require `If-Match` through shared mutation helpers.
- Treat WebSocket collaboration as optional, never required for editing.
