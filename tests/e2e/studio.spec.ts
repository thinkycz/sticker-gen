import { test, expect, type Page } from './fixtures';
import { PDFDocument } from 'pdf-lib';
async function button(page: Page, name: string) {
    await page.getByRole('button', { name, exact: true }).first().click();
}
test('guest draft becomes an editable private design and supports revision recovery', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.getByRole('link', { name: 'Start designing' }).click();
    await expect(page.getByText('Saved on this device')).toBeVisible();
    await button(page, 'Save to account');
    await page
        .getByLabel('Email', { exact: true })
        .fill('draft-' + Date.now() + '@example.com');
    await page.getByLabel('Password', { exact: true }).fill('password1');
    await page.getByLabel('Confirm password').fill('password1');
    await page.getByLabel('Locale').selectOption('en');
    await button(page, 'Register');
    await page.getByRole('link', { name: 'Save to account' }).click();
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    await expect(page.locator('.artwork')).toContainText('YUZU');
    await page.getByLabel('Name', { exact: true }).fill('Tea');
    await button(page, 'Save');
    await expect(page.getByRole('status')).toHaveText('Saved');
    await page.reload();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Tea');
    await page.getByTitle('Recent versions').click();
    await page.getByRole('dialog').getByText(/Yuzu/).click();
    await expect(page.getByLabel('Name', { exact: true })).toHaveValue(/Yuzu/);
    await button(page, 'Save');
    await expect(page.getByRole('status')).toHaveText('Saved');
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /Yuzu/ })).toBeVisible();
});
test('100 local rows print on five exact A4 pages without leaking records', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const sent: string[] = [];
    page.on('request', (r) => sent.push(r.url() + ' ' + (r.postData() ?? '')));
    await page.goto('/studio');
    await button(page, 'Text');
    await page.getByLabel('Content', { exact: true }).fill('{sku}');
    await button(page, 'Batch data');
    await page
        .getByPlaceholder('Paste spreadsheet rows')
        .fill(
            'sku,qty\n' +
                Array.from(
                    { length: 100 },
                    (_, i) => 'PRIVATE' + i + ',1',
                ).join('\n'),
        );
    await button(page, 'Apply');
    await expect(page.locator('.artwork')).toContainText('PRIVATE0');
    await button(page, 'Preview');
    await expect(page.locator('.paper')).toHaveCount(5);
    await expect(page.locator('[data-slot]')).toHaveCount(100);
    await expect(page.locator('[data-slot]').last()).toContainText('PRIVATE99');
    await button(page, '1');
    await expect(page.locator('[data-slot]').first()).toHaveAttribute(
        'data-slot',
        '1',
    );
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('nav')).not.toBeVisible();
    const first = await page.locator('[data-slot]').first().boundingBox();
    expect(first!.x).toBeCloseTo((75 * 96) / 25.4, 0);
    expect(first!.y).toBeCloseTo((10 * 96) / 25.4, 0);
    expect(first!.width).toBeCloseTo((60 * 96) / 25.4, 0);
    const pdf = await PDFDocument.load(
        await page.pdf({ preferCSSPageSize: true, printBackground: true }),
    );
    expect(pdf.getPageCount()).toBe(5);
    for (const sheet of pdf.getPages()) {
        expect(Math.abs(sheet.getWidth() - (210 * 72) / 25.4)).toBeLessThan(
            1.5,
        );
        expect(Math.abs(sheet.getHeight() - (297 * 72) / 25.4)).toBeLessThan(
            1.5,
        );
    }
    expect(sent.join('')).not.toContain('PRIVATE');
    await page.reload();
    await expect(page.locator('.artwork')).toContainText('{sku}');
});
test('mobile editor opens tools and validates sheet dimensions', async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/studio');
    await button(page, 'Layers');
    await button(page, 'Barcode');
    await expect(page.locator('.artwork image')).toHaveCount(1);
    await button(page, 'Sheet');
    await page.getByLabel('Rows', { exact: true }).fill('999');
    await expect(page.getByRole('button', { name: 'Apply' })).toBeDisabled();
    await page.getByLabel('Rows', { exact: true }).fill('8');
    await page.getByLabel('Units').selectOption('in');
    await expect(page.getByLabel('Label width')).toHaveValue('2.3622');
    await button(page, 'Apply');
    expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390);
});
test('private presets, local batch fields, favourites, duplicate and delete', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/register');
    await page
        .getByLabel('Email', { exact: true })
        .fill('library-' + Date.now() + '@example.com');
    await page.getByLabel('Password', { exact: true }).fill('password1');
    await page.getByLabel('Confirm password').fill('password1');
    await page.getByLabel('Locale').selectOption('en');
    await button(page, 'Register');
    await page.waitForURL(/\/dashboard$/);
    await page.goto('/studio');
    await button(page, 'Sheet');
    await page.getByLabel('Preset name').fill('My paper');
    await button(page, 'Save sheet preset');
    await expect(
        page.getByRole('status').filter({ hasText: 'Saved' }),
    ).toBeVisible();
    await button(page, 'Apply');
    const sent: string[] = [];
    page.on('request', (req) =>
        sent.push(req.url() + ' ' + (req.postData() ?? '')),
    );
    await button(page, 'Batch data');
    await page
        .getByPlaceholder('Paste spreadsheet rows')
        .fill('name\tqty\nNEVER_SEND\t2\nB\t1');
    await button(page, 'Apply');
    await button(page, 'Text');
    await page.getByLabel('Content', { exact: true }).fill('{name}');
    await button(page, 'Save');
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    await expect(page.locator('.artwork')).toContainText('NEVER_SEND');
    await button(page, 'Preview');
    await page.getByLabel('Quantity column').selectOption('qty');
    await expect(page.locator('[data-slot]')).toHaveCount(3);
    await page.goto('/dashboard');
    await expect(
        page.getByRole('heading', { name: 'Untitled design' }),
    ).toBeVisible();
    await expect(page.locator('.artwork')).toContainText('{name}');
    expect(sent.join('')).not.toContain('NEVER_SEND');
    await page
        .locator('section')
        .getByRole('button', { name: 'Favourites' })
        .click();
    await expect(
        page.locator('section button[aria-label="Favourites"] svg'),
    ).toHaveAttribute('fill', '#fbbf24');
    await button(page, 'Actions');
    await page.getByRole('menuitem', { name: 'Save a copy' }).click();
    await expect(page.locator('.artwork')).toHaveCount(2);
    await button(page, 'Actions');
    await page.getByRole('menuitem', { name: 'Delete' }).click();
    await button(page, 'Confirm');
    await expect(page.locator('.artwork')).toHaveCount(1);
    await page.goto('/presets');
    await expect(page.getByRole('heading', { name: 'My paper' })).toBeVisible();
});
test('keyboard undo, pointer movement and invalid barcode preflight', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/studio');
    await button(page, 'Barcode');
    const el = page.locator('[data-item]');
    const start = await el.boundingBox();
    await page.mouse.move(start!.x + 20, start!.y + 20);
    await page.mouse.down();
    await page.mouse.move(start!.x + 62, start!.y + 25, { steps: 4 });
    await page.mouse.up();
    expect((await el.boundingBox())!.x).toBeGreaterThan(start!.x);
    await page.keyboard.press('Control+z');
    expect((await el.boundingBox())!.x).toBeCloseTo(start!.x);
    await page.getByLabel('Format', { exact: true }).selectOption('ean13');
    await button(page, 'Preview');
    await button(page, 'Print');
    await expect(page.getByRole('alert')).toContainText('Invalid barcode');
});
test('starter templates print without clipping warnings or missing resources', async ({
    page,
}) => {
    await page.addInitScript(() => {
        window.print = () => (document.body.dataset.printed = 'ok');
    });
    for (const i of [0, 1, 2]) {
        if (i > 0) page.once('dialog', (dialog) => dialog.accept());
        await page.goto('/studio?sample=' + i);
        await expect(page.getByLabel('Name', { exact: true })).toHaveValue(
            [/Yuzu/, /Sencha/, /No. 01/][i]!,
        );
        await button(page, 'Preview');
        await button(page, 'Print');
        await expect(page.locator('body')).toHaveAttribute(
            'data-printed',
            'ok',
        );
    }
});

test('Letter stock keeps its pitch and offset when zooming or printing calibration', async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/studio');
    await button(page, 'Text');
    await button(page, 'Sheet');
    await page
        .getByRole('combobox', { name: 'Paper', exact: true })
        .selectOption('Letter');
    await page.getByLabel('Rows', { exact: true }).fill('7');
    await button(page, 'Apply');
    await button(page, 'Preview');
    await page
        .getByRole('combobox', { name: 'Fit to screen' })
        .selectOption({ label: '200%' });
    await page.getByLabel('X ± mm').fill('1');
    await page.getByLabel('Y ± mm').fill('-1');
    await page.emulateMedia({ media: 'print' });
    const last = await page.locator('[data-slot]').last().boundingBox();
    expect(last!.x).toBeCloseTo((141 * 96) / 25.4, 0);
    expect(last!.y).toBeCloseTo((219 * 96) / 25.4, 0);
    expect(last!.height).toBeCloseTo((30 * 96) / 25.4, 0);
    const pdf = await PDFDocument.load(
        await page.pdf({ preferCSSPageSize: true }),
    );
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getWidth()).toBeCloseTo(612, 0);
    expect(pdf.getPage(0).getHeight()).toBeCloseTo(792, 0);
    await page.emulateMedia({ media: 'screen' });
    await page.getByLabel('Calibration sheet').check();
    await expect(page.locator('.artwork')).toHaveCount(0);
    await expect(
        page.locator('.paper').getByText('+', { exact: true }),
    ).toHaveCount(21);
});
