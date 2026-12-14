import { test, expect, type Page } from './fixtures';
import en from '../../resources/js/i18n/en.json' with { type: 'json' };
import cs from '../../resources/js/i18n/cs.json' with { type: 'json' };
import vi from '../../resources/js/i18n/vi.json' with { type: 'json' };

const button = (page: Page, name: string) =>
    page.getByRole('button', { name, exact: true }).first();
const title = (page: Page) => page.getByLabel('Name', { exact: true });
async function register(page: Page) {
    const email = crypto.randomUUID() + '@example.com';
    await page.goto('/register');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('password1');
    await page.getByLabel('Confirm password').fill('password1');
    await button(page, 'Register').click();
    await page.waitForURL('**/dashboard');
    return email;
}

test('two tabs recover a stale edit as a copy without losing a later rename', async ({
    page,
    context,
}) => {
    await register(page);
    await page.goto('/studio');
    await title(page).fill('Original');
    await title(page).press('Control+s');
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    const original = page.url();
    const other = await context.newPage();
    await other.goto(original);
    await expect(title(other)).toHaveValue('Original');
    await title(page).fill('First writer');
    await button(page, 'Save').click();
    await expect(page.locator('header [role=status]')).toHaveText('Saved');
    await title(other).fill('Second writer');
    await button(other, 'Save').click();
    await expect(other.locator('header [role=status]')).toContainText(
        'Newer version',
    );
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
        release = resolve;
    });
    await other.route(
        '**/library/designs',
        async (route) => {
            await pending;
            await route.continue();
        },
        { times: 1 },
    );
    await button(other, 'Save a copy').click();
    await expect(other.locator('header [role=status]')).toHaveText('Saving…');
    await title(other).fill('Renamed while saving');
    release();
    await expect(other).not.toHaveURL(original);
    await expect(other.locator('header [role=status]')).toHaveText('Saved');
    await other.reload();
    await expect(title(other)).toHaveValue('Renamed while saving');
    await page.reload();
    await expect(title(page)).toHaveValue('First writer');
});
test('failed account conversion retains guest images and permits retry', async ({
    page,
}) => {
    await page.goto('/studio');
    await title(page).fill('Private logo');
    await page.locator('input[type=file]').setInputFiles({
        name: 'logo.png',
        mimeType: 'image/png',
        buffer: Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
            'base64',
        ),
    });
    await expect(page.locator('.artwork image')).toHaveCount(1);
    await button(page, 'Save').click();
    await expect(page.locator('header [role=status]')).toHaveText(
        'Saved on this device',
    );
    await register(page);
    await page.route('**/assets', (route) => route.fulfill({ status: 503 }), {
        times: 1,
    });
    await page.getByRole('link', { name: 'Save to account' }).click();
    await expect(button(page, 'Retry')).toBeVisible();
    await page.route(
        '**/library/designs',
        (route) => route.fulfill({ status: 503 }),
        { times: 1 },
    );
    await button(page, 'Retry').click();
    await expect(page.locator('header [role=status]')).toContainText(
        'Could not save',
    );
    await page.locator('header').getByRole('button', { name: 'Retry' }).click();
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    await page.reload();
    await expect(title(page)).toHaveValue('Private logo');
    await expect(page.locator('.artwork image')).toHaveAttribute(
        'href',
        /^\/assets\/\d+$/,
    );
    await page.goto('/dashboard');
    await expect(
        page.getByRole('heading', { name: 'Private logo' }),
    ).toBeVisible();
    await expect(
        page.getByRole('link', { name: 'Save to account' }),
    ).toHaveCount(0);
});
test('password rotation revokes access and the new password permits account deletion', async ({
    page,
}) => {
    const email = await register(page);
    await page.goto('/settings');
    await page.locator('#password').fill('password1');
    await page.locator('#new_password').fill('changed123');
    await button(page, 'Update password').click();
    await page.waitForURL('**/login', { timeout: 8000 });
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill('changed123');
    await button(page, 'Log in').click();
    await page.waitForURL(/\/(dashboard|settings)$/);
    await page.goto('/settings');
    await page.locator('input[type=password]').last().fill('changed123');
    await button(page, 'Delete account').click();
    await button(page, 'Confirm').click();
    await expect(page).toHaveURL('http://127.0.0.1:18767/');
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
});
test('touch journey through navigation, draft, properties and preview', async ({
    page,
}) => {
    await page.goto('/');
    await button(page, 'Menu').tap();
    await page
        .locator('#mobile-nav-drawer')
        .getByRole('link', { name: 'Designer' })
        .tap();
    await button(page, 'Layers').tap();
    await button(page, 'Text').tap();
    await button(page, 'Properties').tap();
    await page.getByLabel('Content', { exact: true }).fill('Mobile');
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Content', { exact: true })).toBeHidden();
    await button(page, 'Preview').tap();
    await expect(page.locator('[data-slot]').first()).toHaveText('Mobile');
    await button(page, 'Designer').tap();
    await page.reload();
    await expect(page.locator('.artwork')).toContainText('Mobile');
});
for (const [locale, strings] of Object.entries({ en, cs, vi })) {
    test('localized guest workflow ' + locale, async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(err.message));
        page.on('console', (message) => {
            if (
                message.type() === 'error' ||
                message.text().includes('[intlify]')
            )
                errors.push(message.text());
        });
        await page.setViewportSize({ width: 1366, height: 800 });
        await page.goto('/');
        await page.getByLabel('Locale').selectOption(locale);
        await page
            .getByRole('link', { name: strings.sg.start, exact: true })
            .click();
        await button(page, strings.sg.sheet).click();
        await page.keyboard.press('Escape');
        await expect(button(page, strings.sg.sheet)).toBeFocused();
        await button(page, strings.sg.preview).click();
        await expect(button(page, strings.sg.print)).toBeEnabled();
        await expect(page.locator('[data-slot]')).toHaveCount(24);
        for (const path of [
            '/templates',
            '/presets',
            '/privacy-policy',
            '/terms-of-service',
        ]) {
            await page.goto(path);
            await expect(page.getByRole('heading').first()).toBeVisible();
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBeLessThanOrEqual(1366);
        }
        expect(errors).toEqual([]);
    });
}

test('expired session preserves edits through sign-in in another tab', async ({
    page,
    context,
}) => {
    const email = await register(page);
    await page.goto('/studio');
    await title(page).fill('Before timeout');
    await button(page, 'Save').click();
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    await context.clearCookies();
    await title(page).fill('Unsaved edit');
    await button(page, 'Save').click();
    await expect(page.locator('header [role=status]')).toContainText(
        'Session expired',
    );
    const popup = page.waitForEvent('popup');
    await page.locator('header').getByRole('link', { name: 'Log in' }).click();
    const login = await popup;
    await login.getByLabel('Email').fill(email);
    await login.getByLabel('Password', { exact: true }).fill('password1');
    await button(login, 'Log in').click();
    await login.waitForURL('**/dashboard');
    await login.close();
    await button(page, 'Retry').click();
    await expect(page.locator('header [role=status]')).toHaveText('Saved');
    await page.reload();
    await expect(title(page)).toHaveValue('Unsaved edit');
});

test('circular thumbnails stay square and preset thumbnails retain the grid', async ({
    page,
}) => {
    await register(page);
    await page.goto('/studio?sample=1');
    await button(page, 'Save').click();
    await expect(page).toHaveURL(/\/studio\/\d+$/);
    await page.goto('/dashboard');
    const card = page.locator('.artwork');
    await expect(card).toBeVisible();
    for (const width of [1440, 820, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const box = (await card.boundingBox())!;
        expect(box.height).toBeCloseTo(box.width, 0);
    }
    await page.goto('/presets');
    const sheet = page.locator('.sheet-thumbnail').nth(1);
    await expect(sheet.locator('rect[rx]')).toHaveCount(15);
    await expect(sheet.locator('rect[rx]').first()).toHaveAttribute(
        'rx',
        '22000',
    );
});
