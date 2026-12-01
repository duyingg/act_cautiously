const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const root=T.fromPersonal(M.initial()),out=path.resolve(__dirname,'../build/qa-ink-night');
    fs.mkdirSync(out,{recursive:true});
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(root=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id:'ink-night'}}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},root);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    assert.ok(await page.locator('body').evaluate(e=>e.classList.contains('skin-ink-night')));
    assert.equal(await page.locator('body').getAttribute('data-emotion'),'ember');
    assert.equal(await page.locator('body').evaluate(e=>getComputedStyle(e).getPropertyValue('--ink-night-accent').trim()),'#a68f98');
    assert.ok(!(await page.locator('.ink-orb-moon').evaluate(e=>getComputedStyle(e).backgroundImage)).includes('255, 248, 221'));
    assert.equal(await page.locator('.ink-orb').count(),1);
    assert.equal(await page.locator('.night-orb,.paper-orb').count(),0);
    assert.equal(await page.locator('.ink-orb-halo').count(),0);
    assert.equal(await page.locator('.ink-orb-wrap').evaluate(e=>getComputedStyle(e,'::before').content),'none');
    assert.equal(await page.locator('.ink-orb').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
    assert.equal(await page.locator('.ink-orb').evaluate(e=>getComputedStyle(e).animationName),'ink-orb-drift');
    assert.equal(await page.locator('.ink-orb-moon').evaluate(e=>getComputedStyle(e).animationName),'ink-moon-glow');
    await page.screenshot({path:path.join(out,'home.png'),animations:'disabled'});
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('body').getAttribute('data-emotion'),'mist');
    await page.keyboard.press('ArrowLeft');
    await page.locator('[data-action=settings]').click();
    assert.equal(await page.locator('#skin-choice').inputValue(),'ink-night');
    assert.deepEqual(await page.locator('#skin-choice option').allTextContents(),['夜航','纸灯','墨夜','苔石','云栖','夜窗','茶庭','花径','星核','澄礁']);
    assert.equal(await page.locator('#orb-burst-choice option').first().innerText(),'月晕碎光');
    await page.screenshot({path:path.join(out,'settings.png'),animations:'disabled'});
    await page.locator('[data-action=settings-close]').click();
    await page.locator('.ink-orb').click({force:true});
    assert.equal(await page.locator('.ink-burst-fragment').count(),12);
    await page.waitForSelector('.state-name h1');
    assert.equal((await page.evaluate(()=>window.docdb.review.sessions)).length,1);
    await page.screenshot({path:path.join(out,'state.png'),animations:'disabled'});
    await page.locator('[data-action=back]').click();
    await page.waitForTimeout(920);
    assert.equal(await page.locator('.ink-burst-fragment').count(),0);
    assert.deepEqual(errors,[]);
    await context.close();
    const reduced=await browser.newContext({viewport:{width:320,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    const narrow=await reduced.newPage();
    await narrow.addInitScript(root=>{window.Native={read:()=>JSON.stringify({treebook:{version:4,root,customized:true},preferences:{skin:{id:'ink-night'}}}),write:()=>true,close:()=>{}};},root);
    await narrow.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await narrow.screenshot({path:path.join(out,'home-320.png'),animations:'disabled'});
    await narrow.locator('.ink-orb').click({force:true});
    await narrow.waitForSelector('.state-name h1');
    assert.equal(await narrow.locator('.ink-burst-fragment').count(),0);
    await reduced.close();
    console.log('PASS: 墨夜独立月晕球、情绪配色、设置、碎光转场和减少动态效果');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});



