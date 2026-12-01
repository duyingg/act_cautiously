const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    const root=T.fromPersonal(M.initial()),out=path.resolve(__dirname,'../build/qa-new-art-skins');fs.mkdirSync(out,{recursive:true});
    for(const skin of [
      {id:'night-window',name:'夜窗',prefix:'night-window-',theme:'nw',emotion:'ember',second:'amber',background:'night-window.svg',art:'star-prism.svg',animation:'nw-float',pieces:'.nw-burst-shard',count:6},
      {id:'tea-garden',name:'茶庭',prefix:'tea-garden-',theme:'tea',emotion:'clay',second:'light',background:'tea-garden.png',art:'matcha-bowl.png',animation:'tea-cup-breathe',pieces:'.tea-burst-vapor',count:1}
    ]){
      const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.addInitScript(({root,id})=>{window.docdb={treebook:{version:4,root,customized:true},preferences:{skin:{id}}};window.imageKeys=[];window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),readThemeImage:key=>(window.imageKeys.push(key),''),close:()=>{}};},{root,id:skin.id});
      await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      assert.equal(await page.locator('body').getAttribute('data-emotion'),skin.emotion);
      assert.equal(await page.locator(`.${skin.theme}-orb`).count(),1);
      assert.equal(await page.locator(`.${skin.theme}-orb`).evaluate(e=>getComputedStyle(e).animationName),skin.animation);
      assert.ok((await page.locator('body').evaluate(e=>getComputedStyle(e).backgroundImage)).includes(skin.background));
      assert.ok((await page.locator(`.${skin.theme}-orb-art`).evaluate(e=>getComputedStyle(e).backgroundImage)).includes(skin.art));
      assert.ok(await page.evaluate(prefix=>imageKeys.includes(prefix+'shared')&&imageKeys.includes(prefix+'emotion-branch-angry'),skin.prefix));
      await page.screenshot({path:path.join(out,skin.id+'-home.png'),animations:'disabled'});
      await page.keyboard.press('ArrowRight');assert.equal(await page.locator('body').getAttribute('data-emotion'),skin.second);
      await page.keyboard.press('ArrowLeft');
      await page.locator('[data-action=settings]').click();
      assert.equal(await page.locator('#skin-choice').inputValue(),skin.id);
      assert.deepEqual(await page.locator('#skin-choice option').allTextContents(),['夜航','纸灯','墨夜','苔石','云栖','夜窗','茶庭','花径','星核','澄礁']);
      assert.ok((await page.locator('.skin-description').first().innerText()).includes(skin.name));
      await page.screenshot({path:path.join(out,skin.id+'-settings.png'),animations:'disabled'});
      await page.locator('[data-action=settings-close]').click();
      await page.locator(`.${skin.theme}-orb`).click({force:true});
      assert.equal(await page.locator(skin.pieces).count(),skin.count);
      if(skin.id==='tea-garden')assert.equal(await page.locator('.tea-burst-drop,.tea-burst-piece').count(),0);
      await page.waitForSelector('.state-name h1');
      assert.equal((await page.evaluate(()=>window.docdb.review.sessions)).length,1);
      assert.ok(await page.locator('.why-panel').isVisible());
      await page.screenshot({path:path.join(out,skin.id+'-state.png'),animations:'disabled'});
      await page.locator('[data-action=back]').click();await page.waitForTimeout(1000);
      assert.equal(await page.locator(skin.pieces).count(),0);
      assert.deepEqual(errors,[]);
      await context.close();
      const reduced=await browser.newContext({viewport:{width:320,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
      const narrow=await reduced.newPage();
      await narrow.addInitScript(({root,id})=>{window.Native={read:()=>JSON.stringify({treebook:{version:4,root,customized:true},preferences:{skin:{id}}}),write:()=>true,close:()=>{}};},{root,id:skin.id});
      await narrow.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      assert.ok(await narrow.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),skin.id+' horizontal overflow');
      await narrow.screenshot({path:path.join(out,skin.id+'-home-320.png'),animations:'disabled'});
      await narrow.locator(`.${skin.theme}-orb`).click({force:true});await narrow.waitForSelector('.state-name h1');
      assert.equal(await narrow.locator(skin.pieces).count(),0);
      await reduced.close();
    }
    console.log('PASS: 夜窗与茶庭资源、情绪色组、设置、破碎脚本、单次进入和窄屏减少动态效果');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});

