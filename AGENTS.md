# Sticker Gen engineering guide

Read [architecture](docs/architecture.md) and [conventions](docs/guidelines.md) before changing an application boundary.

- Laravel 13, PHP 8.3, Inertia 3, Vue 3 Composition API with TypeScript, Tailwind 4 and Vite 8. Local package in `packages/thinkycz/laravel-core`.
- Use the database-token guard, typed Resolver helpers, owner-scoped queries and transactional revisions. Do not expose private uploads through the public disk.
- Use lowercase frontend directories, `@/` imports and the Stockflow primitives in `resources/js/components/ui`. Use the shared app shell and a full-bleed studio.
- Preserve English, Czech and Vietnamese translation parity. Use locally bundled fonts.
- Physical geometry is in integer micrometres. Keep all canvases, previews and thumbnails on the same SVG renderer. Never apply preview zoom to print.
- Only versioned template data enters persistence. Never include imported records or resolved field values in a request, browser draft, log, URL, history snapshot or thumbnail.
- Preserve legacy databases. Use isolated tests only. Run `make fix`, `make check` and `make e2e` and verify print geometry when changing any rendering path. Keep both lockfiles and PHPStan max.
