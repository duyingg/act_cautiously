const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true}),page=await context.newPage();
    const root=T.fromPersonal(M.initial()),review={sessions:[{id:'s1',stateId:'branch-calm',title:'平静',time:Date.now(),result:null}],notes:[{id:'n1',text:'我写的复盘',time:Date.now()}]};
    await page.addInitScript(({root,review})=>{window.docdb={treebook:{version:4,root,customized:true},review};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},{root,review});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:500}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:290}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await page.locator('.shell[data-page=review]').count(),1);
    await page.locator('.review-actions [data-action=clear-review]').click();assert.equal(await page.locator('#dialog-title').innerText(),'清空复盘记录？');
    await page.locator('[data-action=modal-dismiss]').click();assert.equal((await page.evaluate(()=>window.docdb.review)).notes.length,1);
    await page.locator('.review-actions [data-action=clear-review]').click();await page.locator('[data-action=modal-confirm]').click();
    assert.equal(await page.locator('.shell[data-page=review]').count(),1);
    assert.deepEqual(await page.evaluate(()=>window.docdb.review),{sessions:[],notes:[]});
    assert.equal(await page.locator('.review-actions [data-action=clear-review]').isDisabled(),true);
    await context.close();console.log('PASS: 复盘页清空按钮、取消保护、确认后清空并留在复盘页');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
