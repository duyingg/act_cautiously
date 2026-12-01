const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const ids=['angry','anxious','excited','tired','irritable','afraid','low','downfall'];
  const skinCases=[
    ['night-voyage','night-orb-art','night-orb','night-tide-drift','night-burst-layer','night-burst-whorl',1],
    ['paper-lantern','paper-orb-art','paper-orb-art','paper-fold-breathe','paper-burst-layer','paper-burst-piece',8],
    ['night-window','nw-orb-art','nw-orb','nw-float','nw-burst-layer','nw-burst-shard',6],
    ['tea-garden','tea-orb-art','tea-orb','tea-cup-breathe','tea-burst-layer','tea-burst-vapor',1],
    ['flower-path','flower-orb-art','flower-orb','flower-idle','flower-burst-layer','flower-burst-petal',8],
    ['stellar-core','sc-orb-art','sc-orb','sc-hover','sc-burst-layer','sc-burst-core',1],
    ['clear-reef','reef-orb-art','reef-orb','reef-sway','reef-burst-layer','reef-burst-bubble',12],
  ];
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    assert.deepEqual(M.initial().branches.map(node=>node.id),ids);
    assert.deepEqual(M.initial().branches.map(node=>node.title),['生气','焦虑','兴奋','疲惫','烦躁','害怕','低落','堕落']);
    for(const [skin,art,idleTarget,idle,layer,burstPart,burstCount] of skinCases){
      const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
      const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(({root,skin})=>{window.docdb={treebook:{version:4,root,customized:false},preferences:{skin:{id:skin}}};window.Native={read:()=>JSON.stringify(window.docdb),write:value=>(window.docdb=JSON.parse(value),true),close:()=>{}};},{root:T.fromPersonal(M.initial()),skin});
      await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      assert.equal((await page.evaluate(()=>window.docdb.treebook.root.children)).length,8);
      assert.equal(await page.locator(`.${art}[aria-hidden=true]`).count(),1);
      assert.equal(await page.locator('.night-orb-mark,.paper-orb-mark,.nw-orb-mark,.tea-orb-mark').count(),0);
      const appearances=[],colors={};
      for(const id of ids){
        assert.equal(await page.locator('body').getAttribute('data-orb-variant'),id);
        const appearance=await page.locator(`.${art}`).evaluate(el=>{const style=getComputedStyle(el);return [style.transform,style.rotate,style.scale,style.translate].join('|')});
        appearances.push(appearance);
        assert.equal(await page.locator(`.${idleTarget}`).evaluate(el=>getComputedStyle(el).animationName),idle,`${skin}: ${id} idle`);
        colors[id]=await page.locator('body').getAttribute('data-emotion');
        await page.keyboard.press('ArrowRight');
      }
      assert.equal(new Set(appearances).size,8,`${skin}: each variant needs a stable art orientation`);
      assert.equal(colors.angry,colors.irritable,`${skin}: shape and color must be independent`);
      assert.equal(await page.locator('body').getAttribute('data-orb-variant'),'angry');
      for(const id of ['angry','anxious','tired']){
        while(await page.locator('body').getAttribute('data-orb-variant')!==id)await page.keyboard.press('ArrowRight');
        await page.locator('.emotion-orb').click({force:true});
        assert.equal(await page.locator(`.${layer} .${burstPart}`).count(),burstCount);
        assert.equal(await page.locator(`.${layer}`).getAttribute('data-transition'),null);
        await page.waitForSelector('.state-name h1');
        assert.equal(await page.locator('body').getAttribute('data-orb-variant'),id);
        await page.locator('[data-action=back]').click();
        await page.waitForTimeout(980);
        assert.equal(await page.locator(`.${layer}`).count(),0);
      }
      assert.deepEqual(errors,[]);
      await context.close();
    }
    const old=T.fromPersonal({branches:[
      {id:'calm',title:'平静',keywords:'清醒,正常,放松'},
      {id:'angry',title:'生气',keywords:'愤怒,烦躁,火大,恼火'},
      {id:'wronged',title:'委屈',keywords:'受气,被误解,不公平',advice:'我自己写的话'},
      {id:'own-state',title:'我的自建状态',keywords:'',private:false}
    ]});
    const context=await browser.newContext();const page=await context.newPage();
    await page.addInitScript(root=>{window.docdb={treebook:{version:4,builtInSetVersion:1,root,customized:true}};window.Native={read:()=>JSON.stringify(window.docdb),write:value=>(window.docdb=JSON.parse(value),true),close:()=>{}};},old);
    await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
    const migrated=await page.evaluate(()=>window.docdb.treebook);
    assert.equal(migrated.builtInSetVersion,2);
    assert.deepEqual(migrated.root.children.slice(0,8).map(node=>node.id),ids.map(id=>'branch-'+id));
    assert.equal(migrated.root.children.some(node=>node.id==='branch-calm'),false);
    assert.equal(migrated.root.children.find(node=>node.id==='branch-angry').keywords,'愤怒,火大,恼火');
    assert.equal(migrated.root.children.find(node=>node.id==='branch-wronged').body,'我自己写的话');
    assert.ok(migrated.root.children.some(node=>node.id==='branch-own-state'));
    for(let i=0;i<8;i++)await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('.emotion-orb-label').innerText(),'委屈');
    assert.equal(await page.locator('body').getAttribute('data-orb-variant'),null);
    await context.close();
    console.log('PASS: 八种默认情绪、七款美术素材固定取向与统一转场、旧数据安全迁移');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exit(1)});
