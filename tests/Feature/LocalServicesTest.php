<?php

declare(strict_types=1);

use Thinkycz\LaravelCore\Support\Config;

\test('the application has no external delivery or Redis connections', function (): void {
    $config = Config::inject();
    \expect($config->assertString('mail.default'))->toBe('array');
    \expect($config->assertString('mail.mailers.array.transport'))->toBe('array');
    \expect(\array_keys($config->assertArray('mail.mailers')))->toBe(['array']);
    \expect($config->assertArray('auth.passwords'))->toBeEmpty();
    \expect($config->assertString('queue.default'))->toBe('sync');
    \expect(\array_keys($config->assertArray('queue.connections')))->toBe(['sync']);
    \expect($config->assertArray('cache.stores'))->not->toHaveKey('redis');
    \expect($config->assertArray('database.redis'))->toBeEmpty();
});
