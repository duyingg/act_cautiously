const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const cases=[
    {id:'flower-path',name:'花径',className:'flower',emotion:'rose',second:'sky',background:'wildflower-path.png',art:'meadow-orb.png',layer:'flower-burst-layer',parts:'.flower-burst-petal',count:8},
    {id:'stellar-core',name:'星核',className:'sc',emotion:'magenta',second:'cyan',background:'orbital-observatory.png',art:'plasma-core.png',layer:'sc-burst-layer',parts:'.sc-burst-core',count:1},
    {id:'clear-reef',name:'澄礁',className:'reef',emotion:'coral',second:'lagoon',background:'sunlit-reef.png',art:'pearl-shell.png',layer:'reef-burst-layer',parts:'.reef-burst-bubble',count:12}
  ];
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const root=T.fromPersonal(M.initial()),out=path.resolve(__dirname,'../build/qa-three-new-skins');fs.mkdirSync(out,{recursive:true});
    for(const skin of cases){
      const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(({root,id})=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id}}};window.imageKeys=[];window.Native={read:()=>JSON.stringify(window.docdb),write:value=>(window.docdb=JSON.parse(value),true),readThemeImage:key=>(window.imageKeys.push(key),''),close:()=>{}};},{root,id:skin.id});
      await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      assert.equal(await page.locator('body').getAttribute('data-emotion'),skin.emotion);
      assert.equal(await page.locator('body').getAttribute('data-orb-variant'),'angry');
      assert.ok((await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundImage)).includes(skin.background));
      assert.ok((await page.locator(`.${skin.className}-orb-art`).evaluate(el=>getComputedStyle(el).backgroundImage)).includes(skin.art));
      assert.equal(await page.locator(`.${skin.className}-orb`).count(),1);
      assert.equal(await page.locator(`.${skin.className}-orb-label`).innerText(),'生气');
      assert.ok(await page.evaluate(prefix=>imageKeys.includes(prefix+'shared')&&imageKeys.includes(prefix+'emotion-branch-angry'),skin.id+'-'));
      await page.screenshot({path:path.join(out,`${skin.id}-home.png`),animations:'disabled'});
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('body').getAttribute('data-emotion'),skin.second);
      await page.keyboard.press('ArrowLeft');
      await page.locator('[data-action=settings]').click();
      assert.equal(await page.locator('#skin-choice').inputValue(),skin.id);
      assert.equal(await page.locator('#skin-choice option').count(),10);
      assert.ok((await page.locator('.skin-description').first().innerText()).includes(skin.name));
      await page.screenshot({path:path.join(out,`${skin.id}-settings.png`),animations:'disabled'});
      await page.locator('[data-action=settings-close]').click();
      await page.locator(`.${skin.className}-orb`).click({force:true});
      assert.equal(await page.locator(`.${skin.layer} ${skin.parts}`).count(),skin.count);
      await page.waitForSelector('.state-name h1');
      assert.ok(await page.locator('.why-panel').isVisible());
      assert.equal((await page.evaluate(()=>window.docdb.review.sessions)).length,1);
      await page.screenshot({path:path.join(out,`${skin.id}-state.png`),animations:'disabled'});
      await page.locator('[data-action=back]').click();await page.waitForTimeout(1000);
      assert.equal(await page.locator(`.${skin.layer}`).count(),0);
      assert.deepEqual(errors,[]);
      await context.close();
      const reduced=await browser.newContext({viewport:{width:320,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      const narrow=await reduced.newPage();
      await narrow.addInitScript(({root,id})=>{window.Native={read:()=>JSON.stringify({treebook:{version:4,root,customized:true},preferences:{skin:{id}}}),write:()=>true,close:()=>{}};},{root,id:skin.id});
      await narrow.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${skin.id}: horizontal overflow`);
      await narrow.screenshot({path:path.join(out,`${skin.id}-home-320.png`),animations:'disabled'});
      await narrow.locator(`.${skin.className}-orb`).click({force:true});await narrow.waitForSelector('.state-name h1');
      assert.equal(await narrow.locator(`.${skin.layer}`).count(),0);
      await reduced.close();
    }
    console.log('PASS: 花径、星核、澄礁素材、配色、设置、点击转场、单次进入及窄屏减少动态效果');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1)});
