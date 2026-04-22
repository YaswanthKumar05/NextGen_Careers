const { test, expect } = require('@playwright/test');

test.describe('Resume Builder & Database Sync Flow', () => {
    const testEmail = `resume_e2e_${Date.now()}@test.com`;
    const testPassword = 'Password123!';

    test.beforeEach(async ({ page }) => {
        // 1. Create User
        await page.goto('/signup.html');
        await expect(page).toHaveTitle(/Sign Up/i);
        await page.fill('#fullName', 'Resume User');
        await page.fill('#email', testEmail);
        await page.fill('#password', testPassword);
        await page.fill('#confirmPassword', testPassword);

        await page.selectOption('#branch', 'CSE');
        await page.selectOption('#academicYear', '3');
        await page.selectOption('#careerGoal', 'Software Engineer');

        await page.click('button[type="submit"]');

        // Auth redirect - should land on survey.html
        await page.waitForURL('**/survey.html');
    });

    test('should load the resume builder, select template, and track backend sync', async ({ page }) => {
        await page.goto('/resume-builder.html');

        // Stub window.print to prevent hanging in headless mode
        await page.evaluate(() => {
            window.print = () => { console.log('Mocked window.print() triggered'); };
        });

        // Handle Template Selector Overlay
        await expect(page.locator('#template-selector-overlay')).toBeVisible();
        await page.click('.template-card:has-text("Classic Academic")');
        await expect(page.locator('#template-selector-overlay')).toBeHidden();

        // Fill form fields with corrected IDs from source
        await page.fill('#in-name', 'Test Resume Candidate');
        await page.fill('#in-email', testEmail);
        await page.fill('input[name="mobile"]', '9876543210');
        await page.fill('textarea[name="objective"]', 'Highly technical E2E automated test payload.');

        // Trigger the Resume Save/Download logic
        const savePromise = page.waitForResponse(resp => resp.url().includes('/api/resume/saveV2') && resp.status() === 200);
        const trackPromise = page.waitForResponse(resp => resp.url().includes('/api/resume/increment-download') && resp.status() === 200);

        await page.getByRole('button', { name: 'Download PDF' }).click();

        // Wait for the backend tracking to complete
        await Promise.all([savePromise, trackPromise]);

        // Verification - Log in as Admin
        await page.goto('/admin-login.html');
        await page.fill('#email', 'admin@example.com');
        await page.fill('#password', 'admin123');
        await page.click('button[type="submit"]');

        // Use locator visibility instead of URL load
        await expect(page.locator('h2:has-text("Platform Overview"), #page-title:has-text("Platform Overview")')).toBeVisible({ timeout: 20000 });

        // Switch to Users Management tab
        await page.click('[data-target="view-users"]');

        const usersTable = page.locator('#fullUsersTableBody');
        await expect(usersTable).toBeVisible();

        // Verify the row for our new user has 1 saved resume
        const userRow = usersTable.locator('tr').filter({ hasText: testEmail });
        await expect(userRow).toBeVisible({ timeout: 15000 });
        await expect(userRow).toContainText('1', { timeout: 10000 });
    });
});
