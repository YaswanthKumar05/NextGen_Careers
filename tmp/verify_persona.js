const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    console.log('Navigating to AI Tutor...');
    await page.goto('http://localhost:3000/ai');
    await page.waitForLoadState('networkidle');

    // 1. Enter Name
    console.log('Entering name: "John"');
    await page.fill('#userInput', 'John');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);

    // 2. Select Branch
    console.log('Entering branch: "Computer Science"');
    await page.fill('#userInput', 'Computer Science');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);

    // 3. Select Year
    console.log('Entering year: "3rd year"');
    await page.fill('#userInput', '3rd year');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);

    // 4. Select Career
    console.log('Entering career: "Software Development"');
    await page.fill('#userInput', 'Software Development');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1000);

    // 5. Ask persona question
    console.log('Asking: "Who are you?"');
    await page.fill('#userInput', 'Who are you?');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(2000);

    // 6. Check response
    const lastBotMessage = await page.locator('.bot-message').last().textContent();
    console.log('Last Bot Message:', lastBotMessage.trim());

    // 7. Screenshot
    await page.screenshot({ path: 'ai_tutor_persona_success.png', fullPage: true });

  } catch (error) {
    console.error('Verification failed:', error);
  } finally {
    await browser.close();
  }
})();
