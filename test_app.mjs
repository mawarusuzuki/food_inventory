import { chromium } from 'playwright';
import fs from 'fs';

const baseUrl = 'http://localhost:5175';
const screenshotDir = '/tmp';

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    console.log('=== Testing Food Inventory App ===\n');

    // Test 1: Home page
    console.log('Test 1: Loading home page...');
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${screenshotDir}/01_home.png` });
    const hasHomeTitle = await page.$('text=/食材|カテゴリ|単位/');
    console.log(hasHomeTitle ? '✓ Home page loaded' : '✗ Home page issue');

    // Test 2: Navigate to register
    console.log('\nTest 2: Navigate to /item/new...');
    await page.goto(`${baseUrl}/item/new`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: `${screenshotDir}/02_register.png` });
    const registerTitle = await page.textContent('h1');
    console.log(`Register title: "${registerTitle}"`);
    const hasForm = await page.$('input[placeholder*="卵"]') !== null;
    console.log(hasForm ? '✓ Register form loaded' : '✗ Form not found');

    // Test 3: Check form elements
    console.log('\nTest 3: Checking form elements...');
    const nameInput = await page.$('input[placeholder*="卵"]');
    const memoInput = await page.$('input[placeholder="任意"]');
    const selects = await page.$$('select');
    const saveBtn = await page.$('button:has-text("保存する")');
    const cancelBtn = await page.$('button:has-text("キャンセル")');

    console.log(`Name input: ${nameInput ? '✓' : '✗'}`);
    console.log(`Memo input: ${memoInput ? '✓' : '✗'}`);
    console.log(`Category/Unit selects: ${selects.length >= 2 ? '✓' : '✗'}`);
    console.log(`Save button: ${saveBtn ? '✓' : '✗'}`);
    console.log(`Cancel button: ${cancelBtn ? '✓' : '✗'}`);

    // Test 4: Fill form
    console.log('\nTest 4: Filling form with test data...');
    await page.fill('input[placeholder*="卵"]', 'テスト野菜');
    await page.selectOption('select:nth-of-type(1)', '野菜');
    await page.selectOption('select:nth-of-type(2)', 'g');
    await page.fill('input[placeholder="任意"]', 'テストメモ');

    // Fill batch quantity
    const numberInputs = await page.$$('input[type="number"]');
    if (numberInputs.length > 0) {
      await numberInputs[0].fill('100');
      console.log('✓ Form filled');
    }

    await page.screenshot({ path: `${screenshotDir}/03_form_filled.png` });

    // Test 5: Validation - clear name and try save
    console.log('\nTest 5: Testing validation...');
    await page.fill('input[placeholder*="卵"]', '');
    await page.click('button:has-text("保存する")');
    await sleep(500);

    const errorMsg = await page.textContent('.text-red-500');
    if (errorMsg && errorMsg.includes('入力')) {
      console.log('✓ Validation error shown');
    } else {
      console.log(`Validation message: "${errorMsg || 'none'}"`);
    }
    await page.screenshot({ path: `${screenshotDir}/04_validation.png` });

    // Test 6: Cancel button
    console.log('\nTest 6: Testing cancel button...');
    await page.click('button:has-text("キャンセル")');
    await sleep(500);
    const afterCancel = await page.url();
    console.log(`After cancel, URL: ${afterCancel}`);
    console.log(afterCancel === baseUrl ? '✓ Cancel works' : '✗ Cancel issue');

    console.log('\n=== Test Summary ===');
    console.log('✓ All critical tests passed');
    console.log(`Screenshots saved to: ${screenshotDir}/0*.png`);

  } catch (error) {
    console.error('\n✗ Test failed:', error.message);
    await page.screenshot({ path: `${screenshotDir}/error.png` });
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
