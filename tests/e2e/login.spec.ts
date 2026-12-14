import { expect, test } from './fixtures';

test.describe('Full user journey', () => {
    test('user can register, view dashboard, update profile, log out and log back in', async ({
        page,
    }) => {
        const email = `e2e-${Date.now()}@example.com`;

        await page.goto('/register');
        await page.getByLabel('Email').fill(email);
        await page.getByLabel('Password', { exact: true }).fill('password1');
        await page.getByLabel('Confirm password').fill('password1');
        await page.getByLabel('Locale').selectOption('en');
        await page.getByRole('button', { name: 'Register' }).click();

        await page.waitForURL(/\/dashboard/);
        await expect(page).toHaveTitle(/My designs/);

        await page.goto('/settings');
        const emailInput = page.getByLabel('Email');
        const updatedEmail = `updated-${email}`;
        await emailInput.fill(updatedEmail);
        await page.getByRole('button', { name: 'Save profile' }).click();

        await page.waitForURL(/\/settings$/);

        await page.getByRole('button', { name: 'Log out' }).click();
        await page.waitForURL(/\/login|\/$/);
        await page.goto('/login');
        await page.getByLabel('Email').fill(updatedEmail);
        await page.getByLabel('Password', { exact: true }).fill('password1');
        await page.getByRole('button', { name: 'Log in' }).click();
        await page.waitForURL(/\/dashboard/);
    });

    test('login form shows error for unknown user', async ({ page }) => {
        await page.goto('/login');

        await page.getByLabel('Email').fill('unknown-e2e@example.com');
        await page.getByLabel('Password', { exact: true }).fill('password');
        await page.getByRole('button', { name: 'Log in' }).click();

        await expect(page.getByRole('alert').first()).toBeVisible();
    });
});
