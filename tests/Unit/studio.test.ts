import { describe, test, expect } from 'vitest';
import {
    blank,
    display,
    physical,
    slot,
    valid,
    fit,
    maximum,
    item,
} from '@/sticker/model';
import { parse, substitute, paginate } from '@/sticker/batch';
import { history } from '@/sticker/history';
import { barcode } from '@/sticker/barcode';
describe('studio', () => {
    test('physical measurements survive unit switching and excess space', () => {
        const s = blank('sample').sheet;
        for (const n of [1, 12123, 60000, 25400])
            expect(physical(display(n, 'in'), 'in')).toBe(n);
        expect(slot(s, 23)).toEqual({ x: 140000, y: 255000 });
        s.sw = 20000;
        fit(s);
        expect(s.sw).toBe(20000);
        maximum(s);
        expect(s.cols).toBe(7);
        s.mode = 'auto';
        fit(s);
        expect(valid(s)).toBe(true);
        s.rows = 500;
        expect(valid(s)).toBe(false);
    });
    test('CSV preserves text, rejects bad rows and paginates quantities', () => {
        const d = blank('sample');
        const result = parse('sku;name;qty\n001;"a;b";24\n002;c;2');
        const pages = paginate(d, result.rows, 1, 'qty', new Set([0, 2]));
        expect(pages.map((p) => p.length)).toEqual([22, 4]);
        expect(
            substitute(
                '{sku} {name} {sku} {row} {col} {number}',
                pages[0]![0]!.fields,
            ),
        ).toBe('001 a;b 001 1 2 1');
        expect(() => parse('a,b\n1,2\n3')).toThrow();
        expect(() => paginate(d, [], 5001, '', new Set())).toThrow();
        expect(parse('sku\tname\n01\tTea').rows[0]!.sku).toBe('01');
    });
    test('one history entry restores the whole transform', () => {
        const d = blank('first'),
            stack = history();
        stack.push(d);
        d.name = 'last';
        const restored = stack.move(d);
        expect(restored.name).toBe('first');
        expect(stack.move(restored, true).name).toBe('last');
    });
    test('vector codes fail closed on invalid check digits', () => {
        const e = item('code', blank('x').sheet);
        if (e.type !== 'code') throw Error();
        e.format = 'ean13';
        expect(barcode(e, '123')).toBe('');
        expect(barcode(e, '4006381333931')).toContain('image/svg+xml');
    });
});
