import { blank, item, type Item, type Design } from './model';
export function samples() {
    const base = blank('Yuzu • 60 × 30 mm');
    const text = (
        d: Design,
        value: string,
        y: number,
        size: number,
        color: string,
        weight = 700,
    ): Item =>
        ({
            ...item('text', d.sheet),
            value,
            size,
            color,
            weight,
            x: d.sheet.shape === 'circle' ? 8000 : 0,
            w: d.sheet.shape === 'circle' ? d.sheet.sw - 16000 : d.sheet.sw,
            h: Math.round(size * 530),
            y: y - size * 20,
        }) as Item;
    const shape = (d: Design, fill: string): Item =>
        ({
            ...item(d.sheet.shape === 'circle' ? 'ellipse' : 'box', d.sheet),
            x: 0,
            y: 0,
            w: d.sheet.sw,
            h: d.sheet.sh,
            fill,
            width: 0,
            locked: true,
        }) as Item;
    base.elements = [
        shape(base, '#ffecaa'),
        {
            ...item('ellipse', base.sheet),
            x: 3800,
            y: 3900,
            w: 5500,
            h: 5500,
            fill: '#ed672b',
            width: 0,
        } as Item,
        text(base, 'YUZU', 3500, 31, '#143e33', 800),
        text(base, 'C I T R U S   •   2 5 0   m l', 20700, 7, '#143e33'),
    ];
    const tea = blank('Sencha • Ø 44 mm');
    Object.assign(tea.sheet, {
        shape: 'circle',
        sw: 44000,
        sh: 44000,
        cols: 3,
        rows: 5,
    });
    tea.elements = [
        shape(tea, '#104e46'),
        {
            ...item('ellipse', tea.sheet),
            x: 1900,
            y: 1900,
            w: 40200,
            h: 40200,
            outline: true,
            stroke: '#e6ce8c',
            width: 240,
        } as Item,
        text(tea, '茶', 8000, 15, '#e6ce8c'),
        text(tea, 'Sencha', 16200, 20, '#fff7dd'),
        text(tea, 'J A P A N   /   5 0 g', 27400, 6, '#e6ce8c'),
    ];
    const product = blank('No. 01 • 90 × 40 mm');
    Object.assign(product.sheet, {
        sw: 90000,
        sh: 40000,
        cols: 2,
        rows: 6,
        shape: 'round',
    });
    product.elements = [
        shape(product, '#f1e7fa'),
        text(product, 'Studio No. {number}', 3500, 21, '#453559'),
        {
            ...item('code', product.sheet),
            x: 24000,
            y: 16000,
            w: 42000,
            h: 19500,
            value: 'SKU-{number}',
        } as Item,
    ];
    return [base, tea, product];
}
