const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const T=require('../assets/tree.js'),M=require('../assets/engine.js');

(async()=>{
  const browser=await chromium.launch({executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',headless:true});
  try{
    for(const skin of ['night-voyage','flower-path']){
      const context=await browser.newContext({viewport:{width:390,height:844}});
      const page=await context.newPage(),root=T.fromPersonal(M.initial());
      root.children[0].private=true;
      await page.addInitScript(({root,skin})=>{window.docdb={treebook:{version:4,root,customized:true,builtInSetVersion:2,defaultWarningVersion:1},preferences:{skin:{id:skin}}};window.Native={read:()=>JSON.stringify(window.docdb),write:v=>(window.docdb=JSON.parse(v),true),close:()=>{}};},{root,skin});
      await page.goto(pathToFileURL(path.resolve(__dirname,'../assets/index.html')).href);
      await page.locator('[data-action=edit]').click();
      const hidden=page.locator('[data-action=tree-select][data-id=branch-angry]');
      assert.match(await hidden.innerText(),/私密/);
      await hidden.click();
      assert.equal(await page.locator('#edit-title').inputValue(),'生气',`${skin}: hidden state opens in editor`);
      assert.equal(await page.locator('#edit-private').isChecked(),true);
      await page.locator('#edit-body').fill('修改后的自写文字');
      await page.locator('[data-action=finish-edit]').click();
      assert.equal(await page.locator('.tree-browser').count(),1,`${skin}: returns to editor list`);
      await hidden.click();
      assert.equal(await page.locator('#edit-body').inputValue(),'修改后的自写文字');
      await page.locator('[data-action=finish-edit]').click();
      await page.locator('[data-action=tree-select][data-id=branch-anxious]').click();
      await page.locator('.more-fields summary').click();
      await page.locator('#edit-private').check();
      await page.locator('[data-action=finish-edit]').click();
      assert.equal(await page.locator('.tree-browser').count(),1,`${skin}: newly hidden state returns to list`);
      await page.locator('[data-action=tree-select][data-id=branch-anxious]').click();
      assert.equal(await page.locator('#edit-private').isChecked(),true);
      await page.locator('[data-action=finish-edit]').click();
      await page.locator('[data-action=finish-edit]').click();
      assert.equal(await page.locator('.emotion-orb').count()>0,true);
      assert.equal(await page.evaluate(()=>window.docdb.treebook.root.children[0].private),true);
      assert.equal(await page.evaluate(()=>window.docdb.treebook.root.children[1].private),true);
      await page.locator('[data-action=edit]').click();
      assert.equal(await page.locator('.tree-editor').evaluate(e=>getComputedStyle(e).borderTopWidth),'0px');
      assert.equal(await page.locator('.tree-edit-row').first().evaluate(e=>getComputedStyle(e).boxShadow),'none');
      if(process.env.QA_SCREENSHOTS){const directory=path.resolve(__dirname,'../build/qa-ui-cleanup');fs.mkdirSync(directory,{recursive:true});await page.screenshot({path:path.join(directory,`${skin}-editor.png`)});}
      await context.close();
    }
    console.log('PASS: hidden emotions remain editable and nested editor frames are removed');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
