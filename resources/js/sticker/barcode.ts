import {
    code128,
    ean13,
    ean8,
    upca,
    qrcode,
    drawingSVG,
} from 'bwip-js/generic';
const writers = { code128, ean13, ean8, upca, qrcode };
import type { Item } from './model';
export function barcode(e: Extract<Item, { type: 'code' }>, text: string) {
    try {
        if (!text || text.length > 1000) return '';
        const svg = writers[e.format](
            {
                bcid: e.format,
                text,
                scale: 2,
                includetext: e.caption && e.format !== 'qrcode',
                textxalign: 'center',
                padding: 4,
                ...(e.format !== 'qrcode' ? { height: 10 } : {}),
            },
            drawingSVG(),
        );
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    } catch {
        return '';
    }
}
