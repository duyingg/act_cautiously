const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const cdp=await context.newCDPSession(page);
    async function swipe(x1,y1,x2,y2){await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x1+(x2-x1)*i/5,y:y1+(y2-y1)*i/5}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
    const root=T.fromPersonal(M.initial());
    await page.addInitScript(root=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id:'qianting'}}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{},copy:()=>{}};},root);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    fs.mkdirSync(path.resolve(__dirname,'../build/qa-home-state'),{recursive:true});
    await page.screenshot({path:path.resolve(__dirname,'../build/qa-home-state/home.png'),animations:'disabled'});
    const home=()=>page.locator('.emotion-orb').boundingBox();
    const first=await home();assert.ok(first.y<((844-first.height)/2));
    const fonts=await page.locator('.home-brand,.home-settings,.home-edit').evaluateAll(els=>els.map(e=>[getComputedStyle(e).fontFamily,getComputedStyle(e).fontSize,getComputedStyle(e).fontWeight]));
    assert.deepEqual(fonts[0],fonts[1]);assert.deepEqual(fonts[1],fonts[2]);
    await page.keyboard.press('ArrowRight');await page.waitForTimeout(350);const second=await home();assert.ok(Math.abs(first.y-second.y)<8);
    await swipe(320,420,70,420);await page.waitForTimeout(350);const third=await home();assert.ok(Math.abs(first.y-third.y)<8);
    await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
    await page.locator('.emotion-orb').click({force:true});await page.waitForSelector('.state-name h1');
    assert.equal(await page.locator('.state-name h1').innerText(),'生气');
    assert.equal(await page.locator('.reminder,.tree-branch,.sibling-dots').count(),0);
    assert.equal(await page.locator('.warning .words').innerText(),M.initial().branches[0].warning);
    assert.equal(await page.locator('.why-question').innerText(),'你想要做什么?');
    await swipe(310,170,70,170);assert.equal(await page.locator('.state-name h1').innerText(),'生气');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await page.screenshot({path:path.resolve(__dirname,'../build/qa-home-state/state.png'),animations:'disabled'});
    await page.locator('#why-input').fill('回复消息');await page.locator('#why-form button').click();
    assert.equal(await page.locator('.why-question').innerText(),'你为什么想要回复消息');
    await page.locator('#why-input').fill('解释清楚');await page.locator('#why-form button').click();
    assert.equal(await page.locator('.why-question').innerText(),'你为什么想要解释清楚');
    await page.keyboard.press('Escape');assert.equal(await page.locator('.transition-overlay,.emotion-orb.is-pressed').count(),0);
    await page.locator('.emotion-orb').click({force:true});await page.waitForSelector('.state-name h1');
    assert.equal(await page.locator('.why-question').innerText(),'你想要做什么?');
    await page.locator('[data-action=edit]').click();
    assert.equal(await page.locator('.concept-options,.add-option,[data-action=new-child]').count(),0);
    await page.locator('#edit-body').fill('我自己写的话');await page.locator('[data-action=finish-edit]').click();
    assert.equal(await page.locator('#node-body').innerText(),'我自己写的话');
    assert.equal((await page.evaluate(()=>window.docdb)).treebook.root.children[0].body,'我自己写的话');
    assert.deepEqual(errors,[]);
    await context.close();
    const legacyContext=await browser.newContext({viewport:{width:390,height:844}}),legacyPage=await legacyContext.newPage();
    const legacy=T.fromPersonal({branches:[{id:'calm',title:'平静',keywords:'清醒,正常,放松'},{id:'angry',title:'生气',keywords:'愤怒,烦躁,火大,恼火'}]});legacy.children[0].body='按自己的节奏来。\n\n想清楚眼前最重要的一件事，然后去做。';legacy.children[1].body='我自己写的话';
    await legacyPage.addInitScript(root=>{window.docdb={treebook:{version:4,root,customized:true}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},legacy);
    await legacyPage.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    const stored=await legacyPage.evaluate(()=>window.docdb.treebook.root.children);assert.equal(stored[0].body,'我自己写的话');assert.equal(stored.some(n=>n.id==='branch-calm'),false);
    await legacyContext.close();
    console.log('PASS: 首页球位置、顶部字体、返回动效、单情绪页、连续为什么提交、自定义文字');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
