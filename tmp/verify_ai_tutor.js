const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  
  try {
    console.log('Navigating to AI Tutor...');
    await page.goto('http://localhost:3000/ai');
    await page.waitForLoadState('networkidle');

    // Check for the new UI elements
    const headerTitle = await page.textContent('h1');
    console.log('Header Title:', headerTitle);

    // Send a message
    console.log('Sending message: "Hello, who are you?"');
    await page.fill('#userInput', 'Hello, who are you?');
    await page.press('#userInput', 'Enter');

    // Wait for the bot response (typing dots followed by content)
    console.log('Waiting for bot response...');
    await page.waitForTimeout(5000); // Wait for the transition from typing dots to message

    // Take a screenshot
    const screenshotPath = path.join(process.cwd(), 'ai_tutor_verification.png');
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.log('Screenshot saved to:', screenshotPath);

    // Check for bot message content
    const lastBotMessage = await page.locator('.bot-message').last().textContent();
    console.log('Last Bot Message:', lastBotMessage);

  } catch (error) {
    console.error('Verification failed:', error);
  } finally {
    await browser.close();
  }
})();
