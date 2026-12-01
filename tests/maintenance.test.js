const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const T = require('../assets/tree.js');
const M = require('../assets/engine.js');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: true
  });
  try {
    const url = pathToFileURL(path.resolve(__dirname, '../assets/index.html')).href;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);

    await page.locator('.emotion-orb').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.state-name h1');
    assert.equal(await page.locator('.state-name h1').innerText(), '生气');

    await page.locator('[data-action="edit"]').click();
    assert.equal(await page.locator('#edit-title').inputValue(), '生气');
    assert.equal(await page.locator('.concept-option').count(), 0);
    assert.equal(await page.locator('[data-action="new-child"]').count(), 0);
    await page.locator('#edit-body').fill('我自己写的文字');
    await page.locator('[data-action="finish-edit"]').click();
    assert.equal(await page.locator('.state-name h1').innerText(), '生气');
    assert.equal(await page.locator('#node-body').innerText(), '我自己写的文字');
    assert.deepEqual(errors, []);
    await page.close();

    const nativePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await nativePage.addInitScript(() => {
      window.Native = {
        read: () => JSON.stringify({preferences:{skin:{id:'paper-lantern'}}}), write: () => true,
        readThemeImage: key => key === 'paper-shared' ? 'data:image/webp;base64,AAAA' : '',
        deleteThemeImage: () => false
      };
    });
    await nativePage.goto(url);
    await nativePage.locator('[data-action="settings"]').click();
    await nativePage.locator('[data-action="skin-clear-shared"]').click();
    await nativePage.locator('[data-action="modal-confirm"]').click();
    assert.match(await nativePage.locator('#toast').innerText(), /没有清除成功/);
    assert.equal(await nativePage.locator('#skin-backdrop').getAttribute('data-image-key'), 'paper-shared');
    assert.equal(await nativePage.locator('.dialog').count(), 0);
    await nativePage.close();

    const backupPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const treebook = { version: 4, root: T.fromPersonal(M.initial()), customized: false };
    const originalReview = {
      sessions: [{ id: 'visit-1', stateId: 'branch-angry', title: '生气', time: Date.now(), result: 'yes' }],
      notes: [{ id: 'note-1', text: '留给自己的话', time: Date.now() }]
    };
    await backupPage.addInitScript(({ treebook, review }) => {
      window.docdb = { treebook, review };
      window.Native = {
        read: () => JSON.stringify(window.docdb),
        write: value => { window.docdb = JSON.parse(value); return true; },
        exportData: value => window.exported = value,
        saveRecovery: value => { window.recovery = value; return true; },
        readRecovery: () => window.recovery || ''
      };
    }, { treebook, review: originalReview });
    await backupPage.goto(url);
    await backupPage.locator('[data-action="settings"]').click();
    await backupPage.locator('[data-action="backup"]').click();
    const screenshotDir = path.resolve(__dirname, '../build/qa-v1.3.6');
    fs.mkdirSync(screenshotDir, { recursive: true });
    await backupPage.screenshot({ path: path.join(screenshotDir, 'backup.png'), fullPage: true });
    await backupPage.setViewportSize({ width: 320, height: 620 });
    assert.ok(await backupPage.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await backupPage.setViewportSize({ width: 390, height: 844 });
    await backupPage.locator('[data-action="export-review"]').click();
    await backupPage.locator('[data-action="modal-confirm"]').click();
    const exported = await backupPage.evaluate(() => JSON.parse(window.exported));
    assert.equal(exported.backupType, 'tree-and-review');
    assert.deepEqual(exported.review, originalReview);

    const importedReview = { sessions: [], notes: [{ id: 'note-2', text: '迁移后的笔记', time: Date.now() }] };
    await backupPage.evaluate(({ treebook, review }) => window.onImportResult(JSON.stringify({ treebook, backupType: 'tree-and-review', review })), { treebook, review: importedReview });
    await backupPage.locator('[data-action="modal-confirm"]').click();
    assert.deepEqual(await backupPage.evaluate(() => window.docdb.review), importedReview);
    await backupPage.locator('[data-action="settings"]').click();
    await backupPage.locator('[data-action="backup"]').click();
    await backupPage.locator('[data-action="recover-import"]').click();
    await backupPage.locator('[data-action="modal-confirm"]').click();
    assert.deepEqual(await backupPage.evaluate(() => window.docdb.review), originalReview);

    await backupPage.evaluate(treebook => window.onImportResult(JSON.stringify({ treebook })), treebook);
    await backupPage.locator('[data-action="modal-confirm"]').click();
    assert.deepEqual(await backupPage.evaluate(() => window.docdb.review), originalReview);
    await backupPage.evaluate(treebook => window.onImportResult(JSON.stringify({ treebook, backupType: 'tree-and-review', review: { sessions: 'bad', notes: [] } })), treebook);
    assert.match(await backupPage.locator('#dialog-title').innerText(), /不能恢复/);
    assert.deepEqual(await backupPage.evaluate(() => window.docdb.review), originalReview);
    await backupPage.close();
    console.log('PASS: keyboard entry, custom text editing, failed image deletion, and reversible review backup');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });

