<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Models\User;
use App\Sticker\DocumentRules;
use App\Sticker\LibraryPolicy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as Page;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Thinkycz\LaravelCore\Support\Resolver;
use Thinkycz\LaravelCore\Support\Typer;

final class StudioController
{
    /**
     * Open guest or private editor.
     */
    public function edit(int|null $id = null): Page
    {
        return Inertia::render('Studio', [
            'record' => $id === null
                    ? null
                    : self::record(
                        LibraryPolicy::documents('designs')->where('id', $id)->first() ??
                            throw new NotFoundHttpException(),
                    ),
        ]);
    }

    /**
     * List private resources in descending modification order.
     */
    public function index(Request $request, string $kind): JsonResponse
    {
        $query = LibraryPolicy::documents($kind)->latest('updated_at')->orderByDesc('id');
        if ($request->has('id')) {
            $query->where('id', $request->integer('id'));
        }
        if (!$request->has('page')) {
            return new JsonResponse($query->get()->map(self::record(...)));
        }

        $page = Resolver::resolveValidator($request->query(), [
            'page' => 'required|integer|min:1|max:1000000',
            'starred' => 'sometimes|in:true,false',
            'templates' => 'sometimes|in:true,false',
            'search' => 'nullable|string|max:120',
        ])->validate();
        if ($request->boolean('templates')) {
            $query->where('document->template', true);
        }
        if ($request->boolean('starred')) {
            $query->where('document->favourite', true);
        }
        $search = Typer::assertString($page['search'] ?? '');
        if ($search !== '') {
            $query->whereRaw('instr(lower(document->>\'$.name\'), lower(?)) > 0', [$search]);
        }
        $size = 24;
        $results = $query->offset(($request->integer('page') - 1) * $size)->limit($size + 1)->get();

        return new JsonResponse(['items' => $results->take($size)->map(self::record(...)), 'more' => $size < $results->count()]);
    }

    /**
     * Return recoverable revisions.
     */
    public function versions(int $id): JsonResponse
    {
        LibraryPolicy::documents('designs')->where('id', $id)->first() ?? throw new NotFoundHttpException();

        return new JsonResponse(
            DB::table('design_versions')
                ->where('design_id', $id)
                ->latest('revision')
                ->get()
                ->map(self::record(...)),
        );
    }

    /**
     * Serialize writes against the version the caller edited.
     */
    public function save(Request $request, string $kind, int|null $id = null): JsonResponse
    {
        $query = LibraryPolicy::documents($kind);
        $document = DocumentRules::encode($request, $kind);

        return DB::transaction(static function () use (
            $request,
            $kind,
            $query,
            $id,
            $document,
        ): JsonResponse {
            $now = \now();
            $values = ['document' => $document, 'updated_at' => $now];
            if ($id === null) {
                $key = $query->insertGetId(
                    $values + ['user_id' => User::mustAuth()->getKey(), 'created_at' => $now],
                );

                return new JsonResponse(['id' => $key, 'revision' => 1], 201);
            }
            $row =
                (array) ($query->lockForUpdate()->where('id', $id)->first() ??
                    throw new NotFoundHttpException());
            $revision = Typer::assertInt($row['revision']);
            if ($revision !== $request->input('revision')) {
                throw new ConflictHttpException();
            }
            if ($kind === 'designs') {
                DB::table('design_versions')->insert([
                    'design_id' => $id,
                    'revision' => $revision,
                    'document' => $row['document'],
                    'created_at' => $now,
                ]);
                DB::table('design_versions')
                    ->where('design_id', $id)
                    ->where('revision', '<=', $revision - 20)
                    ->delete();
            }
            $query->where('id', $id)->update($values + ['revision' => $revision + 1]);

            return new JsonResponse(['id' => $id, 'revision' => $revision + 1]);
        });
    }

    /**
     * Delete one owned item.
     */
    public function destroy(string $kind, int $id): JsonResponse
    {
        $query = LibraryPolicy::documents($kind);
        $query->where('id', $id)->first() ?? throw new NotFoundHttpException();
        $query->where('id', $id)->delete();

        return new JsonResponse(null, 204);
    }

    /**
     * Store bounded raster content privately, with cascade deletion.
     */
    public function upload(Request $request): JsonResponse
    {
        $data = Resolver::resolveValidator($request->all(), [
            'image' => 'required|file|mimetypes:image/png,image/jpeg,image/webp|max:2048|dimensions:max_width=4096,max_height=4096',
        ])->validate();
        $file = Typer::assertInstance($data['image'], UploadedFile::class);
        $id = LibraryPolicy::owned('assets')->insertGetId([
            'user_id' => User::mustAuth()->getKey(),
            'mime' => $file->getMimeType(),
            'content' => \base64_encode(Typer::assertString($file->get())),
            'created_at' => \now(),
            'updated_at' => \now(),
        ]);

        return new JsonResponse(['id' => $id], 201);
    }

    /**
     * Serve only to the uploading account.
     */
    public function asset(int $id): Response
    {
        $asset =
            (array) (LibraryPolicy::owned('assets')->where('id', $id)->first() ??
                throw new NotFoundHttpException());

        return new Response(
            Typer::assertString(\base64_decode(Typer::assertString($asset['content']), true)),
            200,
            [
                'Content-Type' => $asset['mime'],
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ],
        );
    }

    /**
     * @return array<string,mixed>
     */
    private static function record(object $row): array
    {
        $data = (array) $row;

        return [
            'id' => $data['id'],
            'revision' => $data['revision'],
            'document' => \json_decode(
                Typer::assertString($data['document']),
                true,
                flags: \JSON_THROW_ON_ERROR,
            ),
            'date' => $data['updated_at'] ?? $data['created_at'],
        ];
    }
}
