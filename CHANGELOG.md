# Changelog

All notable changes to the Schematica web app are kept here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [3.4.1] - 2026-12-30

### Fixed

- When **All namespaces** is selected on the projects page and only one namespace group is on the current page, the canvas heading now displays **All namespaces** instead of that namespace's name and description.

## [3.4.0] - 2026-12-30

### Added

- Bulk project transfer in the **Namespaces** admin panel: open **Transfer projects** (or **Transfer** on any namespace card) to search across all projects, select any set of them, and move them to another namespace in one batch with live progress and per-project error reporting.

## [3.3.0] - 2026-12-30

### Changed

- The projects page now defaults to the first namespace with projects (or the first namespace) instead of **All namespaces**. **All namespaces** stays pinned at the top of the rail and is only highlighted when explicitly selected (`?namespace=all`).
- Administrators can delete the default namespace from the **Namespaces** admin panel once it has no projects and at least one other namespace remains.

## [3.2.0] - 2026-12-30

### Added

- Full-page admin console at `/admin` replacing the admin modal, with Porcelain styling, light and dark theme support, a sticky sidebar with live section counts and database health status, URL-synced tabs (`?tab=`), and an Overview dashboard showing account, project, team, and record counts plus recent audit activity.
- Left floating namespace filter rail on the projects page with a fixed scrollable height, pinned **All namespaces** entry, search input when there are more than six namespaces, stable dot colors, filtered count, `?namespace=` URL sync, and a collapsible toggle pill on mobile screens.
- Backup download and delete actions in Maintenance wired to the server's backup read and delete endpoints.

### Changed

- Admin tables, forms, drawers, and toolbars adapt to narrow mobile screens without horizontal overflow.
- Maintenance keeps backup and prune actions available even while the integrity check is loading or fails.
- Audit log filter inputs are controlled and user/backup action states are scoped to the specific row being updated.

## [3.1.0] - 2026-12-29

### Added

- Namespaces. The projects page shows each namespace's projects under its own heading, and the new-project and edit dialogs choose a namespace.
- Administrators manage namespaces, and the roles they give people and teams, in the admin panel under Namespaces.
- A project's access screen explains how a namespace and a project share the say over who can do what, and lists the roles the namespace gives. Access given on the project replaces the namespace role, and a denial beats everything.
- Move a project to another namespace: from a project's menu on the projects page (**Move to another namespace**) or from its edit dialog. The dialog says how the move changes who can see the project, only offers namespaces you may create projects in, and an owner is the only one who can use it.
- Import a TAPA archive (`.tapa`) from the import drawer. The preview lists the environments it carries, and applying says which were created and which were left out and why.

### Changed

- Errors read better. A server that cannot be reached says so, instead of "Failed to fetch". An answer the app cannot read says the app and server may be different versions. Server faults show their request id, and several problems in a request are separated by semicolons.

## [3.0.1] - 2026-11-30

### Changed

- The projects page is a canvas, like the request map: drag it to move, use the wheel to pan, and Ctrl+wheel or two fingers to zoom. It no longer scrolls.
- The app starts in the light theme. The moon button switches to dark, and the choice is remembered.

## [3.0.0] - 2026-11-30

The web app was rebuilt from the ground up on React 19, with layouts for phones and tablets.

[3.4.1]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.4.0...v3.4.1
[3.4.0]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.3.0...v3.4.0
[3.3.0]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.0.1...v3.1.0
[3.0.1]: https://github.com/Amir-Zouerami/schematica-frontend/compare/v3.0.0...v3.0.1
[3.0.0]: https://github.com/Amir-Zouerami/schematica-frontend/releases/tag/v3.0.0
