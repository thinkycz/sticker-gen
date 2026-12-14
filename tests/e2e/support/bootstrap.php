<?php

declare(strict_types=1);

use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Vite;

require \dirname(__DIR__, 3) . '/vendor/autoload.php';

$directory = \getenv('E2E_DIRECTORY');
if (!\is_string($directory) || !\str_starts_with($directory, \sys_get_temp_dir() . '/laravel-inertia-e2e-') || !\is_dir($directory)) {
    throw new RuntimeException('Browser bootstrap requires a test-owned temporary directory.');
}
if (\getenv('APP_ENV') !== 'testing' || \getenv('DB_CONNECTION') !== 'sqlite' || \getenv('DB_DATABASE') !== $directory . '/database.sqlite') {
    throw new RuntimeException('Browser bootstrap refuses a non-isolated database.');
}

/** @var Application $app */
$app = require \dirname(__DIR__, 3) . '/bootstrap/app.php';
$app->useEnvironmentPath($directory);
$app->useStoragePath($directory . '/storage');
$app->booted(static function () use ($directory): void {
    Vite::useHotFile($directory . '/hot');
    Http::preventStrayRequests();
});

return $app;
