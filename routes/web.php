<?php

declare(strict_types=1);

use App\Http\Controllers\Web\Auth\LoginController;
use App\Http\Controllers\Web\Auth\LogoutController;
use App\Http\Controllers\Web\Auth\RegisterController;
use App\Http\Controllers\Web\DashboardController;
use App\Http\Controllers\Web\Settings\SettingsController;
use App\Http\Controllers\Web\StudioController;
use App\Http\Middleware\EnsureInertiaUserIsAuthenticated;
use App\Models\User;
use Illuminate\Routing\Router;
use Inertia\Inertia;
use Thinkycz\LaravelCore\Support\Resolver;

$routes = Resolver::resolveRouteRegistrar();
$routes->get(
    '/',
    static fn() => User::auth() instanceof User
        ? Resolver::resolveRedirector()->to('/dashboard')
        : Inertia::render('Welcome'),
);
$routes->get('studio', [StudioController::class, 'edit']);
foreach (['templates', 'presets', 'terms-of-service', 'privacy-policy'] as $page) {
    $routes->get($page, static fn() => Inertia::render('Dashboard', ['section' => $page]));
}
Resolver::resolveRouteRegistrar()
    ->middleware('guest:users')
    ->group(static function (Router $router): void {
        $router->get('login', [LoginController::class, 'create']);
        $router->post('login', [LoginController::class, 'store']);
        $router->get('register', [RegisterController::class, 'create']);
        $router->post('register', [RegisterController::class, 'store']);
    });

Resolver::resolveRouteRegistrar()
    ->middleware(EnsureInertiaUserIsAuthenticated::class)
    ->group(static function (Router $router): void {
        $router->post('logout', LogoutController::class);
        $router->get('dashboard', DashboardController::class);
        $router->get('settings', [SettingsController::class, 'edit']);
        $router->post('settings/profile', [SettingsController::class, 'updateProfile']);
        $router->delete('settings', [SettingsController::class, 'destroy'])->middleware('throttle:5,1');
        $router->post('settings/password', [SettingsController::class, 'updatePassword']);

        $router->get('studio/{id}', [StudioController::class, 'edit'])->whereNumber('id');
        $router->get('versions/{id}', [StudioController::class, 'versions'])->whereNumber('id');
        $router->get('library/{kind}', [StudioController::class, 'index']);
        $router->post('library/{kind}', [StudioController::class, 'save']);
        $router->put('library/{kind}/{id}', [StudioController::class, 'save'])->whereNumber('id');
        $router->delete('library/{kind}/{id}', [StudioController::class, 'destroy'])->whereNumber('id');
        $router->post('assets', [StudioController::class, 'upload'])->middleware('throttle:30,1');
        $router->get('assets/{id}', [StudioController::class, 'asset'])->whereNumber('id');
    });
