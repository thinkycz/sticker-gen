<?php

declare(strict_types=1);

use App\Http\Controllers\Web\StudioController;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Thinkycz\LaravelCore\Support\Resolver;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (DB::connection()->getDriverName() !== 'mysql' || DB::connection()->getDatabaseName() !== 'sticker_gen_ci' || !$app->configurationIsCached()) {
    throw new RuntimeException('Run only with the cached disposable MySQL CI configuration.');
}

DB::beginTransaction();
try {
    $id = \bin2hex(\random_bytes(12));
    $session = $app->make('session')->driver();
    $session->start();
    $session->put('probe', $id);
    $session->save();
    $store = $app->make('cache')->store();
    $store->put($id, 'ok', 60);
    if (!DB::table('sessions')->where('id', $session->getId())->exists() || $store->pull($id) !== 'ok') {
        throw new RuntimeException('Database session/cache check failed.');
    }

    $user = User::query()->create(['email' => $id . '@example.test', 'password' => \bin2hex(\random_bytes(24)), 'locale' => 'en']);
    Resolver::resolveDatabaseTokenGuard('users')->setUser($user);
    $design = DB::table('designs')->insertGetId(['user_id' => $user->getKey(), 'document' => \json_encode(['name' => 'Čaj 50%', 'template' => true, 'favourite' => true], \JSON_THROW_ON_ERROR)]);
    $request = Request::create('/library/designs', 'GET', ['page' => '1', 'starred' => 'true', 'templates' => 'true', 'search' => '50%']);
    $result = (new StudioController())->index($request, 'designs')->getData(true);
    if (($result['items'][0]['id'] ?? null) !== $design) { throw new RuntimeException('JSON search failed.'); }
    $user->delete();
    if (DB::table('designs')->where('id', $design)->exists()) { throw new RuntimeException('Account cascade failed.'); }
    echo "MySQL checks passed.\n";
} finally {
    DB::rollBack();
}
