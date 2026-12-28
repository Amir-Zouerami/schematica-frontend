<p align="center">
	<img src="public/logo.svg" width="96" height="96" alt="Schematica logo">
</p>

# Schematica Frontend

The web app for Schematica: React 19, Vite, TypeScript, Tailwind CSS 4 and a few Radix primitives.

Projects are filed in namespaces: the projects page groups them under their namespace, administrators
manage namespaces under Admin, and a project can be moved to another one from its menu. The access
page shows what a project inherits from its namespace. Collections from Postman, Insomnia and TAPA
(`.tapa` archives, environments included) can be imported into a project.

<p align="center">
	<a href="docs/screenshots/request.png"><img src="docs/screenshots/request.png" width="32%" alt="A request opened beside the map"></a>
	<a href="docs/screenshots/map.png"><img src="docs/screenshots/map.png" width="32%" alt="Every request of an API as a map"></a>
	<a href="docs/screenshots/projects.png"><img src="docs/screenshots/projects.png" width="32%" alt="The projects overview"></a>
</p>
<p align="center">
	<a href="docs/screenshots/persian.png"><img src="docs/screenshots/persian.png" width="32%" alt="A request written in Persian"></a>
	<a href="docs/screenshots/editor.png"><img src="docs/screenshots/editor.png" width="32%" alt="The OpenAPI document editor"></a>
</p>

<p align="center"><sub>Click a picture to see it full size.</sub></p>

> [!WARNING]
> **Upgrading from v2?** Back up your database first. v3 does not migrate v2 data; read
> [Upgrading from v2](https://github.com/Amir-Zouerami/schematica-api#upgrading-from-v2) before you
> deploy.

> [!CAUTION]
> **The first account to register on a new installation becomes the administrator.** Register it
> before anyone else can reach the server.

## Commands

```bash
bun install
bun run dev        # Vite dev server on :8080
bun run typecheck
bun run lint
bun run test
bun run build      # output in dist/
```

The dev server talks to the API at `VITE_API_BASE_URL` (empty means same origin). To run the built
app the way it ships, point the API at the build output:

```bash
PUBLIC_ASSETS_DIR=../schematica-frontend/dist bun run start   # in schematica-api
```

## Layout

```
src/
  app/        composition root, providers, routes, global styles
  pages/      one component per route
  widgets/    pieces that arrange features: chrome, request map and list, request panel
  features/   one folder per thing people do
  entities/   gateway interfaces and their HTTP adapters, the document model, the session
  shared/     HTTP client interface, UI primitives, helpers
```

A layer may import its own and the ones below it. ESLint enforces this, and also that imports and
exports stay sorted.

## Talking to the API

Screens depend on interfaces, never on how requests are made.

- `shared/api/httpClient.ts` declares `HttpClient`; `fetchHttpClient.ts` is the one implementation.
- Each area has a gateway interface in `entities/` (`ProjectGateway`, `DocumentGateway`, …) with an
  HTTP adapter beside it that validates every response with a zod schema.
- `app/createGateways.ts` is the only place that picks implementations. Components get them from
  `useGateways()`, so a test can hand in its own.

ESLint rejects an import of an implementation anywhere outside `app/`.

## Concurrency

Anything two people can edit is written with `If-Match`: the document and everything in it, projects,
access lists and environments. A refused write is shown to the person, with a comparison where there
is something to compare. It is never retried over somebody else's change; the one automatic retry is
when the document moved on but the request being saved did not change.

## The document model

`entities/api-document` reads an OpenAPI document into requests and writes drafts back. Parts the
forms do not cover (security, headers on responses, extensions, other media types, references) are
written back exactly as they were.

## Text direction

User content is rendered with `dir="auto"` or `<bdi>`, so Persian and mixed text read correctly.
