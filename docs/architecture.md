# Architecture

The baseline is [Thinkycz Laravel Inertia Stack at a9ac805](https://github.com/thinkycz/laravel-inertia-stack/tree/a9ac805c62d35b34131bc03be202b28cc8d4fee2). The Stockflow shell, theme and shared controls were adapted from the sibling checkout at 6eb64c9.

## Request boundaries

Web pages use Inertia. The starter API supports registration, login, logout, CSRF, account management and authenticated password changes. Email addresses are unverified login identifiers. There are no mail-based recovery endpoints.

Sessions and cache locks use database tables. Jobs run synchronously and the mail transport captures messages only in memory. The app needs no worker or scheduled command.

The editor uses same-origin JSON mutations on the web middleware group so that autosaving does not interrupt pointer operations or send spreadsheet contents. Cookie-authenticated writes require CSRF validation.

| Route                            | Responsibility                                            |
| -------------------------------- | --------------------------------------------------------- |
| GET /studio                      | Open a local draft, sample or new layout                  |
| GET /studio/{id}                 | Open an owned design                                      |
| GET, POST /library/{kind}        | List or create designs and presets                        |
| PUT, DELETE /library/{kind}/{id} | Replace a document at its known revision or delete it     |
| GET /versions/{id}               | Return the latest 20 previous design revisions            |
| POST /assets, GET /assets/{id}   | Upload and stream owner-only raster images                |
| DELETE /settings                 | Verify the password, revoke access and delete the account |

The library policy scopes every table operation by authenticated user before lookup. Built-ins live in TypeScript and have no writable IDs. The server validates each element variant and owner reference. A row lock protects the revision check and snapshot insertion. Conflict returns HTTP 409. Account deletion cascades through designs, revisions, presets and assets. Because copies and history may reference the same image, uploaded images remain private until account deletion.

## Document format

Version 1 contains a name, template and favourite flags, numbering start and step, a sheet and ordered elements. A sheet uses integer micrometres for paper and label dimensions, margins and gaps. One inch is 25,400 micrometres. Text size is in points. The unit preference only changes presentation. Elements have stable IDs, bounds, angle, visibility and lock flags, plus type-specific properties for text, codes, raster images and geometric shapes.

The renderer uses a physical SVG viewBox. A single slot function computes absolute page coordinates from pitch and margins. Print CSS removes application chrome, paper shadows and display zoom. The preview waits for fonts and image decoding before calling the native print dialog.

## Persistence boundaries

One guest draft including image data is stored in IndexedDB. Claiming it uploads the images and persists a document with private asset IDs. The local draft is cleared after a successful claim. CSV parsing, row mapping, expansion, preview and printing are client-side only. Spreadsheet records are separate from the design, undo history, Inertia props and IndexedDB. Never persist rendered batch previews.

Each design supports 100 elements and each sheet supports 500 positions. A print job supports up to 5,000 labels and 250 pages. Raster uploads are limited to PNG, JPEG or WebP, 2 MiB and 4,096 pixels on either side.

## Library reads and recovery

The dashboard requests `GET /library/{kind}?page=1` with optional `search`, `starred` and `templates` filters. Page numbers start at 1. The response contains up to 24 `items` in descending modification and ID order and a `more` flag. Filters apply before pagination. A request without `page` retains the original array response. The optional `id` filter loads a specific preset. Every query is owner-scoped.

Save attempts are serialized. A stale revision pauses autosave and offers **Save a copy**. HTTP 401 and 419 pause autosave so the user can reauthenticate in a separate tab and retry. A successful account conversion clears only the local draft that was claimed, using an atomic IndexedDB comparison. Uploaded image references are reused when the same local image appears several times in one conversion.

Print preview owns a bounded cache of up to 128 barcode sources. It is discarded when the preview unmounts. Image preflight decodes at most eight unique sources at a time. Spreadsheet-derived content stays in memory. Document and database formats remain unchanged.
