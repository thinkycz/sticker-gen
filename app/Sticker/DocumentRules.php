<?php

declare(strict_types=1);

namespace App\Sticker;

use Illuminate\Http\Request;
use Thinkycz\LaravelCore\Support\Resolver;
use Thinkycz\LaravelCore\Support\Thrower;
use Thinkycz\LaravelCore\Support\Typer;

final class DocumentRules
{
    /**
     * Reject inconsistent geometry before it can reach either renderer.
     */
    public static function encode(Request $request, string $kind): string
    {
        $size = 'required|integer:strict|min:100|max:2000000';
        $offset = 'required|integer:strict|min:0|max:2000000';
        $rules = [
            'document' => 'required|array:name,sheet,elements,version,favourite,template,start,step',
            'document.name' => 'required|string|max:120',
            'document.version' => 'required|integer:strict|in:1',
            'document.template' => 'required|boolean:strict',
            'document.favourite' => 'required|boolean:strict',
            'document.start' => 'required|integer:strict|between:0,999999999',
            'document.step' => 'required|integer:strict|between:1,999999',
            'document.sheet' => 'required|array:w,h,left,right,top,bottom,gx,gy,cols,rows,sw,sh,unit,shape,mode',
            'document.sheet.unit' => 'required|in:mm,in',
            'document.sheet.shape' => 'required|in:rect,round,circle',
            'document.sheet.mode' => 'required|in:fixed,auto',
            'document.elements' => 'present|array|list|max:' . ($kind === 'presets' ? 0 : 100),
            'document.elements.*' => 'array',
            'document.elements.*.id' => 'required|string|alpha_dash:ascii|max:64|distinct:strict',
        ];
        foreach (['w', 'h', 'sw', 'sh'] as $key) {
            $rules['document.sheet.' . $key] = $size;
        }
        foreach (['left', 'right', 'top', 'bottom', 'gx', 'gy'] as $key) {
            $rules['document.sheet.' . $key] = $offset;
        }
        foreach (['rows', 'cols'] as $key) {
            $rules['document.sheet.' . $key] = 'required|integer:strict|between:1,100';
        }
        $data = Resolver::resolveValidatorFactory()->make($request->all(), $rules)->validate();
        $doc = Typer::assertArray($data['document']);
        self::validateGrid(Typer::assertArray($doc['sheet']));
        $items = Typer::assertArray($request->input('document.elements'));
        $assets = [];
        foreach ($items as $index => $item) {
            $el = Typer::assertArray($item);
            self::validateElement($el, $size, $offset);
            if ($el['type'] === 'image') {
                $assets[Typer::assertInt($el['asset'])] = true;
            }
            if ($el['type'] === 'text' && ($el['value'] ?? null) === null) {
                $el['value'] = '';
            }
            $items[$index] = $el;
        }
        if (
            $assets !== [] &&
            LibraryPolicy::owned('assets')->whereIn('id', \array_keys($assets))->count() !== \count($assets)
        ) {
            Thrower::default()->message('elements', 'Invalid image')->throw();
        }
        $doc['elements'] = $items;

        return \json_encode($doc, \JSON_THROW_ON_ERROR);
    }

    /**
     * @param array<mixed> $s
     */
    private static function validateGrid(array $s): void
    {
        $n = static fn(string $key): int => Typer::assertInt($s[$key]);
        $cw = \intdiv($n('w') - $n('left') - $n('right') - ($n('cols') - 1) * $n('gx'), $n('cols'));
        $ch = \intdiv($n('h') - $n('top') - $n('bottom') - ($n('rows') - 1) * $n('gy'), $n('rows'));
        if (
            $n('cols') * $n('rows') > 500 ||
            $cw < $n('sw') ||
            $ch < $n('sh') ||
            ($s['shape'] === 'circle' && $n('sw') !== $n('sh'))
        ) {
            Thrower::default()->message('sheet', 'Invalid grid')->throw();
        }
    }

    /**
     * @param array<mixed> $el
     */
    private static function validateElement(array $el, string $size, string $offset): void
    {
        $color = ['required', 'regex:/^#[0-9a-f]{6}$/i'];
        $base = [
            'id' => 'required',
            'type' => 'required',
            'x' => $offset,
            'y' => $offset,
            'w' => $size,
            'h' => $size,
            'angle' => 'required|integer:strict|between:-360,360',
            'locked' => 'required|boolean:strict',
            'hidden' => 'required|boolean:strict',
        ];
        $extra = match ($el['type'] ?? null) {
            'text' => [
                'value' => 'nullable|string|max:2000',
                'color' => $color,
                'font' => 'required|in:Inter,Hanken Grotesk,Geist Mono,serif',
                'size' => 'required|numeric:strict|between:1,400',
                'weight' => 'required|integer:strict|in:400,600,700,800',
                'align' => 'required|in:start,middle,end',
                'leading' => 'required|numeric:strict|between:0.5,4',
            ],
            'code' => [
                'value' => 'required|string|max:1000',
                'format' => 'required|in:code128,ean13,ean8,upca,qrcode',
                'caption' => 'required|boolean:strict',
            ],
            'image' => [
                'asset' => 'required|integer:strict|min:1',
                'contain' => 'required|boolean:strict',
                'opacity' => 'required|numeric:strict|between:0,1',
            ],
            'box', 'ellipse', 'line' => [
                'fill' => $color,
                'stroke' => $color,
                'width' => 'required|integer:strict|between:0,50000',
                'outline' => 'required|boolean:strict',
            ],
            default => Thrower::default()->message('elements', 'Invalid type')->throw(),
        };
        Resolver::resolveValidator($el, $base + $extra)->validate();
    }
}
