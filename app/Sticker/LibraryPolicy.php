<?php

declare(strict_types=1);

namespace App\Sticker;

use App\Models\User;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;

final class LibraryPolicy
{
    /**
     * Scope every read and mutation before looking up an identifier.
     */
    public static function owned(string $kind): Builder
    {
        $table = match ($kind) {
            'designs' => 'designs',
            'presets' => 'sheet_presets',
            'assets' => 'assets',
            default => throw new NotFoundHttpException(),
        };

        return DB::table($table)->where('user_id', User::mustAuth()->getKey());
    }

    /**
     * Only designs and presets accept document operations.
     */
    public static function documents(string $kind): Builder
    {
        if ($kind === 'assets') {
            throw new NotFoundHttpException();
        }

        return self::owned($kind);
    }
}
