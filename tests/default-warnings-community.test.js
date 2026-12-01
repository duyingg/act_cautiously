const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

const warningText=[
  '尽量发泄出来，闷着反倒会酿成大问题，但尽量不要对着亲人。',
  '放轻松，不需要把事情做到最好，只需要发挥出原本的水平，就足够了。',
  '乐极生悲，越是兴奋，越容易因为因此而酿成大祸。',
  '歇一歇吧，或者做一些机械、重复的事情，比如说整理相册。',
  '既然闲不下来，那不妨做一次大扫除，或者有氧锻炼如何？',
  '听一些自己常听的音乐，找朋友聊聊天，总之一定要让自己干点什么。',
  '人在陷入低谷的时候，常会陷入报复性行为，但这往往并不是刚需。',
  '能沦落到堕落这一环节，一定是哪个环节出现了差错。多问问自己的心，究竟是发生了什么。'
];

(async()=>{
  assert.deepEqual(M.initial().branches.map(branch=>branch.warning),warningText);
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const root=T.fromPersonal(M.initial());
    root.children.forEach(node=>{node.warning='';});
    root.children[2].warning='我自己写的警示词';
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(root=>{window.docdb={treebook:{version:4,root,customized:true,builtInSetVersion:2}};window.Native={read:()=>JSON.stringify(window.docdb),write:value=>(window.docdb=JSON.parse(value),true),close:()=>{}};},root);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    const migrated=await page.evaluate(()=>window.docdb.treebook);
    assert.equal(migrated.defaultWarningVersion,1);
    assert.deepEqual(migrated.root.children.map(node=>node.warning),warningText.map((text,i)=>i===2?'我自己写的警示词':text));
    await page.locator('.emotion-orb').click({force:true});
    await page.waitForSelector('.state-name h1');
    assert.equal(await page.locator('.warning .words').innerText(),warningText[0]);
    await page.locator('[data-action=back]').click();
    const cdp=await context.newCDPSession(page);
    const swipe=async(x1,y1,x2,y2)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x1,y:y1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x2,y:y2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});};
    await swipe(190,180,190,380);
    assert.equal(await page.locator('.shell[data-page=search]').count(),1);
    await swipe(190,570,190,340);
    assert.equal(await page.locator('.shell[data-page=node]').count(),1);
    await swipe(190,560,190,300);
    assert.equal(await page.locator('.shell[data-page=review]').count(),1);
    await swipe(320,190,70,190);
    assert.equal(await page.locator('.shell[data-page=community]').count(),1);
    assert.equal(await page.locator('.community-empty').innerText(),'社区内容暂未开放。');
    assert.equal(await page.locator('.community-own').innerText(),warningText[0]);
    assert.equal(await page.locator('.community-panel button').isDisabled(),true);
    await page.locator('#community-emotion').selectOption('branch-excited');
    assert.equal(await page.locator('.community-own').innerText(),'我自己写的警示词');
    const out=path.resolve(__dirname,'../build/qa-community');fs.mkdirSync(out,{recursive:true});
    await page.screenshot({path:path.join(out,'community.png'),animations:'disabled'});
    await swipe(70,280,320,280);
    assert.equal(await page.locator('.shell[data-page=review]').count(),1);
    await swipe(190,170,190,390);
    assert.equal(await page.locator('.shell[data-page=node]').count(),1);
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS: 默认警示词升级、用户文字保留、搜索和复盘反向滑动、社区占位页与返回');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1)});
