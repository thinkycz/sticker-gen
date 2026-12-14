import { test, expect } from './fixtures';
for (const [width, height] of [
    [1440, 900],
    [390, 844],
] as const) {
    test('visual baseline ' + width, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await page.emulateMedia({ reducedMotion: 'reduce' });
        for (const [name, path] of [
            ['login', '/login'],
            ['welcome', '/'],
            ['designer', '/studio?sample=0'],
        ] as const) {
            await page.goto(path);
            if (name === 'designer')
                await expect(page.locator('header [role=status]')).toHaveText(
                    'Saved on this device',
                );
            else await expect(page.getByRole('heading').first()).toBeVisible();
            await page.evaluate(async () => {
                await document.fonts.ready;
            });
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBe(width);
            await expect(page).toHaveScreenshot(name + '-' + width + '.png', {
                animations: 'disabled',
                threshold: 0.25,
                maxDiffPixelRatio: 0.015,
            });
        }
    });
}
