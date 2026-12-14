<?php

declare(strict_types=1);

/**
 * I18n key-parity test.
 *
 * Frontend i18n: `resources/js/i18n/{en,cs,vi}.json`
 * Backend i18n: `lang/{en,cs,vi}.json`
 *
 * All three locales within each set must share an identical key
 * tree. Without this test, adding a key to `en.json` without
 * mirroring it to `cs.json`/`vi.json` (or vice versa) would not be
 * caught at the CI layer.
 */
\test('frontend i18n keys are identical across en, cs, and vi', function (): void {
    $base = \base_path('resources/js/i18n');
    $en = \json_decode((string) \file_get_contents($base . '/en.json'), true, flags: \JSON_THROW_ON_ERROR);
    $cs = \json_decode((string) \file_get_contents($base . '/cs.json'), true, flags: \JSON_THROW_ON_ERROR);
    $vi = \json_decode((string) \file_get_contents($base . '/vi.json'), true, flags: \JSON_THROW_ON_ERROR);

    $enKeys = \flatten_keys($en);
    $csKeys = \flatten_keys($cs);
    $viKeys = \flatten_keys($vi);

    \expect($csKeys)->toEqual($enKeys, 'cs.json is missing keys present in en.json or has extras.');
    \expect($viKeys)->toEqual($enKeys, 'vi.json is missing keys present in en.json or has extras.');
});

\test('backend i18n keys are identical across en, cs, and vi', function (): void {
    $base = \base_path('lang');
    $en = \json_decode((string) \file_get_contents($base . '/en.json'), true, flags: \JSON_THROW_ON_ERROR);
    $cs = \json_decode((string) \file_get_contents($base . '/cs.json'), true, flags: \JSON_THROW_ON_ERROR);
    $vi = \json_decode((string) \file_get_contents($base . '/vi.json'), true, flags: \JSON_THROW_ON_ERROR);

    $enKeys = \flatten_keys($en);
    $csKeys = \flatten_keys($cs);
    $viKeys = \flatten_keys($vi);

    \expect($csKeys)->toEqual($enKeys, 'lang/cs.json is missing keys present in lang/en.json or has extras.');
    \expect($viKeys)->toEqual($enKeys, 'lang/vi.json is missing keys present in lang/en.json or has extras.');
});

/**
 * Flatten a nested array into a sorted list of dot-paths so equality
 * checks ignore the order in which keys appear.
 *
 * @param array<mixed> $data
 *
 * @return array<int, string>
 */
function flatten_keys(array $data, string $prefix = ''): array
{
    $keys = [];

    foreach ($data as $key => $value) {
        $path = $prefix === '' ? (string) $key : $prefix . '.' . $key;

        if (\is_array($value)) {
            $keys = \array_merge($keys, \flatten_keys($value, $path));
        } else {
            $keys[] = $path;
        }
    }

    \sort($keys);

    return $keys;
}
