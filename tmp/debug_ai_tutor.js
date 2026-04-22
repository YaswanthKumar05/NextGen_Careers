const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  page.on('console', msg => {
    console.log(`BROWSER CONSOLE [${msg.type()}]: ${msg.text()}`);
  });

  page.on('pageerror', err => {
    console.log(`BROWSER PAGE ERROR: ${err.message}`);
  });

  try {
    console.log('Navigating to AI Tutor...');
    await page.goto('http://localhost:3000/ai');
    await page.waitForLoadState('networkidle');

    console.log('Attempting to send name: "Alex"');
    await page.fill('#userInput', 'Alex');
    await page.keyboard.press('Enter');
    
    await page.waitForTimeout(2000);

    // Check if userNameDisplay was updated
    const userName = await page.textContent('#userNameDisplay');
    console.log('userNameDisplay text:', userName);

    // Check for the next question
    const lastBotMessage = await page.locator('.bot-message').last().textContent();
    console.log('Last Bot Message Snippet:', lastBotMessage.trim().substring(0, 100));

    // Screenshot
    await page.screenshot({ path: 'ai_tutor_final_check.png', fullPage: true });

  } catch (error) {
    console.error('Test script failed:', error);
  } finally {
    await browser.close();
  }
})();
