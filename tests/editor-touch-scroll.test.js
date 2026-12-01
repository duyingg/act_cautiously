const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    for(const skin of ['night-voyage','paper-lantern','ink-night','moss-stone','cloud-rest','night-window','tea-garden','flower-path','stellar-core','clear-reef']){
      const context=await browser.newContext({viewport:{width:320,height:620},hasTouch:true,isMobile:true});
      const page=await context.newPage(),root=T.fromPersonal(M.initial());
      for(let i=0;i<13;i++)root.children.push({...T.copy(root.children[0]),id:'custom-'+i,title:'自定义状态'+i});
      await page.addInitScript(({root,skin})=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id:skin}}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},{root,skin});
      await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      await page.locator('[data-action=edit]').click();
      assert.ok(await page.evaluate(()=>document.scrollingElement.scrollHeight>innerHeight+150));
      assert.deepEqual(await page.evaluate(()=>['.shell[data-page=editor]','.tree-editor','.tree-browser'].map(selector=>getComputedStyle(document.querySelector(selector)).overflowY)),['visible','visible','visible']);
      const target=page.locator('.tree-name').nth(8),box=await target.boundingBox();
      const x=box.x+box.width/2,y=box.y+box.height/2;
      assert.ok(y>180&&y<620);
      const cdp=await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let dy=35;dy<=245;dy+=35){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-dy}]});await page.waitForTimeout(25)}
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForTimeout(180);
      assert.ok(await page.evaluate(()=>scrollY>50),`${skin}: dragging a state button should scroll the editor`);
      assert.equal(await page.locator('.tree-browser').evaluate(e=>e.scrollTop),0);
      assert.equal(await page.locator('.tree-edit-row').count(),21);
      await page.evaluate(()=>scrollTo(0,0));
      await page.locator('[data-action=tree-select][data-id=branch-angry]').click();
      assert.equal(await page.locator('#edit-title').inputValue(),'生气');
      await context.close();
    }
    console.log('PASS: 十款皮肤中从状态按钮上滑动可滚动编辑列表，且不会误选状态');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});

