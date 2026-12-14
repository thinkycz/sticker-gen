import { test, expect, type Page } from './fixtures';
import { createCanvas } from '@napi-rs/canvas';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { blank, item } from '../../resources/js/sticker/model';
import type { Design } from '../../resources/js/sticker/model';

const local = createRequire(import.meta.url);
prepareZXingModule({
    overrides: {
        wasmBinary: Uint8Array.from(
            readFileSync(local.resolve('zxing-wasm/reader/zxing_reader.wasm')),
        ).buffer,
    },
});
const pixels = 10;
async function render(page: Page, design: Design) {
    // Populate the same local draft store used by returning guests.
    await page.goto('/login');
    await page.evaluate(async (doc) => {
        await new Promise<void>((resolve, reject) => {
            const open = indexedDB.open('keyval-store');
            open.onupgradeneeded = () =>
                open.result.createObjectStore('keyval');
            open.onsuccess = () => {
                const tx = open.result.transaction('keyval', 'readwrite');
                tx.objectStore('keyval').put(doc, 'draft');
                tx.oncomplete = () => {
                    open.result.close();
                    resolve();
                };
                tx.onerror = () => reject(tx.error);
            };
            open.onerror = () => reject(open.error);
        });
    }, design);
    await page.goto('/studio?print=1');
    await expect(page.locator('[data-slot]').first()).toBeVisible();
    await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
            [...document.querySelectorAll('image')].map((n) => {
                const img = new Image();
                img.src = n.getAttribute('href')!;
                return img.decode();
            }),
        );
    });
    const data = await page.pdf({
        preferCSSPageSize: true,
        printBackground: true,
    });
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const task = getDocument({
        data: new Uint8Array(data),
        useSystemFonts: true,
    });
    const pdf = await task.promise;
    expect(pdf.numPages).toBe(1);
    const sheet = await pdf.getPage(1);
    const viewport = sheet.getViewport({ scale: (pixels * 25.4) / 72 });
    const canvas = createCanvas(
        Math.round(viewport.width),
        Math.round(viewport.height),
    );
    const ctx = canvas.getContext('2d');
    await sheet.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        viewport,
    }).promise;
    const result = ctx.getImageData(0, 0, canvas.width, canvas.height);
    await task.destroy();
    return result;
}
test('PDF decodes all vector barcode formats independently', async ({
    page,
}) => {
    const d = blank('codes');
    Object.assign(d.sheet, { cols: 1, rows: 1, sw: 100000, sh: 180000 });
    const values = {
        code128: 'ABC-001',
        ean13: '4006381333931',
        ean8: '96385074',
        upca: '036000291452',
        qrcode: '0123456789',
    };
    for (const [i, format] of (
        Object.keys(values) as (keyof typeof values)[]
    ).entries()) {
        const e = item('code', d.sheet);
        if (e.type !== 'code') throw Error();
        d.elements.push({
            ...e,
            format,
            value: values[format],
            x: 5000,
            y: 5000 + 34000 * i,
            w: 90000,
            h: 26000,
        });
    }
    const image = await render(page, d);
    const codes = await readBarcodes(image, { tryHarder: true });
    expect(
        codes
            .map((c) => c.text.replace(/^0036000291452$/, '036000291452'))
            .sort(),
    ).toEqual(Object.values(values).sort());
});
for (const [paper, w, h] of [
    ['A3', 297, 420],
    ['A4', 210, 297],
    ['A5', 148, 210],
    ['Legal', 215.9, 355.6],
    ['Letter', 215.9, 279.4],
    ['custom landscape', 173.5, 102.75],
] as const) {
    test('PDF measured artwork and margins on ' + paper, async ({ page }) => {
        const d = blank('Geometry');
        Object.assign(d.sheet, {
            w: w * 1000,
            h: h * 1000,
            cols: 2,
            rows: 2,
            sw: 55000,
            sh: 30000,
            left: 12500,
            top: 11750,
            gx: 3700,
            gy: 5250,
        });
        const e = item('box', d.sheet);
        if (e.type !== 'box') throw Error();
        d.elements = [
            { ...e, x: 0, y: 0, w: 55000, h: 30000, width: 0, fill: '#000000' },
        ];
        const { width, height, data } = await render(page, d);
        const near = (v: number, mm: number) =>
            expect(
                Math.abs(v / pixels - mm),
                String(v / pixels) + ' vs ' + mm,
            ).toBeLessThanOrEqual(0.25);
        near(width, w);
        near(height, h);
        const edges = (
            length: number,
            offset: (i: number) => number,
            expected: number[],
        ) => {
            const found: number[] = [];
            let ink = false;
            for (let i = 0; i < length; i++) {
                const black = data[offset(i) * 4]! < 128;
                if (black !== ink) found.push(i);
                ink = black;
            }
            expect(found).toHaveLength(expected.length);
            found.forEach((v, i) => near(v, expected[i]!));
        };
        for (const y of [20, 55])
            edges(
                width,
                (i) => y * pixels * width + i,
                [12.5, 67.5, 71.2, 126.2],
            );
        for (const x of [20, 95])
            edges(
                height,
                (i) => i * width + x * pixels,
                [11.75, 41.75, 47, 77],
            );
        edges(width, (i) => width * 4 + i, []);
    });
}
