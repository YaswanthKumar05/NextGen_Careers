const { test, expect } = require('@playwright/test');

test.describe('Authentication Flow', () => {
    const testEmail = `testuser_${Date.now()}@example.com`;
    const testPassword = 'Password123!';

    test('should register a new user successfully', async ({ page }) => {
        await page.goto('/signup.html');
        await expect(page).toHaveTitle(/Sign Up/i);

        await page.fill('#fullName', 'E2E User');
        await page.fill('#email', testEmail);
        await page.fill('#password', testPassword);
        await page.fill('#confirmPassword', testPassword);

        await page.selectOption('#academicYear', '3');
        await page.selectOption('#branch', 'CSE');
        await page.selectOption('#careerGoal', 'Software Engineer');

        await page.click('button[type="submit"]');

        await page.waitForURL('**/survey.html');
        await expect(page).toHaveURL(/.*survey\.html/);
    });

    test('should login an existing user successfully', async ({ page }) => {
        await page.goto('/login.html');
        await expect(page).toHaveTitle(/Login/i);

        await page.fill('#email', testEmail);
        await page.fill('#password', testPassword);

        await page.click('button[type="submit"]');

        await page.waitForURL('**/dashboard.html');
        await expect(page).toHaveURL(/.*dashboard\.html/);
    });
});
