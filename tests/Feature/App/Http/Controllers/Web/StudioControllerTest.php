<?php

declare(strict_types=1);
use Database\Factories\UserFactory;
use Illuminate\Http\UploadedFile;

function studioPayload(): array
{
    return [
        'document' => [
            'version' => 1,
            'name' => 'Sample',
            'template' => false,
            'favourite' => true,
            'start' => 1,
            'step' => 1,
            'elements' => [],
            'sheet' => [
                'w' => 210000,
                'h' => 297000,
                'sw' => 60000,
                'sh' => 30000,
                'left' => 10000,
                'top' => 10000,
                'right' => 10000,
                'bottom' => 10000,
                'gx' => 5000,
                'gy' => 5000,
                'cols' => 3,
                'rows' => 8,
                'unit' => 'mm',
                'shape' => 'rect',
                'mode' => 'fixed',
            ],
        ],
    ];
}
\test('guests can design but cannot access private documents', function (): void {
    $this->get('/studio', $this->inertiaHeaders())->assertOk()->assertJsonPath('component', 'Studio');
    $this->getJson('/library/designs')->assertUnauthorized();
});
\test('only the owner can read, change or remove a document', function (string $kind): void {
    $owner = UserFactory::new()->createOne();
    $url = '/library/' . $kind;
    $data = \studioPayload();
    $id = $this->be($owner, 'users')->postJson($url, $data)->assertCreated()->json('id');
    $this->getJson($url)->assertJsonCount(1)->assertJsonPath('0.document.name', 'Sample');
    $this->putJson("{$url}/{$id}", $data + ['revision' => 1])
        ->assertOk()
        ->assertJsonPath('revision', 2);
    $this->putJson("{$url}/{$id}", $data + ['revision' => 1])->assertConflict();
    if ($kind === 'designs') {
        $this->getJson("/versions/{$id}")->assertJsonPath('0.revision', 1);
    }
    $this->be(UserFactory::new()->createOne(), 'users')
        ->getJson($url)
        ->assertJsonCount(0);
    $this->putJson("{$url}/{$id}", $data + ['revision' => 2])->assertNotFound();
    $this->deleteJson("{$url}/{$id}")->assertNotFound();
    $this->be($owner, 'users')
        ->deleteJson("{$url}/{$id}")
        ->assertNoContent();
    $this->assertDatabaseCount('design_versions', 0);
})->with(['designs', 'presets']);
\test('rejects invalid layouts and untyped elements', function (): void {
    $this->be(UserFactory::new()->createOne(), 'users');
    $data = \studioPayload();
    $data['document']['sheet']['rows'] = 10;
    $this->postJson('/library/presets', $data)->assertUnprocessable();
    $data = \studioPayload();
    $data['document']['elements'][] = ['id' => 'test', 'type' => 'unknown'];
    $this->postJson('/library/designs', $data)->assertUnprocessable();
});
\test('assets are private and removed with their account', function (): void {
    $owner = UserFactory::new()->createOne();
    $file = UploadedFile::fake()->createWithContent(
        'pixel.png',
        \base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            true,
        ),
    );
    $id = $this->be($owner, 'users')
        ->postJson('/assets', ['image' => $file])
        ->assertCreated()
        ->json('id');
    $this->get("/assets/{$id}")
        ->assertOk()
        ->assertHeader('Content-Type', 'image/png');
    $this->postJson('/library/designs', \studioPayload())->assertCreated();
    $this->be(UserFactory::new()->createOne(), 'users')
        ->getJson("/assets/{$id}")
        ->assertNotFound();
    $owner->delete();
    $this->assertDatabaseCount('assets', 0);
    $this->assertDatabaseCount('designs', 0);
});

\test('paged library filters before limiting and isolates literal searches', function (): void {
    $owner = UserFactory::new()->createOne();
    $this->be($owner, 'users');
    $data = \studioPayload();
    for ($i = 0; $i < 25; ++$i){
        $data['document']['name'] = $i === 0 ? '100% tea' : '1000 tea';
        $data['document']['template'] = $i === 0;
        $this->postJson('/library/designs', $data)->assertCreated();
    }
    $this->getJson('/library/designs?page=1')->assertJsonCount(24, 'items')->assertJsonPath('more', true);
    $this->getJson('/library/designs?page=2')->assertJsonCount(1, 'items')->assertJsonPath('more', false);
    $this->getJson('/library/designs?page=1&search=100%25')->assertJsonCount(1, 'items');
    $this->getJson('/library/designs?page=1&starred=true&templates=true')->assertJsonPath('items.0.document.name', '100% tea');
    $this->getJson('/library/designs?page=0')->assertUnprocessable();
    $this->be(UserFactory::new()->createOne(), 'users')->getJson('/library/designs?page=1')->assertJsonCount(0, 'items');
});

\test('version history retains exactly the last twenty snapshots and enforces ownership', function (): void {
    $this->be(UserFactory::new()->createOne(), 'users');
    $data = \studioPayload();
    $id = $this->postJson('/library/designs', $data)->assertCreated()->json('id');
    for ($i = 1; $i <= 23; ++$i) {
        $data['document']['name'] = "Revision {$i}";
        $this->putJson("/library/designs/{$id}", $data + ['revision' => $i])->assertOk();
    }
    $this->getJson("/versions/{$id}")->assertOk()->assertJsonCount(20)
        ->assertJsonPath('0.revision', 23)->assertJsonPath('19.revision', 4);
    $this->be(UserFactory::new()->createOne(), 'users')->getJson("/versions/{$id}")->assertNotFound();
});

\test('malformed uploads cannot be served as private images', function (): void {
    $this->be(UserFactory::new()->createOne(), 'users');
    $this->postJson('/assets', ['image' => UploadedFile::fake()->createWithContent('logo.png', 'invalid')])->assertUnprocessable();
    $this->postJson('/assets', ['image' => UploadedFile::fake()->createWithContent('logo.svg', '<svg/>')])->assertUnprocessable();
    $this->assertDatabaseCount('assets', 0);
});
