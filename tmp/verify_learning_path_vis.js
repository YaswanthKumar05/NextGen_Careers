const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const testEmail = `verify_vis_${Date.now()}@example.com`;
  const url = 'http://localhost:3000';

  console.log('--- Step 1: Signup ---');
  await page.goto(`${url}/signup`);
  await page.fill('#fullName', 'Visibility Tester');
  await page.fill('#email', testEmail);
  await page.fill('#password', 'Pass123!');
  await page.fill('#confirmPassword', 'Pass123!');
  await page.selectOption('#academicYear', '3');
  await page.selectOption('#branch', 'CSE');
  await page.selectOption('#careerGoal', 'Software Engineer');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/survey.html');
  console.log('Registered successfully.');

  console.log('--- Step 2: Check Learning Path (should be hidden) ---');
  await page.goto(`${url}/learningpath`);
  // Wait a bit for JS to run and updateEnrolledCoursesView to hide card
  await page.waitForTimeout(2000); 
  const isCardVisible = await page.isVisible('#currently-learning-card');
  console.log('Is "Currently Learning" card visible for new user?', isCardVisible);
  if (isCardVisible) {
    console.error('FAILED: Card should be hidden.');
  } else {
    console.log('SUCCESS: Card is hidden.');
  }
  await page.screenshot({ path: 'C:/Users/saisr/Documents/GitHub/NextGen_Careers/tmp/learning_path_hidden.png' });

  console.log('--- Step 3: Enroll ---');
  await page.goto(`${url}/dashboard`);
  await page.waitForSelector('.bg-indigo-600'); // At least one 'Start Learning' button
  await page.click('text=Start Learning');
  await page.waitForTimeout(1000); 
  console.log('Enrolled in a course.');

  console.log('--- Step 4: Check Learning Path (should be visible) ---');
  await page.goto(`${url}/learningpath`);
  await page.waitForTimeout(2000); 
  const isCardVisibleAfter = await page.isVisible('#currently-learning-card');
  console.log('Is "Currently Learning" card visible after enrollment?', isCardVisibleAfter);
  if (isCardVisibleAfter) {
    console.log('SUCCESS: Card is visible.');
  } else {
    console.error('FAILED: Card should be visible.');
  }
  await page.screenshot({ path: 'C:/Users/saisr/Documents/GitHub/NextGen_Careers/tmp/learning_path_visible.png' });

  await browser.close();
})();
