<?php

declare(strict_types=1);
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Thinkycz\LaravelCore\Support\Resolver;

return new class extends Migration {
    /**
     * Create private documents and dependent revisions.
     */
    public function up(): void
    {
        $schema = Resolver::resolveSchemaBuilder();
        $schema->table('users', static fn(Blueprint $t) => $t->string('unit', 2)->default('mm'));
        foreach (['designs', 'sheet_presets', 'assets'] as $name) {
            $schema->create($name, static function (Blueprint $t) use ($name): void {
                $t->id();
                $t->foreignId('user_id')->constrained()->cascadeOnDelete();
                $t->timestamps();
                if ($name === 'assets') {
                    $t->string('mime');
                    $t->longText('content');

                    return;
                }
                $t->json('document');
                $t->unsignedInteger('revision')->default(1);
            });
        }
        $schema->create('design_versions', static function (Blueprint $t): void {
            $t->id();
            $t->foreignId('design_id')->constrained()->cascadeOnDelete();
            $t->unsignedInteger('revision');
            $t->json('document');
            $t->timestamp('created_at');
            $t->unique(['design_id', 'revision']);
        });
    }

    /**
     * Drop in dependency order.
     */
    public function down(): void
    {
        $schema = Resolver::resolveSchemaBuilder();
        foreach (['design_versions', 'designs', 'sheet_presets', 'assets'] as $name) {
            $schema->dropIfExists($name);
        }
        $schema->table('users', static fn(Blueprint $t) => $t->dropColumn('unit'));
    }
};
