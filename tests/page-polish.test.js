const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    const root=T.fromPersonal({branches:M.initial().branches.slice(0,5)});root.children[1].body='我写的话';
    await page.addInitScript(root=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id:'qianting'}}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},root);
    const out=path.resolve(__dirname,'../build/qa-v1.3.9');fs.mkdirSync(out,{recursive:true});
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    const db=()=>page.evaluate(()=>window.docdb);
    assert.equal((await db()).treebook.root.children.length,8);
    assert.equal((await db()).treebook.root.children[1].body,'我写的话');
    const orb=await page.locator('.emotion-orb').boundingBox(),title=await page.locator('.emotion-orb-label').boundingBox();
    assert.ok(orb.width>=270&&orb.width<=360);assert.ok(Math.abs(orb.x+orb.width/2-(title.x+title.width/2))<2);assert.ok(Math.abs(orb.y+orb.height/2-(title.y+title.height/2))<3);
    await page.screenshot({path:path.join(out,'home.png'),animations:'disabled'});
    await page.locator('.emotion-orb').click({force:true});await page.waitForSelector('.state-name h1');
    const heading=await page.locator('.state-name h1').boundingBox();assert.ok(heading.y<105);
    const stateBack=await page.locator('.header .back').boundingBox();assert.ok(stateBack.x<16);
    assert.equal(await page.locator('.header').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');
    await page.locator('#why-input').fill('开心');await page.locator('#why-form button').click();assert.equal(await page.locator('.why-question').innerText(),'你为什么开心');
    await page.locator('#why-input').fill('学习');await page.locator('#why-form button').click();assert.equal(await page.locator('.why-question').innerText(),'你为什么想要学习');
    await page.screenshot({path:path.join(out,'state.png'),animations:'disabled'});
    await page.evaluate(()=>window.appBack());
    await page.locator('[data-action=edit]').click();assert.equal(await page.locator('.tree-edit-row').count(),8);
    const a=await page.locator('.tree-edit-row').nth(0).boundingBox(),b=await page.locator('.tree-edit-row').nth(1).boundingBox();assert.ok(Math.abs(a.y-b.y)<3&&b.x>a.x);
    await page.locator('[data-action=tree-select][data-id=branch-angry]').click();assert.equal(await page.locator('#edit-title').inputValue(),'生气');
    assert.ok(await page.evaluate(()=>document.scrollingElement.scrollHeight>innerHeight));
    await page.screenshot({path:path.join(out,'single-editor.png'),animations:'disabled'});
    const scrollCdp=await context.newCDPSession(page);
    await scrollCdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:355,y:690}]});
    for(let y=620;y>=220;y-=70){await scrollCdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:355,y}]});await page.waitForTimeout(25)}
    await scrollCdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.waitForTimeout(180);assert.ok(await page.evaluate(()=>scrollY>0));
    await page.evaluate(()=>scrollTo(0,0));
    await page.locator('[data-action=cancel-edit]').click();assert.equal(await page.locator('.tree-edit-row').count(),8);
    const editBack=await page.locator('.edit-header .back').boundingBox();assert.ok(editBack.x<16);
    await page.screenshot({path:path.join(out,'editor.png'),animations:'disabled'});
    await page.locator('[data-action=cancel-edit]').click();
    await page.evaluate(()=>{const e=new TouchEvent('touchstart',{touches:[new Touch({identifier:1,target:document.body,clientX:160,clientY:200})],bubbles:true});document.body.dispatchEvent(e);});
    await page.evaluate(()=>{document.querySelector('.home-stage').dispatchEvent(new TouchEvent('touchend',{changedTouches:[new Touch({identifier:1,target:document.body,clientX:160,clientY:380})],bubbles:true}));});
    await page.waitForSelector('#search');
    const searchText=await page.locator('.shell').innerText();assert.ok(!searchText.includes('收起搜索')&&!searchText.includes('在整棵树中查找')&&!searchText.includes('也可以写一句当前的感受'));
    assert.equal(await page.locator('.search-header [data-action=edit]').count(),1);
    await page.screenshot({path:path.join(out,'search.png'),animations:'disabled'});
    await page.locator('[data-action=close-search]').click();await page.locator('[data-action=settings]').click();
    assert.equal(await page.locator('#swipe-effect').count(),1);assert.equal(await page.locator('#handedness').count(),1);
    const normal=await page.locator('.text-preview').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));
    await page.locator('#text-size').selectOption('large');const large=await page.locator('.text-preview').evaluate(e=>parseFloat(getComputedStyle(e).fontSize));assert.ok(large>normal);
    await page.locator('#swipe-effect').selectOption('fade');assert.equal(await page.locator('body').getAttribute('data-swipe-effect'),'fade');
    await page.locator('#handedness').selectOption('left');assert.equal(await page.locator('body').getAttribute('data-handedness'),'left');
    const settingsBack=await page.locator('.settings-header .back').boundingBox();assert.ok(settingsBack.x<16);
    await page.screenshot({path:path.join(out,'settings.png'),animations:'disabled'});
    await page.evaluate(root=>window.onImportResult(JSON.stringify({treebook:{version:4,root,customized:true}})),root);
    await page.locator('[data-action=modal-confirm]').click();assert.equal((await db()).treebook.root.children.length,8);
    assert.equal((await db()).treebook.root.children[1].body,'我写的话');
    const toolsBox=await page.locator('.home-tools').boundingBox(),brandBox=await page.locator('.home-brand').boundingBox();assert.ok(toolsBox.x<brandBox.x);
    const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:320,y:420}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y:420}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal(await page.locator('.paper-orb-wrap').evaluate(e=>getComputedStyle(e).animationName),'paper-swipe-fade');
    assert.deepEqual(errors,[]);await context.close();console.log('PASS: 8 情绪补全、布局、搜索、编辑返回、设置预览及左右手模式');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});

