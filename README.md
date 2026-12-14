# Sticker Gen

Create labels from text, shapes, images and barcodes, then print onto measured sheets. Guests work in one browser draft. Registered users get a private library, reusable layouts and version recovery.

[Using the designer](docs/application_documentation.md) · [Architecture](docs/architecture.md) · [Engineering conventions](docs/guidelines.md)

## Local development

Use PHP 8.3 with PDO MySQL and SQLite, Composer 2, Node 24, npm and MySQL 8. Start with an empty database named `sticker_gen`. Do not point the rebuilt application at the legacy SQLite file.

Supply these variables in the process environment or a local, ignored `.env` **before** installing dependencies. The checked-in Laravel example predates this stack. Set the database variables explicitly.

| Variable                   | Local value                                                                                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------- |
| APP_ENV, APP_NAME, APP_URL | `local`, `Sticker Gen`, `http://127.0.0.1:8000`                                                          |
| APP_KEY                    | A unique Laravel key. Generate with `php -r "echo 'base64:', base64_encode(random_bytes(32)), PHP_EOL;"` |
| DB_CONNECTION, DB_DATABASE | `mysql`, `sticker_gen`                                                                                   |
| DB_HOST, DB_PORT           | `127.0.0.1`, `3306` or configure DB_SOCKET                                                               |
| DB_USERNAME, DB_PASSWORD   | Credentials for this new database only                                                                   |

Sessions and cache entries use the application database. Jobs run synchronously. No Redis server, mail service, scheduler or worker is required.

Email addresses identify accounts. Registration signs the user in immediately. Users can change their password in Settings with their current password. There is no email verification or forgotten-password recovery.

```sh
composer install
npm ci
php artisan migrate
composer run dev
```

Open [the app](http://127.0.0.1:8000). Use `npm run build` for precompiled assets.

## Verification

```sh
npx playwright install chromium firefox webkit
make fix
make check
make e2e
```

`make check` runs PHPStan at maximum strictness, formatting checks, dependency audits, TypeScript, Vite, Vitest and Pest. Browser tests start their own server on port 18767. Pest uses in-memory SQLite. Playwright uses a temporary SQLite database for application data, sessions and cache, plus isolated file storage. Neither suite needs a database reset.

On Linux use `npx playwright install --with-deps chromium firefox webkit`. Chromium generates PDFs for digital measurement and barcode decoding. Firefox and WebKit exercise editing and preview, with separate touch projects for Chromium and WebKit. Browser engines follow the Playwright version in the lockfile.

GitHub Actions runs the checks on pull requests and pushes to main. It also checks a production dependency install, migrations and configuration caching with a disposable MySQL 8.4 service. The standalone `php tests/mysql.php` check requires cached configuration pointing at the isolated `sticker_gen_ci` database. It rolls back its fixture writes.

See the [release checklist](docs/release.md) for staging, calibration and rollback. See the [audit report](docs/audit.md) for findings and coverage.

## Production

Provision a separate empty MySQL 8 database for first deployment. Configure HTTPS, production app credentials and trusted proxies. Configure PHP and the reverse proxy for uploads up to 2 MiB plus multipart overhead. Set APP_ENV to production. Keep debugging and test throttle overrides disabled.

Use `make production` from a prepared release directory with a production environment file. This applies migrations, builds the frontend, verifies its manifest, prunes development dependencies and optimizes Laravel. Point the web root at `public/`. Monitor `/up`, application logs and storage growth.

When upgrading an existing deployment of the rebuild, clear cached configuration with `php artisan config:clear` and run `php artisan migrate --force` before serving traffic. This adds the sessions table. Retire the previous worker and scheduler entries for Sticker Gen. Users may need to sign in again.

Retain the old release and its database independently. Roll back by switching the application and database configuration together. No automatic import of previous accounts or designs is provided.
