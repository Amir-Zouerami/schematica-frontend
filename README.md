# Schematica Frontend

The web app for Schematica: React 19, Vite, TypeScript, Tailwind CSS 4, and shadcn/Radix primitives, organized by feature.

## Commands

```bash
bun install
bun run dev        # Vite dev server on :8080
bun run typecheck
bun run lint
bun run test
bun run build      # output in dist/
```

The dev server talks to the API at `VITE_API_BASE_URL` (empty means same origin). To run the built app the way it ships, point the API at the build output:

```bash
PUBLIC_ASSETS_DIR=../schematica-frontend/dist bun run start   # in schematica-api
```

## Layout

```
src/
  app/        providers, router, route guards, startup wiring
  pages/      one thin component per route
  widgets/    app shell and project layout
  features/   auth, projects, docs, imports, exports, editor, members, admin
              each with api/ (requests + response schemas), model/ (pure logic), ui/
  entities/   the signed-in session
  shared/     API client, UI primitives, helpers
```

## Talking to the API

- Every response is validated with a zod schema in `requestValidated`, so a server change surfaces as one clear contract error instead of a crash somewhere in a screen.
- Writes to the active document go through `mutateWithEtag`, which sends the `If-Match` revision. A stale write is explained to the user, not swallowed.
- The bearer token and the sign-out-on-401 behaviour are injected once at startup (`app/bootstrapApi.ts`), so `shared/` never imports app state.
- Failures become readable text through `describeError`, including every problem the server lists for a validation error.

## Import findings

The import and quality screens group findings by what they mean, matching the backend's categories: problems that stop an import, differences from the OpenAPI specification, and suggestions that never block anything. See `features/imports/model/groupFindings.ts`.
