<?php

declare(strict_types=1);

use Illuminate\Support\Str;
use Thinkycz\LaravelCore\Support\Env;

$env = Env::inject();

return [
    /*
    |--------------------------------------------------------------------------
    | Default Cache Store
    |--------------------------------------------------------------------------
    |
    | This option controls the default cache store that will be used by the
    | framework. This connection is utilized if another isn't explicitly
    | specified when running a cache operation inside the application.
    |
    */

    'default' => $env->appEnvIs(['testing']) && $env->parseNullableString('CACHE_DRIVER') === 'array' ? 'array' : 'database',

    /*
    |--------------------------------------------------------------------------
    | Cache Stores
    |--------------------------------------------------------------------------
    |
    | Here you may define all of the cache "stores" for your application as
    | well as their drivers. You may even define multiple stores for the
    | same cache driver to group types of items stored in your caches.
    |
    |
    */

    'stores' => [
        'array' => [
            'driver' => 'array',
            'serialize' => false,
        ],

        'database' => [
            'driver' => 'database',
            'connection' => $env->parseNullableString('DB_CACHE_CONNECTION'),
            'table' => $env->parseNullableString('DB_CACHE_TABLE') ?? 'cache',
            'lock_connection' => $env->parseNullableString('DB_CACHE_LOCK_CONNECTION'),
            'lock_table' => $env->parseNullableString('DB_CACHE_LOCK_TABLE'),
        ],

        'file' => [
            'driver' => 'file',
            'path' => \storage_path('framework/cache/data'),
            'lock_path' => \storage_path('framework/cache/data'),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Cache Key Prefix
    |--------------------------------------------------------------------------
    |
    | Separate keys when multiple applications share a cache table.
    */

    'prefix' => $env->parseNullableString('CACHE_PREFIX') ?? Str::slug($env->parseNullableString('APP_NAME') ?? 'laravel', '_') . '_cache_',

    /*
    |--------------------------------------------------------------------------
    | Serializable Cache Classes
    |--------------------------------------------------------------------------
    |
    | Object unserialization from cache is disabled by default for Laravel 13.
    |
    */

    'serializable_classes' => false,
];
