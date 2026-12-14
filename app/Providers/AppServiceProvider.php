<?php

declare(strict_types=1);

namespace App\Providers;

use Illuminate\Support\Arr;
use Illuminate\Support\ServiceProvider;
use Thinkycz\LaravelCore\Support\Config;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Laravel merges its built-in drivers into application configuration.
     * Keep only local transports, even when old service credentials are present.
     */
    public function register(): void
    {
        $config = Config::inject();
        $config->assign('auth.passwords', []);
        $config->assign('mail.mailers', Arr::only($config->assertArray('mail.mailers'), ['array']));
        $config->assign('queue.connections', Arr::only($config->assertArray('queue.connections'), ['sync']));
        $config->assign('cache.stores', Arr::only($config->assertArray('cache.stores'), ['database', 'array', 'file']));
    }
}
