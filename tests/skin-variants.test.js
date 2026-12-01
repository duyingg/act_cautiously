const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const variants=['angry','anxious','excited','tired','irritable','afraid','low','downfall'];
const labels=['生气','焦虑','兴奋','疲惫','烦躁','害怕','低落','堕落'];
const skins=[
  {dir:'夜航',root:'skin-night-voyage',global:'NightVoyageSkin',art:'night-orb-art',expected:['night-burst-whorl',...Array(16).fill('night-burst-spray')]},
  {dir:'纸灯',root:'skin-paper-lantern',global:'PaperLanternSkin',art:'paper-orb-art',expected:['paper-burst-flash','paper-burst-halo',...Array(8).fill('paper-burst-piece')]},
  {dir:'夜窗',root:'skin-night-window',global:'NightWindowSkin',art:'nw-orb-art',expected:['nw-burst-seam',...Array(6).fill('nw-burst-shard')]},
  {dir:'茶庭',root:'skin-tea-garden',global:'TeaGardenSkin',art:'tea-orb-art',expected:['tea-burst-vapor']},
  {dir:'花径',root:'skin-flower-path',global:'FlowerPathSkin',art:'flower-orb-art',expected:['flower-burst-glow',...Array(8).fill('flower-burst-petal')]},
  {dir:'星核',root:'skin-stellar-core',global:'StellarCoreSkin',art:'sc-orb-art',expected:['sc-burst-core','sc-burst-pulse','sc-burst-flare']},
  {dir:'澄礁',root:'skin-clear-reef',global:'ClearReefSkin',art:'reef-orb-art',expected:['reef-burst-shell','reef-burst-ring',...Array(12).fill('reef-burst-bubble')]}
];

function element(){
  const names=new Set();
  return {dataset:{},style:{setProperty(){}},children:[],classList:{add:name=>names.add(name),remove:name=>names.delete(name),contains:name=>names.has(name)},setAttribute(){},append(child){this.children.push(child)},remove(){this.removed=true}};
}

(async()=>{
  for(const skin of skins){
    const base=path.resolve(__dirname,'../design/skin-work',skin.dir);
    const css=fs.readFileSync(path.join(base,'skin.css'),'utf8');
    const html=fs.readFileSync(path.join(base,'preview/index.html'),'utf8');
    const script=fs.readFileSync(path.join(base,'skin.js'),'utf8');
    assert.ok(!css.includes('-orb-mark'),`${skin.dir}: overlay decoration remains in CSS`);
    assert.ok(!html.includes('-orb-mark'),`${skin.dir}: overlay decoration remains in preview`);
    assert.ok(!script.includes('orbVariant'),`${skin.dir}: click motion must not branch by emotion`);
    assert.ok(new RegExp(`\\.${skin.art}\\s*\\{[^}]*\\b(?:transform|rotate)\\s*:`).test(css),`${skin.dir}: missing static art perturbation`);
    for(const variant of variants){
      assert.ok(css.includes(`data-orb-variant=${variant}`),`${skin.dir}: missing CSS for ${variant}`);
      assert.ok(html.includes(`data-variant="${variant}"`),`${skin.dir}: missing preview for ${variant}`);
    }
    const variantRules=[...css.matchAll(/\[data-orb-variant=[a-z]+\]\s*\{([^}]*)\}/g)].map(match=>match[1]);
    assert.equal(variantRules.length,8,`${skin.dir}: expected eight appearance rules`);
    assert.equal(new Set(variantRules).size,8,`${skin.dir}: appearance rules must be distinct`);
    assert.ok(variantRules.every(rule=>!/(animation|transition)\s*:/.test(rule)),`${skin.dir}: a variant changes motion`);
    for(const asset of [...css.matchAll(/url\("\.\/assets\/([^"]+)"\)/g)].map(match=>match[1])){
      assert.ok(fs.existsSync(path.join(base,'assets',asset)),`${skin.dir}: missing asset ${asset}`);
    }
    assert.equal((html.match(/data-variant="/g)||[]).length,8,`${skin.dir}: preview must expose exactly 8 variants`);
    const previewVariants=[...html.matchAll(/data-variant="([a-z]+)"[^>]*>([^<]+)<\/button>/g)].map(match=>[match[1],match[2]]);
    assert.deepEqual(previewVariants,variants.map((variant,i)=>[variant,labels[i]]),`${skin.dir}: preview uses the wrong eight emotions`);
    assert.ok(html.includes('data-orb-variant="angry"'),`${skin.dir}: preview must start on a delivered emotion`);
    for(const variant of variants){
      const timers=[],body=element(),document={body,createElement:()=>element()};
      const global={matchMedia:()=>({matches:false}),setTimeout:(fn,delay)=>{timers.push({fn,delay})}};
      vm.runInNewContext(script,{window:global,document,getComputedStyle:()=>({getPropertyValue:()=>''})},{filename:`${skin.dir}/skin.js`});
      const orb=element();orb.getBoundingClientRect=()=>({left:20,top:30,width:260,height:260});
      orb.closest=()=>({dataset:{orbVariant:variant}});orb.parentElement=element();
      let called=0;
      const result=global[skin.global].playBurst(orb,()=>{called++});
      assert.equal(body.children.length,1,`${skin.dir}/${variant}: no transition layer`);
      assert.deepEqual(body.children[0].children.map(child=>child.className),skin.expected,`${skin.dir}/${variant}: transition differs within skin`);
      assert.equal(called,0,`${skin.dir}/${variant}: navigation ran early`);
      timers.sort((a,b)=>a.delay-b.delay).forEach(timer=>timer.fn());
      assert.equal(await result,true);
      assert.equal(called,1,`${skin.dir}/${variant}: navigation must run once`);
      assert.equal(body.children[0].removed,true,`${skin.dir}/${variant}: transition layer not cleaned`);
      assert.equal(orb.classList.contains('is-breaking')||orb.classList.contains('is-bursting'),false,`${skin.dir}/${variant}: orb remains busy`);
    }
    const body=element(),document={body,createElement:()=>element()};
    const global={matchMedia:()=>({matches:true}),setTimeout:()=>{throw Error('reduced motion should skip timers')}};
    vm.runInNewContext(script,{window:global,document,getComputedStyle:()=>({getPropertyValue:()=>''})});
    const orb=element();orb.getBoundingClientRect=()=>({left:0,top:0,width:260,height:260});orb.closest=()=>({dataset:{orbVariant:'anxious'}});orb.parentElement=element();
    let called=0;assert.equal(await global[skin.global].playBurst(orb,()=>{called++}),true);
    assert.equal(called,1);assert.equal(body.children.length,0);
  }
  process.stdout.write('7 skins × 8 static appearances: one transition per skin, callback, cleanup, reduced motion OK\n');
})().catch(error=>{console.error(error);process.exitCode=1});
