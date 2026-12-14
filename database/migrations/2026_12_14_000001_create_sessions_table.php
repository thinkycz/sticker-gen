<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Thinkycz\LaravelCore\Support\Resolver;

return new class extends Migration {
    /**
     * Store session state alongside the application's existing database cache.
     */
    public function up(): void
    {
        Resolver::resolveSchemaBuilder()->create('sessions', static function (Blueprint $table): void {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    /**
     * Remove this application's session storage.
     */
    public function down(): void
    {
        Resolver::resolveSchemaBuilder()->dropIfExists('sessions');
    }
};
