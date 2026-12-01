(() => {
  'use strict';
  const VERSION='1.3.28',T=window.ShenxingTree,$=id=>document.getElementById(id),native=typeof Native!=='undefined';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid=()=>`node-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;
  const fields=n=>({id:n.id,title:n.title||'',body:n.body||'',warning:n.warning||'',keywords:n.keywords||'',private:!!n.private});
  let raw='{}',db={},book=null,loadError=null;
  try{raw=native?Native.read():localStorage.getItem('shenxing')||'{}';db=JSON.parse(raw);if(!db||typeof db!=='object'||Array.isArray(db))throw Error('本机数据格式不正确');book=db.treebook||{version:4,root:T.fromPersonal(db.personal||window.Shenxing.initial()),customized:!!db.personal?.customized};const error=T.validate(book.root);if(error)throw Error(error);}catch(e){loadError=e instanceof SyntaxError?'本机数据不是完整的 JSON':e.message;book=null;if(!db||typeof db!=='object'||Array.isArray(db))db={};}
  const legacyDefaultStates={calm:['平静','清醒,正常,放松'],wronged:['委屈','受气,被误解,不公平'],lonely:['孤独','寂寞,没人陪,被冷落'],shame:['羞愧','羞耻,丢脸,难为情'],guilt:['内疚','愧疚,后悔,自责'],confused:['困惑','迷茫,不确定,犹豫,拿不准'],jealous:['嫉妒','羡慕,比较,吃醋'],numb:['麻木','空白,没感觉,迟钝'],stressed:['压力大','压力,压迫,喘不过气,负担重'],longing:['思念','想念,怀念,挂念,想见'],resentful:['不甘','不服,不甘心,憋屈,咽不下这口气'],crying:['想哭','想流泪,忍不住哭,眼泪,难受'],lust:['色欲','性冲动,欲望,冲动想约,想发生关系'],greed:['贪婪','贪心,想要更多,不知足,上头想买']};
  function withDefaultEmotionSet(source){
    if(source.builtInSetVersion>=2)return source;
    const defaults=T.fromPersonal(window.Shenxing.initial()),children=source.root.children||[];
    const byId=new Map(children.map(node=>[node.id,node]));
    const standard=defaults.children.map(node=>{
      const old=byId.get(node.id);if(!old)return node;
      if(node.id==='branch-angry'&&old.keywords==='愤怒,烦躁,火大,恼火')return {...old,keywords:node.keywords};
      return old;
    });
    const added=new Set(standard.map(node=>node.id));
    const extra=children.filter(node=>{
      if(added.has(node.id))return false;
      const id=node.id.startsWith('branch-')?node.id.slice(7):'',preset=legacyDefaultStates[id];
      return !preset||node.title!==preset[0]||node.keywords!==preset[1]||node.body||node.warning||node.private||(node.children||[]).length;
    });
    return {...source,builtInSetVersion:2,root:{...source.root,children:[...standard,...extra]}};
  }
  function withDefaultWarnings(source){
    if(source.defaultWarningVersion>=1)return source;
    const defaults=T.fromPersonal(window.Shenxing.initial()).children;
    const warnings=new Map(defaults.map(node=>[node.id,node.warning]));
    const children=source.root.children.map(node=>warnings.has(node.id)&&!node.warning?{...node,warning:warnings.get(node.id)}:node);
    return {...source,defaultWarningVersion:1,root:{...source.root,children}};
  }
  function completeEmotionSet(){if(!book||book.builtInSetVersion>=2)return;const cleaned=T.removeLegacyPresets(book.root),updated=withDefaultEmotionSet({...book,root:cleaned.root}),next={...db,treebook:updated};try{const value=JSON.stringify(next);if(native){if(!Native.write(value))return;}else localStorage.setItem('shenxing',value);db=next;book=updated;}catch(_){}}
  completeEmotionSet();
  let activeId=book?.root.id||'root',rootSelectionId=book?.root.children.find(n=>!n.private)?.id||null,access=new Set(),view=loadError?'recovery':'node',query='',searchOrigin=null,editor=null,original=null,editParentId=null,editReturnId=null,modal=null;
  let skinSelectedMood=rootSelectionId,communityMoodId=rootSelectionId;const skinImageCache=new Map();
  let auxiliaryReturn='node',editorListReturn=false;
  let toastTimer,draftTimer,modalFocus=null,lastDraftFailure=0,pendingTransition=null,pendingDirection=1,pendingGesture=null,renderingGesture=null,enteringRoot=false;
  function moodForTitle(title){return /烦躁|焦躁|心烦/.test(title)?'irritable':/生气|愤怒|火大/.test(title)?'angry':/焦虑|慌乱/.test(title)?'anxious':/兴奋|开心/.test(title)?'excited':/疲惫|困倦/.test(title)?'tired':/低落|沮丧/.test(title)?'low':/害怕|恐惧/.test(title)?'afraid':/委屈|受气/.test(title)?'wronged':/孤独|寂寞/.test(title)?'lonely':/羞愧|羞耻/.test(title)?'shame':/内疚|愧疚/.test(title)?'guilt':/困惑|迷茫|犹豫/.test(title)?'confused':/嫉妒|羡慕/.test(title)?'jealous':/麻木|空白/.test(title)?'numb':/压力大|压力|压迫/.test(title)?'stressed':/思念|想念|怀念|挂念/.test(title)?'longing':/不甘|不服|憋屈/.test(title)?'resentful':/想哭|想流泪|眼泪/.test(title)?'crying':/色欲|性冲动|欲望/.test(title)?'lust':/贪婪|贪心|不知足/.test(title)?'greed':/堕落|自暴自弃|摆烂|失控/.test(title)?'downfall':'calm';}
  const builtInMoods=new Set('calm angry anxious excited tired irritable low afraid wronged lonely shame guilt confused jealous numb stressed longing resentful crying lust greed downfall'.split(' '));
  function moodForNode(node){const id=node?.id?.startsWith('branch-')?node.id.slice(7):'';return builtInMoods.has(id)?id:moodForTitle(node?.title||'');}
  const orbVariants=new Set(['angry','anxious','excited','tired','irritable','afraid','low','downfall']);
  function orbVariantForNode(node){const id=node?.id?.startsWith('branch-')?node.id.slice(7):'';return orbVariants.has(id)?id:null;}
  function skinPreferences(){return db.preferences?.skin||{};}
  const SKINS={
    'night-voyage':{label:'夜航',prefix:'night-',tuningKey:'nightTuning',burstKey:'nightBurst',burstLabel:'潮涡旋拢',effect:'NightVoyageSkin',rgb:'#75d3d1'},
    'paper-lantern':{label:'纸灯',prefix:'paper-',tuningKey:'paperTuning',burstKey:'paperBurst',burstLabel:'纸叶舒展',effect:'PaperLanternSkin',rgb:'#b66c42'},
    'ink-night':{label:'墨夜',prefix:'ink-',tuningKey:'inkTuning',burstKey:'inkBurst',burstLabel:'月晕碎光',effect:'InkNightSkin',rgb:'#96aab4'},
    'moss-stone':{label:'苔石',prefix:'moss-',tuningKey:'mossTuning',burstKey:'mossBurst',burstLabel:'石屑散开',effect:'MossStoneSkin',rgb:'#557b65'},
    'cloud-rest':{label:'云栖',prefix:'cloud-',tuningKey:'cloudTuning',burstKey:'cloudBurst',burstLabel:'云片散开',effect:'CloudRestSkin',rgb:'#668d98'},
    'night-window':{label:'夜窗',prefix:'night-window-',tuningKey:'nightWindowTuning',burstKey:'nightWindowBurst',burstLabel:'晶片碎裂',effect:'NightWindowSkin',rgb:'#abc4dd'},
    'tea-garden':{label:'茶庭',prefix:'tea-garden-',tuningKey:'teaGardenTuning',burstKey:'teaGardenBurst',burstLabel:'茶香蒸散',effect:'TeaGardenSkin',rgb:'#4f7658'},
    'flower-path':{label:'花径',prefix:'flower-path-',tuningKey:'flowerPathTuning',burstKey:'flowerPathBurst',burstLabel:'花瓣飘散',effect:'FlowerPathSkin',rgb:'#526f57'},
    'stellar-core':{label:'星核',prefix:'stellar-core-',tuningKey:'stellarCoreTuning',burstKey:'stellarCoreBurst',burstLabel:'光核脉冲',effect:'StellarCoreSkin',rgb:'#68d5ee'},
    'clear-reef':{label:'澄礁',prefix:'clear-reef-',tuningKey:'clearReefTuning',burstKey:'clearReefBurst',burstLabel:'珠心涟漪',effect:'ClearReefSkin',rgb:'#317c86'}
  };
  const activeSkin=()=>skinPreferences().id==='qianting'?'paper-lantern':SKINS[skinPreferences().id]?skinPreferences().id:'night-voyage';
  const activeSkinConfig=()=>SKINS[activeSkin()];
  const skinImageKey=(kind,id='')=>activeSkinConfig().prefix+(kind==='shared'?'shared':`emotion-${id}`);
  function nightEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'warm':['tired','low','lonely','numb','crying'].includes(mood)?'low':['excited','jealous'].includes(mood)?'bright':['wronged','shame','guilt','longing'].includes(mood)?'violet':'calm';}
  function paperEmotion(mood){return ['tired','low','lonely','numb','crying'].includes(mood)?'blue':['anxious','afraid','confused','stressed'].includes(mood)?'cool':['longing','jealous'].includes(mood)?'violet':['angry','irritable','resentful','wronged','shame','guilt','downfall'].includes(mood)?'rose':'warm';}
  function inkEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'ember':['tired','low','lonely','numb','crying'].includes(mood)?'rain':['anxious','afraid','confused','stressed'].includes(mood)?'mist':['wronged','shame','guilt','longing','jealous'].includes(mood)?'violet':'still';}
  function mossEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'clay':['tired','low','lonely','numb','crying'].includes(mood)?'slate':['anxious','afraid','confused','stressed'].includes(mood)?'mist':['wronged','shame','guilt','longing','jealous'].includes(mood)?'plum':'fern';}
  function cloudEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'peach':['tired','low','lonely','numb','crying'].includes(mood)?'rain':['anxious','afraid','confused','stressed'].includes(mood)?'sage':['wronged','shame','guilt','longing','jealous'].includes(mood)?'lilac':'sky';}
  function nightWindowEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'ember':['tired','low','lonely','numb','crying'].includes(mood)?'rain':['anxious','afraid','confused','stressed'].includes(mood)?'amber':['wronged','shame','guilt','longing','jealous'].includes(mood)?'violet':'still';}
  function teaGardenEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'clay':['tired','low','lonely','numb','crying'].includes(mood)?'rain':['anxious','afraid','confused','stressed'].includes(mood)?'light':['wronged','shame','guilt','longing','jealous'].includes(mood)?'lilac':'leaf';}
  function flowerPathEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'rose':['tired','low','lonely','numb','crying'].includes(mood)?'dusk':['anxious','afraid','confused','stressed'].includes(mood)?'sky':['excited','jealous','longing'].includes(mood)?'sun':'meadow';}
  function stellarCoreEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'magenta':['tired','low','lonely','numb','crying'].includes(mood)?'violet':['anxious','afraid','confused','stressed'].includes(mood)?'cyan':['excited','jealous'].includes(mood)?'amber':'mint';}
  function clearReefEmotion(mood){return ['angry','irritable','resentful','greed','downfall','lust'].includes(mood)?'coral':['tired','low','lonely','numb','crying'].includes(mood)?'lilac':['anxious','afraid','confused','stressed'].includes(mood)?'lagoon':['excited','jealous'].includes(mood)?'sand':'reef';}
  function skinStorageKey(key){return 'shenxing-skin-'+key;}
  function readSkinImage(key){if(skinImageCache.has(key))return skinImageCache.get(key);let value='';try{value=native&&Native.readThemeImage?Native.readThemeImage(key):localStorage.getItem(skinStorageKey(key))||'';}catch(_){}skinImageCache.set(key,value||'');return value||'';}
  function activeEmotionNode(){if(view==='settings'&&skinSelectedMood)return T.find(book.root,skinSelectedMood);const p=path();return p.length>1?p[1]:T.find(book.root,rootSelectionId)||book.root.children.find(n=>!n.private);}
  const skinTuningKey=()=>activeSkinConfig().tuningKey;
  function currentTune(mood,id){return {...{brightness:100,contrast:100,saturation:100,hue:0,rgb:activeSkinConfig().rgb,opacity:0},...(skinPreferences()[skinTuningKey()]?.[id]||{})};}
  function rgba(hex,alpha){const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex||'');return m?`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},${alpha})`:'transparent';}
  function applySkin(){const moodNode=activeEmotionNode(),mood=moodForNode(moodNode),skin=skinPreferences(),tune=currentTune(mood,moodNode?.id),backdrop=$('skin-backdrop');document.body.dataset.skinMood=mood;document.body.style.setProperty('--skin-emotion-filter',`brightness(${Number(tune.brightness)/100}) contrast(${Number(tune.contrast)/100}) saturate(${Number(tune.saturation)/100}) hue-rotate(${Number(tune.hue)}deg)`);if(!backdrop)return;let key='';if(skin.mode==='unified'){if(readSkinImage(skinImageKey('shared')))key=skinImageKey('shared');}else{const specific=moodNode?skinImageKey('emotion',moodNode.id):'';if(specific&&readSkinImage(specific))key=specific;else if(readSkinImage(skinImageKey('shared')))key=skinImageKey('shared');}const image=key?readSkinImage(key):'';backdrop.style.backgroundImage=image?`url("${image}")`:'none';backdrop.dataset.imageKey=key||'default';backdrop.style.setProperty('--skin-rgb-overlay',rgba(tune.rgb,Number(tune.opacity)/100));backdrop.style.setProperty('--skin-brightness',Number(tune.brightness)/100);backdrop.style.setProperty('--skin-contrast',Number(tune.contrast)/100);backdrop.style.setProperty('--skin-saturation',Number(tune.saturation)/100);backdrop.style.setProperty('--skin-hue',`${Number(tune.hue)}deg`);}
  function storeSkinPreferences(skin){if(writeDb({...db,preferences:{...db.preferences,skin}}))applySkin();}
  function changeSkinTune(id,key,value,save){const node=T.find(book.root,id),mood=moodForNode(node);if(!key)return;const tune={...currentTune(mood,id),[key]:key==='rgb'?value:Number(value)},tuningKey=skinTuningKey();if(save)storeSkinPreferences({...skinPreferences(),[tuningKey]:{...skinPreferences()[tuningKey],[id]:tune}});else{document.body.style.setProperty('--skin-emotion-filter',`brightness(${tune.brightness/100}) contrast(${tune.contrast/100}) saturate(${tune.saturation/100}) hue-rotate(${tune.hue}deg)`);const backdrop=$('skin-backdrop');if(backdrop){backdrop.style.setProperty('--skin-rgb-overlay',rgba(tune.rgb,tune.opacity/100));backdrop.style.setProperty('--skin-brightness',tune.brightness/100);backdrop.style.setProperty('--skin-contrast',tune.contrast/100);backdrop.style.setProperty('--skin-saturation',tune.saturation/100);backdrop.style.setProperty('--skin-hue',`${tune.hue}deg`);}}}
  async function optimizeSkinFile(file){if(!file.type.startsWith('image/'))throw Error('请选择图片文件');if(file.size>16000000)throw Error('图片不能超过 16 MB');const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;if(image.decode)await image.decode();else await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;});const scale=Math.min(1,1600/image.naturalWidth,2200/image.naturalHeight),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/webp',.82);if(data.length>7500000)throw Error('压缩后的图片仍太大');return data;}finally{URL.revokeObjectURL(url);}}
  async function saveSkinImage(key,file){try{const data=await optimizeSkinFile(file);if(native&&Native.saveThemeBackground){if(!Native.saveThemeBackground(key,data))throw Error('没有保存成功，请换一张图片');}else localStorage.setItem(skinStorageKey(key),data);skinImageCache.set(key,data);toast('背景图片已保存到本机');applySkin();render();}catch(e){toast(e.message||'图片无法读取');}}
  window.onThemeImageSelected=(key,success,error)=>{if(!success){if(error)toast(error);return;}skinImageCache.delete(key);toast('背景图片已保存到本机');applySkin();render();};
  const current=()=>book?T.find(book.root,activeId):null;
  const path=()=>book?(T.pathTo(book.root,activeId)||[book.root]):[];
  const permitted=id=>{const p=book&&T.pathTo(book.root,id);return p&&p.every(n=>!n.private||access.has(n.id));};
  function resetRoot(){activeId=book?.root.id||'root';access.clear();}
  function toast(text,action=null){$('toast').innerHTML=`<span>${esc(text)}</span>${action?`<button data-toast-action="${action}">撤销</button>`:''}`;$('toast').style.bottom=view==='editor'?'112px':'24px';$('toast').style.display='flex';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',action?7000:3200);}
  function writeDb(next,quiet=false){
    try{const value=JSON.stringify(next);if(value.length>2000000)throw Error('size');if(native){if(!Native.write(value))throw Error('storage');}else localStorage.setItem('shenxing',value);db=next;raw=value;return true;}
    catch(e){if(!quiet)toast('没有保存成功，请检查手机存储空间');return false;}
  }
  function persist(next,extra={}){const error=T.validate(next.root);if(error){toast(error);return false;}next={...next,version:4};if(!writeDb({...db,...extra,treebook:next}))return false;book=next;return true;}
  if(book){const cleaned=T.removeLegacyPresets(book.root);if(cleaned.changed)persist({...book,root:cleaned.root});if(book.defaultWarningVersion<1||!book.defaultWarningVersion)persist(withDefaultWarnings(book));}
  function dirty(){return !!editor&&JSON.stringify(editor)!==JSON.stringify(original);}
  function saveDraft(){
    clearTimeout(draftTimer);if(!editor||!dirty())return;
    const draft={nodeId:editor.id,parentId:editParentId,returnId:editReturnId,data:T.copy(editor),updatedAt:Date.now()};
    const saved=writeDb({...db,treebook:book,editorDraft:draft},true);
    if(!saved&&Date.now()-lastDraftFailure>6000){lastDraftFailure=Date.now();toast('草稿暂时没存下，请点完成再试');}
  }
  function scheduleDraft(){clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,400);}
  function clearDraft(){clearTimeout(draftTimer);return !db.editorDraft||writeDb({...db,editorDraft:null});}
  window.persistDraft=saveDraft;
  const btn=(label,action,kind='primary',extra='')=>`<button class="${kind}" data-action="${action}" ${extra}>${label}</button>`;
  function header(edit=false){return `<header class="header">${edit?btn('‹','cancel-edit','back','aria-label="返回"'):activeId===book?.root.id?'<div class="brand">三思而后行</div>':btn('‹','back','back','aria-label="上一级"')}${edit?'<span class="header-center">编辑</span>':''}<div class="header-tools">${edit?btn('完成','finish-edit','edit-button'):btn('编辑','edit','edit-button')}${!edit&&activeId===book?.root.id?btn('···','backup','icon-button','aria-label="备份与恢复"'):''}</div></header>`;}
  function breadcrumb(p){return `<nav class="breadcrumb" aria-label="当前树路径">${p.map((n,i)=>`${i?'<span aria-hidden="true">›</span>':''}${i===p.length-1?`<span class="crumb-current">${esc(n.title)}</span>`:btn(esc(n.title),'ancestor','text-button',`data-id="${esc(n.id)}"`)}`).join('')}</nav>`;}
  function go(page){view=page;modal=null;clearTimeout(toastTimer);$('toast').style.display='none';render();window.scrollTo(0,0);}
  function logVisit(id){const p=T.pathTo(book.root,id);if(!p||p.length!==2||T.hidden(book.root,id))return;const sessions=Array.isArray(db.review?.sessions)?db.review.sessions:[];sessions.push({id:uid(),stateId:id,title:T.find(book.root,id)?.title||'',time:Date.now(),result:null});writeDb({...db,review:{...db.review,sessions:sessions.slice(-2000)}},true);}
  let whyAnswer='';
  function enter(id,search=false,direction=1,swipe=false){
    if(!book||!T.find(book.root,id))return;
    if(search)access=new Set(T.pathTo(book.root,id).filter(n=>n.private).map(n=>n.id));
    if(!permitted(id))return;
    if(!T.hidden(book.root,id))access.clear();logVisit(id);activeId=id;whyAnswer='';pendingTransition='none';pendingGesture=swipe?(direction<0?'right':'left'):null;pendingDirection=direction;go('node');
  }
  function cycle(direction,swipe=false){
    if(view!=='node'||activeId!==book.root.id)return;const states=book.root.children.filter(n=>!n.private);if(!states.length)return;let at=states.findIndex(n=>n.id===rootSelectionId);rootSelectionId=states[(at+direction+states.length)%states.length].id;pendingTransition='none';pendingGesture=swipe?(direction<0?'right':'left'):null;pendingDirection=direction;render();
  }
  function publicDraft(){const d=db.editorDraft;return d&&!d.data.private&&T.find(book.root,d.parentId||d.nodeId)&&!T.hidden(book.root,d.parentId||d.nodeId);}
  function nodePage(){
    const n=current();if(!n||!permitted(n.id)){resetRoot();return nodePage();}if(n.id===book.root.id)return stateListPage();
    return `${header()}<section class="state-content" id="node-surface"><div class="state-head"><div class="state-name"><h1>${esc(n.title)}</h1></div></div>${n.body?`<article class="reminder night-panel paper-panel ink-panel moss-panel cloud-panel nw-panel tea-panel flower-panel sc-panel reef-panel"><div class="words" id="node-body">${esc(n.body)}</div></article>`:''}${n.warning?`<aside class="warning"><div class="words">${esc(n.warning)}</div></aside>`:''}<section class="why-panel night-panel paper-panel ink-panel moss-panel cloud-panel nw-panel tea-panel flower-panel sc-panel reef-panel"><h2 class="night-panel-title paper-panel-title ink-panel-title moss-panel-title cloud-panel-title nw-panel-title tea-panel-title flower-panel-title sc-panel-title reef-panel-title">三思而后行, 问自己一个为什么</h2><p class="why-question night-bubble night-bubble--assistant nw-bubble tea-bubble flower-bubble flower-bubble--assistant sc-bubble sc-bubble--assistant reef-bubble reef-bubble--assistant">${esc(window.ShenxingWhy.question(whyAnswer))}</p><form id="why-form" class="night-input-row paper-input-row ink-input-row moss-input-row cloud-input-row nw-input-row tea-input-row flower-input-row sc-input-row reef-input-row"><textarea id="why-input" class="night-input paper-input ink-input moss-input cloud-input nw-input tea-input flower-input sc-input reef-input" aria-label="输入回答"></textarea><button type="submit" class="night-button paper-button ink-button moss-button cloud-button nw-button tea-button flower-button sc-button reef-button">提交</button></form></section></section>`;
  }
  function draftMatch(){const d=db.editorDraft;if(!d||!query.trim())return false;const fake={id:'draft-root',title:'draft',private:false,children:[{...d.data,children:[]}]};return T.search(fake,query).length>0&&!T.search(book.root,query).some(x=>x.node.id===d.nodeId);}
  function results(){
    if(!query.trim())return '<div class="empty"><div class="empty-symbol">⌕</div><h3>你现在是什么状态？</h3><p>输入状态名称或关键词。</p></div>';
    const matches=T.search(book.root,query).filter(x=>x.path.length===1),hasDraft=draftMatch();
    if(!matches.length&&!hasDraft)return `<div class="empty"><div class="empty-symbol">＋</div><h3>还没有这个状态</h3><p>可以建立一个新状态。</p>${btn('建立这个状态','new-search','secondary')}</div>`;
    return `<div class="search-meta">${matches.length+(hasDraft?1:0)} 条匹配 · 相同名字用路径区分</div>${matches.map(({node,path})=>`<button class="result" data-action="search-select" data-id="${esc(node.id)}"><span class="result-icon" aria-hidden="true">→</span><strong>${esc(node.title)}</strong><span class="result-path">${esc(path.map(n=>n.title).join(' › '))}${T.hidden(book.root,node.id)?' · 私密分支':''}</span></button>`).join('')}${hasDraft?`<button class="result" data-action="draft-select"><span class="result-icon">→</span><strong>${esc(db.editorDraft.data.title||'未命名')}</strong><span class="result-path">未保存的草稿${db.editorDraft.data.private?' · 私密':''}</span></button>`:''}`;
  }
  function searchPage(){return `<header class="header search-header">${btn('‹','close-search','back','aria-label="返回"')}<span class="header-center">搜索</span><div class="header-tools">${btn('编辑','edit','edit-button')}</div></header><div class="searchbar"><span class="search-icon" aria-hidden="true">⌕</span><input id="search" type="search" aria-label="搜索状态" placeholder="输入此刻的状态…" autocomplete="off" maxlength="200" value="${esc(query)}">${btn('×','clear-search','clear-search','aria-label="清空搜索"')}</div><div id="results" class="search-results" aria-live="polite">${results()}</div>`;}
  function stateListPage(){
    const states=book.root.children.filter(n=>!n.private);
    let at=states.findIndex(n=>n.id===rootSelectionId);
    if(at<0)at=0;
    rootSelectionId=states[at]?.id||null;
    const n=states[at],skin=activeSkin(),night=skin==='night-voyage',paper=skin==='paper-lantern',ink=skin==='ink-night',moss=skin==='moss-stone',nightWindow=skin==='night-window',teaGarden=skin==='tea-garden',flowerPath=skin==='flower-path',stellarCore=skin==='stellar-core',clearReef=skin==='clear-reef';
    const orb=night
      ?`<div class="night-orb-wrap"><button type="button" class="emotion-orb night-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="night-orb-art" aria-hidden="true"></span><span class="night-orb-tide" aria-hidden="true"></span><span class="emotion-orb-label night-orb-label">${esc(n?.title)}</span></button></div>`
      :paper?`<div class="paper-orb-wrap"><button type="button" class="emotion-orb paper-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="paper-orb-center" aria-hidden="true"></span><span class="paper-orb-art" aria-hidden="true"></span><span class="paper-orb-light" aria-hidden="true"></span><span class="emotion-orb-label paper-orb-label">${esc(n?.title)}</span></button></div>`
      :ink?`<div class="ink-orb-wrap"><button type="button" class="emotion-orb ink-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="ink-orb-moon" aria-hidden="true"></span><span class="emotion-orb-label ink-orb-label">${esc(n?.title)}</span></button></div>`
      :moss?`<div class="moss-orb-wrap"><button type="button" class="emotion-orb moss-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="emotion-orb-label moss-orb-label">${esc(n?.title)}</span></button></div>`
      :nightWindow?`<div class="nw-orb-wrap"><button type="button" class="emotion-orb nw-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="nw-orb-art" aria-hidden="true"></span><span class="nw-orb-slit" aria-hidden="true"></span><span class="emotion-orb-label nw-orb-label">${esc(n?.title)}</span></button></div>`
      :teaGarden?`<div class="tea-orb-wrap"><button type="button" class="emotion-orb tea-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="tea-orb-art" aria-hidden="true"></span><span class="tea-steam" aria-hidden="true"></span><span class="emotion-orb-label tea-orb-label">${esc(n?.title)}</span></button></div>`
      :flowerPath?`<div class="flower-orb-wrap"><button type="button" class="emotion-orb flower-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="flower-orb-haze" aria-hidden="true"></span><span class="flower-orb-art" aria-hidden="true"></span><span class="flower-orb-dew" aria-hidden="true"></span><span class="emotion-orb-label flower-orb-label">${esc(n?.title)}</span></button></div>`
      :stellarCore?`<div class="sc-orb-wrap"><button type="button" class="emotion-orb sc-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="sc-orb-art" aria-hidden="true"></span><span class="sc-orb-field" aria-hidden="true"></span><span class="emotion-orb-label sc-orb-label">${esc(n?.title)}</span></button></div>`
      :clearReef?`<div class="reef-orb-wrap"><button type="button" class="emotion-orb reef-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="reef-orb-art" aria-hidden="true"></span><span class="reef-pearl-glow" aria-hidden="true"></span><span class="emotion-orb-label reef-orb-label">${esc(n?.title)}</span></button></div>`
      :`<div class="cloud-orb-wrap"><button type="button" class="emotion-orb cloud-orb" data-action="root-enter" aria-label="进入${esc(n?.title)}"><span class="cloud-orb-lobe" aria-hidden="true"></span><span class="emotion-orb-label cloud-orb-label">${esc(n?.title)}</span></button></div>`;
    const themeClass=night?'night':paper?'paper':ink?'ink':moss?'moss':nightWindow?'nw':teaGarden?'tea':flowerPath?'flower':stellarCore?'sc':clearReef?'reef':'cloud';
    return `<header class="home-header ${themeClass}-header"><span class="home-brand ${themeClass}-brand">三思而后行</span><div class="home-tools">${btn('设置','settings',`home-settings ${themeClass}-text-button`)}${btn('编辑','edit',`home-edit ${themeClass}-text-button`)}</div></header>${n?`<section class="home-stage ${themeClass}-home" data-swipe="${renderingGesture||''}" aria-label="状态球。左右滑动切换，点击进入">${orb}<div class="root-dots" aria-hidden="true">${states.map((_,i)=>`<span class="root-dot ${i===at?'active':''}"></span>`).join('')}</div></section>`:btn('＋ 添加状态','quick-child','secondary')}${publicDraft()?`<div class="draft-card home-draft"><span>有未完成的编辑</span>${btn('继续','resume-draft','text-button')}</div>`:''}`;
  }
  function skinSettings(){
    const moods=book.root.children.filter(n=>!n.private);
    if(!moods.length)return '';
    if(!moods.some(n=>n.id===skinSelectedMood))skinSelectedMood=moods[0].id;
    const node=moods.find(n=>n.id===skinSelectedMood);
    const tune=currentTune(moodForNode(node),node.id);
    const unified=skinPreferences().mode==='unified';
    const range=(key,label,min,max,suffix)=>`<label class="skin-control">
      <span class="skin-control-caption">${label}<output for="skin-${key}">${esc(tune[key])}${suffix}</output></span>
      <input type="range" min="${min}" max="${max}" value="${esc(tune[key])}" id="skin-${key}" data-skin-key="${key}" aria-label="${label}">
    </label>`;
    const backgroundSlot=(kind,title,hasImage)=>`<div class="skin-image-slot">
      <strong>${title}</strong>
      <span class="skin-status">${hasImage?'已设置':'未设置'}</span>
      <button type="button" class="secondary" data-action="skin-pick-${kind}" aria-label="${hasImage?'更换':'选择'}${title}">${hasImage?'更换图片':'选择图片'}</button>
      ${hasImage?`<button type="button" class="skin-clear" data-action="skin-clear-${kind}" aria-label="清除${title}">清除图片</button>`:''}
    </div>`;
    return `<section class="settings-group skin-settings">
      <h2>情绪背景</h2>
      <label class="settings-row" for="skin-emotion">
        <span><strong>当前调整的情绪</strong></span>
        <select id="skin-emotion">${moods.map(n=>`<option value="${esc(n.id)}" ${n.id===node.id?'selected':''}>${esc(n.title)}</option>`).join('')}</select>
      </label>
      <div class="settings-subsection">
        <h3 id="skin-mode-label">背景显示方式</h3>
        <div class="skin-mode" role="group" aria-labelledby="skin-mode-label">
          <button type="button" class="${unified?'active':'secondary'}" data-action="skin-mode" data-mode="unified" aria-pressed="${unified}">统一使用共用背景</button>
          <button type="button" class="${unified?'secondary':'active'}" data-action="skin-mode" data-mode="perMood" aria-pressed="${!unified}">按情绪使用背景</button>
        </div>
        <p class="skin-description">${unified?'所有情绪都使用共用背景。各情绪已选的图片会保留。':'优先使用情绪自己的背景，未设置时使用共用背景。'}</p>
        <div class="skin-actions">
          ${backgroundSlot('shared','共用背景',!!readSkinImage(skinImageKey('shared')))}
          ${backgroundSlot('emotion','本情绪背景',!!readSkinImage(skinImageKey('emotion',node.id)))}
        </div>
      </div>
      <div class="settings-subsection">
        <h3>本情绪色彩</h3>
        <div class="skin-controls">
          ${range('brightness','亮度',70,130,'%')}${range('contrast','对比度',70,140,'%')}
          ${range('saturation','饱和度',0,160,'%')}${range('hue','色调',-180,180,'°')}
          <label class="skin-control">RGB 色彩<input type="color" value="${esc(tune.rgb)}" data-skin-key="rgb" aria-label="RGB色调颜色"></label>
          ${range('opacity','色彩叠加强度',0,35,'%')}
        </div>
        <button type="button" class="skin-clear" data-action="skin-reset-tune">恢复本情绪默认色彩</button>
      </div>
      <input class="skin-file" id="shared-bg-file" type="file" accept="image/*">
      <input class="skin-file" id="emotion-bg-file" type="file" accept="image/*">
    </section>`;
  }
  function settingsPage(){
    const review=db.review||{},hasHistory=(review.sessions?.length||0)+(review.notes?.length||0)>0,prefs=db.preferences||{};
    const choose=(id,options,value)=>`<select id="${id}">${options.map(([key,label])=>`<option value="${key}" ${value===key?'selected':''}>${label}</option>`).join('')}</select>`;
    return `<header class="settings-header">${btn('‹','settings-close','back','aria-label="返回"')}<h1>设置</h1><span></span></header>
      <section class="settings-group"><h2>外观</h2>
      <label class="settings-row" for="skin-choice"><span><strong>皮肤</strong></span>${choose('skin-choice',Object.entries(SKINS).map(([id,skin])=>[id,skin.label]),activeSkin())}</label>
      <label class="settings-row" for="text-size"><span><strong>文字大小</strong></span>${choose('text-size',[['small','小'],['normal','标准'],['large','大']],prefs.textSize||'normal')}</label>
      <div class="text-preview" aria-label="文字大小预览">这是我写给自己的话</div></section>
      <section class="settings-group"><h2>操作与动效</h2>
      <label class="settings-row" for="orb-burst-choice"><span><strong>点击情绪球动效</strong></span>${choose('orb-burst-choice',[['on',activeSkinConfig().burstLabel],['off','关闭']],prefs.skin?.[activeSkinConfig().burstKey]===false?'off':'on')}</label>
      <label class="settings-row" for="swipe-effect"><span><strong>左右滑动切换特效</strong></span>${choose('swipe-effect',[['slide','轻滑'],['fade','淡入'],['none','关闭']],prefs.swipeEffect||'slide')}</label>
      <label class="settings-row" for="swipe-sensitivity"><span><strong>滑动灵敏度</strong></span>${choose('swipe-sensitivity',[['easy','灵敏'],['normal','标准'],['deliberate','稳妥']],prefs.swipeSensitivity||'normal')}</label>
      <label class="settings-row" for="handedness"><span><strong>操作习惯</strong></span>${choose('handedness',[['right','右手模式'],['left','左手模式']],prefs.handedness||'right')}</label></section>
      ${skinSettings()}<section class="settings-group"><h2>复盘与数据</h2>
      <label class="settings-row" for="review-period"><span><strong>复盘统计范围</strong></span>${choose('review-period',[['7','近 7 天'],['30','近 30 天'],['90','近 90 天'],['all','全部']],String(prefs.reviewPeriod||30))}</label>
      <button class="settings-link" data-action="backup"><span><strong>备份与恢复</strong></span><span aria-hidden="true">›</span></button>${hasHistory?`<button class="settings-link settings-danger" data-action="clear-review"><span><strong>清除复盘记录</strong></span><span aria-hidden="true">›</span></button>`:''}</section>
      <section class="settings-group settings-about"><h2>关于</h2><div class="settings-static"><span>三思而后行版本</span><span>${VERSION}</span></div></section>`;
  }
  function reviewPage(){
    const period=db.preferences?.reviewPeriod||'30',cutoff=period==='all'?0:Date.now()-Number(period)*86400000;
    const sessions=(Array.isArray(db.review?.sessions)?db.review.sessions:[]).filter(s=>T.find(book.root,s.stateId)&&!T.hidden(book.root,s.stateId)&&s.time>=cutoff);
    const counts=new Map();for(const s of sessions){const x=counts.get(s.stateId)||{id:s.stateId,title:s.title,count:0,answered:0,resolved:0};x.count++;if(s.result){x.answered++;if(s.result==='yes')x.resolved++;}counts.set(s.stateId,x);}
    const ranked=[...counts.values()].sort((a,b)=>b.count-a.count).slice(0,5),max=ranked[0]?.count||1;
    const notes=Array.isArray(db.review?.notes)?db.review.notes:[];
    const hasReviewData=(db.review?.sessions?.length||0)+notes.length>0;
    return `<header class="review-header"><h1>复盘</h1><div class="review-actions">${btn('清空','clear-review','text-button',hasReviewData?'':'disabled')}${btn('完成','review-close','text-button')}</div></header><section class="review-stats"><h2>${period==='all'?'全部':`最近 ${period} 天`}出现的状态</h2>${ranked.length?ranked.map((s,i)=>`<div class="stat-row"><span class="stat-rank">${i+1}</span><span class="stat-name">${esc(s.title)}</span><span class="stat-track"><i style="width:${Math.max(4,Math.round(s.count/max*100))}%"></i></span><span class="stat-count">${s.count} 次</span><span class="stat-rate">${s.answered?Math.round(s.resolved/s.answered*100)+'%':'—'}</span></div>`).join(''):'<p class="review-empty">这段时间还没有使用记录。</p>'}<div class="stat-legend">出现次数 · 解决率（只计已记录结果）</div></section><section class="review-history"><h2>最近使用</h2>${sessions.slice(-8).reverse().map(s=>`<article class="session-row"><div><strong>${esc(s.title)}</strong><time>${new Date(s.time).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</time></div>${s.result?`<span class="result-label">${s.result==='yes'?'已解决':'暂未解决'}</span>`:`<div class="session-actions">${btn('解决了','session-result','quiet-button',`data-id="${esc(s.id)}" data-result="yes"`)}${btn('还没有','session-result','quiet-button',`data-id="${esc(s.id)}" data-result="no"`)}</div>`}</article>`).join('')||'<p class="review-empty">最近还没有记录。</p>'}</section><section class="review-notes"><div class="review-section-title"><h2>我的复盘笔记</h2>${btn('＋','focus-note','add-note','aria-label="新建复盘笔记"')}</div><textarea id="review-note" class="note-input" maxlength="1200" placeholder="记下今天想留给自己的话…"></textarea>${btn('保存笔记','add-note','note-save') }<div class="note-grid">${notes.slice().reverse().map(note=>`<article class="note-card"><time>${new Date(note.time).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})}</time><p>${esc(note.text)}</p>${btn('删除','delete-note','note-delete','data-id="'+esc(note.id)+'"')}</article>`).join('')}</div></section>`;
  }
  function communityPage(){
    const moods=book.root.children.filter(node=>!node.private&&orbVariantForNode(node));
    if(!moods.some(node=>node.id===communityMoodId))communityMoodId=moods[0]?.id||null;
    const selected=moods.find(node=>node.id===communityMoodId);
    return `<header class="community-header">${btn('‹','community-close','back','aria-label="返回复盘"')}<h1>社区</h1><span></span></header><section class="community-panel"><label for="community-emotion">情绪</label><select id="community-emotion">${moods.map(node=>`<option value="${esc(node.id)}" ${node.id===communityMoodId?'selected':''}>${esc(node.title)}</option>`).join('')}</select><h2>其他人的警示词</h2><p class="community-empty">社区内容暂未开放。</p></section><section class="community-panel"><h2>我的警示词</h2><p class="community-own">${esc(selected?.warning||'尚未填写')}</p><button class="secondary" type="button" disabled>分享我的警示词</button></section>`;
  }
  function editHeader(){return '<header class="edit-header">'+btn('‹','cancel-edit','back','aria-label="返回"')+'<strong>编辑</strong>'+btn('完成','finish-edit','text-button')+'</header>';}
  function treePanel(){
    const row=n=>'<div class="tree-edit-row '+(editor.id===n.id?'selected':'')+'" style="--depth:0"><span class="tree-spacer"></span>'+btn(esc(n.title)+(n.private?' <span class="tree-private">私密</span>':''),'tree-select','tree-name','data-id="'+esc(n.id)+'" '+(editor.id===n.id?'aria-current="true"':''))+'</div>';
    return '<section class="tree-editor"><div class="tree-toolbar">'+btn('全部状态','tree-select','text-button','data-id="'+esc(book.root.id)+'"')+btn('＋ 状态','tree-add','text-button','data-id="'+esc(book.root.id)+'"')+'</div><div class="tree-browser">'+book.root.children.map(row).join('')+'</div></section>';
  }
  function editorPage(){
    const exists=!!T.find(book.root,editor.id),isRoot=editor.id===book.root.id,parent=editParentId?T.find(book.root,editParentId):T.pathTo(book.root,editor.id)?.at(-2),inherited=parent&&T.hidden(book.root,parent.id);
    if(isRoot&&!editor.body&&!editor.warning)return editHeader()+treePanel()+btn('备份与恢复','backup','tool-row');
    return `${editHeader()}<section class="mock-edit-page"><label class="concept-label" for="edit-title">状态名称</label><input class="concept-name" id="edit-title" data-field="title" maxlength="60" value="${esc(editor.title)}" placeholder="写下状态名称"><label class="concept-label" for="edit-body">写给自己的话</label><textarea class="concept-reminder" id="edit-body" data-field="body" maxlength="8000">${esc(editor.body)}</textarea><details class="more-fields"><summary>其他设置</summary><label class="concept-label" for="edit-warning">附加文字</label><textarea class="field field-area warning-area" id="edit-warning" data-field="warning" maxlength="4000">${esc(editor.warning)}</textarea><label class="concept-label" for="edit-keywords">搜索关键词</label><input class="field" id="edit-keywords" data-field="keywords" maxlength="300" value="${esc(editor.keywords)}" placeholder="例如：烦躁，火大">${!isRoot?`<label class="private-toggle"><div><strong>只通过搜索进入</strong><p>隐藏当前状态。</p></div><input class="switch" id="edit-private" type="checkbox" ${editor.private?'checked':''}></label>`:''}${btn('删除这个状态','delete','tool-row danger-text')}</details><div id="edit-error" class="inline-error" role="status"></div></section>`;
  }
  function backupPage(){
    return `<header class="settings-header">${btn('‹','back','back','aria-label="返回"')}<h1>备份与恢复</h1><span aria-hidden="true"></span></header>
      <section class="backup-card"><h3>保存状态树</h3>${btn('导出状态树 JSON','export')}</section>
      <section class="backup-card"><h3>保存状态树与复盘</h3>${btn('导出树与复盘 JSON','export-review','secondary')}</section>
      <section class="backup-card"><h3>从文件恢复</h3>${btn('选择备份文件','import','secondary')}</section>
      ${db.undoDelete?`<section class="backup-card"><h3>撤销最近一次删除</h3>${btn('撤销删除','undo','secondary')}</section>`:''}
      ${readRecovery()?`<section class="backup-card"><h3>撤回上次恢复</h3>${btn('查看并恢复本机副本','recover-import','secondary')}</section>`:''}`;
  }
  function recoveryPage(){return `<header class="header"><div class="brand">三思而后行</div></header><section class="recovery"><div class="eyebrow">原来的内容仍然保留</div><h2>暂时没读出这台手机的预设</h2><p class="scope-note">${esc(loadError||'数据格式不正确')}。程序没有用示例覆盖你的数据。</p><div class="actions-bottom">${btn('选择备份恢复','import')}${btn('先导出原始数据','export-raw','secondary')}${btn('重新读取','reload','text-button')}</div></section>`;}
  function dialog(){return modal?`<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><div class="dialog-icon" aria-hidden="true">${modal.danger?'!':'○'}</div><h3 id="dialog-title">${modal.title}</h3><p>${modal.message}</p><div class="actions-bottom">${modal.saveRun?btn('先保存，再继续','modal-save'):''}${btn(modal.label,'modal-confirm',modal.danger?'danger':'primary')}${btn(modal.cancel||'返回','modal-dismiss','text-button')}</div></section></div>`:'';}
  function render(){const content={node:nodePage,search:searchPage,editor:editorPage,backup:backupPage,recovery:recoveryPage,review:reviewPage,community:communityPage,settings:settingsPage}[view]||nodePage,home=view==='node'&&activeId===book?.root.id,animation=view==='node'?pendingTransition:null,direction=pendingDirection,gesture=pendingGesture;pendingTransition=null;pendingGesture=null;renderingGesture=gesture;$('app').innerHTML=`<main class="shell" data-page="${view}" data-transition="${animation||'none'}" data-direction="${direction}" data-swipe="${gesture||''}">${content()}</main>${animation==='water'?'<div class="transition-overlay" aria-hidden="true"><i></i></div>':''}${dialog()}`;renderingGesture=null;const overlay=document.querySelector('.transition-overlay');if(overlay)overlay.addEventListener('animationend',()=>overlay.remove(),{once:true});document.body.classList.toggle('immersive',home);document.body.classList.toggle('editor-view',view==='editor');document.body.dataset.page=view==='node'?(home?'home':'state'):view;const emotion=activeEmotionNode(),orbVariant=orbVariantForNode(emotion);if(orbVariant)document.body.dataset.orbVariant=orbVariant;else document.body.removeAttribute('data-orb-variant');document.body.dataset.mood=moodForNode(emotion);document.body.dataset.textSize=db.preferences?.textSize||'normal';document.body.dataset.swipeEffect=db.preferences?.swipeEffect||'slide';document.body.dataset.handedness=db.preferences?.handedness||'right';document.body.classList.toggle('skin-night-voyage',activeSkin()==='night-voyage');document.body.classList.toggle('skin-paper-lantern',activeSkin()==='paper-lantern');document.body.classList.toggle('skin-ink-night',activeSkin()==='ink-night');document.body.classList.toggle('skin-moss-stone',activeSkin()==='moss-stone');document.body.classList.toggle('skin-cloud-rest',activeSkin()==='cloud-rest');document.body.classList.toggle('skin-night-window',activeSkin()==='night-window');document.body.classList.toggle('skin-tea-garden',activeSkin()==='tea-garden');document.body.classList.toggle('skin-flower-path',activeSkin()==='flower-path');document.body.classList.toggle('skin-stellar-core',activeSkin()==='stellar-core');document.body.classList.toggle('skin-clear-reef',activeSkin()==='clear-reef');document.body.dataset.emotion=activeSkin()==='night-voyage'?nightEmotion(moodForNode(emotion)):activeSkin()==='paper-lantern'?paperEmotion(moodForNode(emotion)):activeSkin()==='ink-night'?inkEmotion(moodForNode(emotion)):activeSkin()==='moss-stone'?mossEmotion(moodForNode(emotion)):activeSkin()==='night-window'?nightWindowEmotion(moodForNode(emotion)):activeSkin()==='tea-garden'?teaGardenEmotion(moodForNode(emotion)):activeSkin()==='flower-path'?flowerPathEmotion(moodForNode(emotion)):activeSkin()==='stellar-core'?stellarCoreEmotion(moodForNode(emotion)):activeSkin()==='clear-reef'?clearReefEmotion(moodForNode(emotion)):cloudEmotion(moodForNode(emotion));applySkin();if(modal){setTimeout(()=>document.querySelector('.dialog button')?.focus(),0);}}
  function ask(config){modalFocus=document.activeElement?.dataset.action;modal=config;render();}
  function nearestAllowed(id){const p=T.pathTo(book.root,id)||[];return [...p].reverse().find(n=>permitted(n.id))?.id||book.root.id;}
  function discard(){if(!clearDraft())return false;editor=null;return true;}
  function leaveEdit(next){
    if(dirty()){saveDraft();ask({title:'这段话还没保存',message:'可以先保存当前节点，再继续；也可以丢掉这次改动。',label:'丢掉改动',danger:true,cancel:'继续编辑',run:()=>{if(discard())next();},saveRun:()=>saveEditor(next)});}
    else {if(discard())next();}
  }
  function startEdit(node,parentId=null,recover=true,returnId=activeId){
    if(!node)return;const saved=db.editorDraft;
    original=fields(node);editor=fields(node);editParentId=parentId;editReturnId=returnId;
    if(recover&&saved?.nodeId===node.id){editor=fields(saved.data);editParentId=saved.parentId;}
    go('editor');
  }
  function resumeDraft(search=false){
    const d=db.editorDraft;if(!d)return;
    const parent=d.parentId&&T.find(book.root,d.parentId),existing=T.find(book.root,d.nodeId),target=existing||parent;
    if(!target){toast('原来的父节点已经不存在');return;}
    if(search){access=new Set(T.pathTo(book.root,target.id).filter(n=>n.private).map(n=>n.id));if(d.data.private)access.add(d.nodeId);}
    if(!permitted(target.id)||!search&&!publicDraft())return;
    activeId=existing?.id||parent.id;startEdit(existing||{...d.data,title:'',body:'',warning:'',keywords:''},d.parentId,true);
  }
  function createChild(isPrivate,title='',parentId=book.root.id){const run=()=>{if(parentId!==book.root.id)return;startEdit({id:uid(),title,body:'',warning:'',keywords:'',private:isPrivate},parentId,false,view==='editor'?parentId:activeId);};if(view==='editor'){if(!dirty()||saveEditor())run();}else run();}
  function saveEditor(after=null){
    clearTimeout(draftTimer);if(!editor.title.trim()){if(modal){modal=null;render();}$('edit-error').textContent='先给这个节点起个名字';$('edit-title').focus();return false;}
    const before=T.find(book.root,editor.id),values={...editor,title:editor.title.trim(),private:editor.id===book.root.id?false:editor.private};
    let next;try{const root=before?T.update(book.root,editor.id,values):T.insert(book.root,editParentId,{...values,children:[]});next={...book,root,customized:true};}catch(e){toast(e.message);return false;}
    if(!persist(next,{editorDraft:null}))return false;
    const id=editor.id;if(editorListReturn)grantPrivatePath(id);activeId=permitted(id)?id:nearestAllowed(id);if(!T.hidden(book.root,activeId))access.clear();if(typeof after==='function'){editor=null;after();}else{original=fields(T.find(book.root,activeId));editor=fields(T.find(book.root,activeId));editParentId=null;go('editor');toast(activeId===id?'已保存':'已隐藏，通过搜索进入');}return true;
  }
  function finishEdit(){if(dirty()&&!saveEditor())return;if(editorListReturn&&editor.id!==book.root.id){editorListReturn=false;resetRoot();startEdit(book.root,null,false,book.root.id);return;}if(!T.find(book.root,editor.id))activeId=editParentId||book.root.id;editor=null;editorListReturn=false;activeId=nearestAllowed(editReturnId||activeId);go('node');}
  function openReview(){if(view!=='node'||activeId!==book?.root.id)return;resetRoot();go('review');}
  function saveNote(){const el=$('review-note'),value=el?.value.trim();if(!value)return;const notes=Array.isArray(db.review?.notes)?db.review.notes:[];if(!writeDb({...db,review:{...db.review,notes:[...notes,{id:uid(),text:value,time:Date.now()}].slice(-300)}}))return;render();}
  function recordResult(id,result){const sessions=(Array.isArray(db.review?.sessions)?db.review.sessions:[]).map(s=>s.id===id?{...s,result}:s);if(writeDb({...db,review:{...db.review,sessions}}))render();}
  function grantPrivatePath(id){for(const node of T.pathTo(book.root,id)||[])if(node.private)access.add(node.id);}
  function switchEditor(id){const n=T.find(book.root,id),fromList=view==='editor'&&editor?.id===book.root.id;if(!n||!fromList&&!permitted(id))return;const returnId=editReturnId||book.root.id;if(dirty()&&!saveEditor())return;if(fromList)grantPrivatePath(id);if(!permitted(id))return;activeId=id;startEdit(T.find(book.root,id),null,true,returnId);editorListReturn=fromList&&id!==book.root.id;}
  function openSearch(){if(view!=='node')return;searchOrigin=T.hidden(book.root,activeId)?{id:book.root.id,scroll:0}:{id:activeId,scroll:window.scrollY};resetRoot();query='';go('search');setTimeout(()=>$('search')?.focus(),40);}
  function closeSearch(){const origin=searchOrigin;resetRoot();if(origin&&permitted(origin.id))activeId=origin.id;query='';go('node');if(origin)setTimeout(()=>window.scrollTo(0,origin.scroll),0);}
  function closeSearchToHome(){searchOrigin=null;query='';resetRoot();go('node');}
  function back(){
    if(modal){modal=null;render();return;}
    if(view==='editor'){finishEdit();return;}
    if(view==='search'){closeSearch();return;}
    if(view==='community'){go('review');return;}
    if(view==='review'){resetRoot();go('node');return;}
    if(view==='settings'){resetRoot();go('node');return;}
    if(view==='backup'){if(auxiliaryReturn==='editor'&&editor)go('editor');else if(auxiliaryReturn==='settings')go('settings');else go('node');return;}
    if(view==='recovery'){if(native)Native.close();return;}
    const p=path();if(p.length>1){activeId=p[p.length-2].id;whyAnswer='';pendingTransition=null;pendingGesture=null;go('node');return;}if(native)Native.close();
  }
  window.appBack=back;
  function readRecovery(){try{return native&&Native.readRecovery?Native.readRecovery():localStorage.getItem('shenxing-recovery')||'';}catch(e){return '';}}
  function backupValue(withReview){return JSON.stringify({app:'三思而后行',version:VERSION,exportedAt:new Date().toISOString(),treebook:book,...(withReview?{backupType:'tree-and-review',review:db.review||{sessions:[],notes:[]}}:{})},null,2);}
  function exportBackup(withReview){const value=backupValue(withReview);if(native)Native.exportData(value);else{const url=URL.createObjectURL(new Blob([value],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=withReview?'三思而后行-树与复盘.json':'三思而后行-我的树.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
  function readReviewBackup(data){
    if(data?.backupType!=='tree-and-review')return null;
    const review=data.review;
    if(!review||!Array.isArray(review.sessions)||!Array.isArray(review.notes)||review.sessions.length>2000||review.notes.length>300)throw Error('复盘记录格式不正确');
    const text=(value,max)=>typeof value==='string'&&value.length<=max;
    if(review.sessions.some(s=>!s||!text(s.id,100)||!text(s.stateId,100)||!text(s.title,60)||!Number.isFinite(s.time)||s.time<0||![undefined,null,'yes','no'].includes(s.result)))throw Error('使用记录格式不正确');
    if(review.notes.some(n=>!n||!text(n.id,100)||!text(n.text,1200)||!Number.isFinite(n.time)||n.time<0))throw Error('复盘笔记格式不正确');
    return {sessions:review.sessions.map(s=>({...s,result:s.result??null})),notes:review.notes};
  }
  function keepRecovery(){const value=backupValue(true);try{if(native&&Native.saveRecovery){if(!Native.saveRecovery(value))return false;}else localStorage.setItem('shenxing-recovery',value);return true;}catch(e){return false;}}
  function stageImport(value,error=null){
    if(error){ask({title:'没有读入备份',message:esc(error),label:'知道了',run:()=>{modal=null;render();}});return;}
    let candidate,review;try{candidate=withDefaultWarnings(withDefaultEmotionSet(T.readBackup(value)));review=readReviewBackup(JSON.parse(value));}catch(e){ask({title:'这份文件不能恢复',message:esc(e.message)+'。当前数据保持原样。',label:'知道了',run:()=>{modal=null;render();}});return;}
    const stats=T.stats(candidate.root);
    ask({title:'用这份备份恢复？',message:`包含 ${stats.states} 个普通状态、${stats.nodes} 个节点${review?'，以及复盘记录':''}。确认后替换当前树${review?'和复盘':''}${book?'，先自动保留恢复前的本机副本':''}。`,label:'确认恢复',run:()=>{
      if(book&&!keepRecovery()){toast('没能保留回退副本，恢复已取消');return;}
      if(persist(candidate,{editorDraft:null,undoDelete:null,...(review?{review}:{})})){loadError=null;editor=null;resetRoot();go('node');toast(review?'状态树与复盘已恢复':'已恢复预设，可以从根节点重新选择');}
    }});
  }
  window.onImportResult=stageImport;
  function importFile(){if(native&&Native.importData)Native.importData();else $('import-file').click();}
  $('import-file').addEventListener('change',async event=>{const file=event.target.files[0];event.target.value='';if(!file)return;if(file.size>8000000){stageImport('', '文件超过 8 MB');return;}try{stageImport(await file.text());}catch(e){stageImport('','没能读取这个文件');}});
  function undoDelete(){const undo=db.undoDelete;if(!undo||!book)return;try{const root=T.insert(book.root,undo.parentId,undo.node,undo.index);if(persist({...book,root,customized:true},{undoDelete:null})){if(view==='backup')render();else if(view==='editor'){activeId=nearestAllowed(activeId);startEdit(T.find(book.root,activeId),null,false);}else {activeId=nearestAllowed(activeId);go('node');}toast('已恢复刚删除的分支');}}catch(e){toast('原父节点不存在，无法撤销；可以从备份恢复');}}
  $('toast').addEventListener('click',event=>{if(event.target.closest('[data-toast-action="undo"]'))undoDelete();});
  $('app').addEventListener('input',event=>{
    const el=event.target;if(el.id==='search'){query=el.value;$('results').innerHTML=results();return;}
    if(el.dataset.skinKey){const output=el.closest('.skin-control')?.querySelector('output');if(output)output.textContent=el.value+(el.dataset.skinKey==='hue'?'°':'%');changeSkinTune(skinSelectedMood,el.dataset.skinKey,el.value,false);return;}
    if(view==='editor'&&el.dataset.field){editor[el.dataset.field]=el.value;if($('count-'+el.dataset.field))$('count-'+el.dataset.field).textContent=el.value.length+'/'+(el.dataset.field==='title'?60:8000);scheduleDraft();}
  });
  $('app').addEventListener('change',async event=>{const el=event.target;if(el.id==='edit-private'&&editor){editor.private=el.checked;scheduleDraft();return;}if(el.id==='community-emotion'){communityMoodId=el.value;render();return;}if(el.id==='skin-choice'){if(Object.prototype.hasOwnProperty.call(SKINS,el.value)&&writeDb({...db,preferences:{...db.preferences,skin:{...skinPreferences(),id:el.value}}}))render();return;}if(el.id==='orb-burst-choice'){const key=activeSkinConfig().burstKey;writeDb({...db,preferences:{...db.preferences,skin:{...skinPreferences(),[key]:el.value==='on'}}});return;}if(el.id==='skin-emotion'){skinSelectedMood=el.value;render();return;}if(el.dataset.skinKey){changeSkinTune(skinSelectedMood,el.dataset.skinKey,el.value,true);return;}if(el.id==='shared-bg-file'||el.id==='emotion-bg-file'){const file=el.files?.[0];el.value='';if(file)await saveSkinImage(el.id==='shared-bg-file'?skinImageKey('shared'):skinImageKey('emotion',skinSelectedMood),file);return;}const keys={'swipe-effect':'swipeEffect','text-size':'textSize','swipe-sensitivity':'swipeSensitivity','handedness':'handedness','review-period':'reviewPeriod'};const key=keys[el.id];if(key&&writeDb({...db,preferences:{...db.preferences,[key]:el.value}})){if(key==='textSize')document.body.dataset.textSize=el.value;if(key==='swipeEffect')document.body.dataset.swipeEffect=el.value;if(key==='handedness')document.body.dataset.handedness=el.value;}});
  $('app').addEventListener('click',event=>{
    const el=event.target.closest('[data-action]');if(!el||el.disabled)return;
    switch(el.dataset.action){
      case 'root-enter':if(rootSelectionId&&!enteringRoot){enteringRoot=true;const selected=rootSelectionId,skin=activeSkinConfig(),effect=window[skin.effect],enabled=skinPreferences()[skin.burstKey]!==false;const navigate=()=>{enteringRoot=false;if(view==='node'&&activeId===book.root.id&&rootSelectionId===selected)enter(selected);};if(enabled&&effect)effect.playBurst(el,navigate).catch(()=>{enteringRoot=false;});else navigate();}break;
      case 'settings':resetRoot();go('settings');break;
      case 'settings-close':resetRoot();go('node');break;
      case 'skin-mode':storeSkinPreferences({...skinPreferences(),mode:el.dataset.mode==='unified'?'unified':'perMood'});render();break;
      case 'skin-pick-shared':if(native&&Native.pickThemeImage)Native.pickThemeImage(skinImageKey('shared'));else $('shared-bg-file').click();break;
      case 'skin-pick-emotion':if(native&&Native.pickThemeImage)Native.pickThemeImage(skinImageKey('emotion',skinSelectedMood));else $('emotion-bg-file').click();break;
      case 'skin-clear-shared':case 'skin-clear-emotion':{const key=el.dataset.action==='skin-clear-shared'?skinImageKey('shared'):skinImageKey('emotion',skinSelectedMood);ask({title:'清除这张背景图片？',message:'只会清除所选图片，不会改变其他情绪已保存的图片。',label:'清除图片',danger:true,run:()=>{try{const deleted=native&&Native.deleteThemeImage?Native.deleteThemeImage(key):(localStorage.removeItem(skinStorageKey(key)),true);if(!deleted)throw Error('delete failed');skinImageCache.delete(key);modal=null;render();toast('背景图片已清除');}catch(_){modal=null;render();toast('图片没有清除成功');}}});break;}
      case 'skin-reset-tune':{const key=skinTuningKey(),tuning={...skinPreferences()[key]};delete tuning[skinSelectedMood];storeSkinPreferences({...skinPreferences(),[key]:tuning});render();break;}

      case 'clear-review':{const returnPage=view;ask({title:'清空复盘记录？',message:'这会删除所有状态使用记录和复盘便签，无法撤销。',label:'清空',danger:true,run:()=>{if(writeDb({...db,review:{sessions:[],notes:[]}})){modal=null;go(returnPage);}}});break;}
      case 'review-close':resetRoot();go('node');break;
      case 'community-close':go('review');break;
      case 'session-result':recordResult(el.dataset.id,el.dataset.result);break;
      case 'add-note':if($('review-note')?.value.trim())saveNote();else $('review-note')?.focus();break;
      case 'focus-note':$('review-note')?.focus();window.scrollTo(0,document.body.scrollHeight);break;
      case 'delete-note':{const notes=(db.review?.notes||[]).filter(n=>n.id!==el.dataset.id);if(writeDb({...db,review:{...db.review,notes}}))render();break;}
      case 'ancestor':if(path().some(n=>n.id===el.dataset.id))enter(el.dataset.id);break;
      case 'previous':cycle(-1);break;case 'next':cycle(1);break;
      case 'edit':startEdit(current());break;
      case 'back':case 'cancel-edit':back();break;
      case 'close-search':closeSearch();break;
      case 'clear-search':query='';$('search').value='';$('results').innerHTML=results();$('search').focus();break;
      case 'search-select':{const match=T.search(book.root,query).find(x=>x.path.length===1&&x.node.id===el.dataset.id);if(match&&query.trim()){enter(match.node.id,true);query='';}break;}
      case 'draft-select':if(draftMatch())resumeDraft(true);break;
      case 'resume-draft':resumeDraft(false);break;
      case 'new-search':createChild(false,query.trim().slice(0,60),book.root.id);break;
      case 'quick-child':createChild(false,'',book.root.id);break;
      case 'new-private':createChild(true);break;
      case 'save':saveEditor();break;
      case 'finish-edit':finishEdit();break;
      case 'tree-select':switchEditor(el.dataset.id);break;
      case 'tree-add':if(el.dataset.id===book.root.id)createChild(false,'',book.root.id);break;
      case 'discard-new':if(clearDraft()){activeId=editParentId||book.root.id;startEdit(T.find(book.root,activeId),null,false);}break;
      case 'discard-node':if(clearDraft()){editor=T.copy(original);render();}break;
      case 'delete':{const id=editor.id;if(id===book.root.id)return;const parent=T.pathTo(book.root,id)?.at(-2);ask({title:'删除这一条分支？',message:'这个节点和下面的所有内容会一起删除，其他分支不变。删除后可以撤销。',label:'删除分支',danger:true,run:()=>{clearTimeout(draftTimer);const {root,undo}=T.take(book.root,id);if(persist({...book,root,customized:true},{undoDelete:undo,editorDraft:null})){activeId=nearestAllowed(parent.id);startEdit(T.find(book.root,activeId),null,false);toast('已删除这条分支','undo');}}});break;}
      case 'undo':undoDelete();break;
      case 'backup':auxiliaryReturn=view==='editor'?'editor':view==='settings'?'settings':'node';if(view==='editor'&&dirty()&&!saveEditor())break;go('backup');break;
      case 'export':case 'export-review':{const withReview=el.dataset.action==='export-review';ask({title:'保存一份自己的话',message:withReview?'文件包含整棵树、私密分支和复盘记录；不包含未保存草稿或自选背景图片。':'文件包含已保存的整棵树，包括私密分支。未保存的草稿不在里面。',label:'导出备份',run:()=>{exportBackup(withReview);modal=null;render();}});break;}
      case 'import':importFile();break;
      case 'recover-import':stageImport(readRecovery());break;
      case 'export-raw':if(native)Native.exportData(raw);else{const url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='三思而后行-原始数据.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}break;
      case 'reload':location.reload();break;
      case 'modal-confirm':if(modal)modal.run();break;
      case 'modal-save':if(modal?.saveRun)modal.saveRun();break;
      case 'modal-dismiss':modal=null;render();if(modalFocus)setTimeout(()=>document.querySelector(`[data-action="${modalFocus}"]`)?.focus(),0);break;
    }
  });
  $('app').addEventListener('submit',event=>{if(event.target.id!=='why-form')return;event.preventDefault();const value=$('why-input')?.value.trim();if(!value)return;whyAnswer=value;render();$('why-input')?.focus();});
  let gesture=null;
  document.addEventListener('touchstart',event=>{
    if(!['node','search','review','community'].includes(view)||modal||event.touches.length!==1||event.target.closest('input,textarea,select')||(['node','search'].includes(view)&&event.target.closest('button:not(.emotion-orb)'))){gesture=null;return;}
    const t=event.touches[0],doc=document.scrollingElement;
    gesture={x:t.clientX,y:t.clientY,page:view,top:window.scrollY<=3,bottom:window.scrollY+innerHeight>=doc.scrollHeight-3,home:view==='node'&&activeId===book?.root.id};
  },{passive:true});
  document.addEventListener('touchmove',event=>{
    if(!gesture||event.touches.length!==1)return;
    const t=event.touches[0],dx=t.clientX-gesture.x,dy=t.clientY-gesture.y,horizontal=Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)*1.3,vertical=Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)*1.4;
    if((horizontal&&(gesture.home||gesture.page==='review'||gesture.page==='community'))||(vertical&&((gesture.page==='node'&&gesture.top&&dy>0)||(gesture.page==='review'&&gesture.top&&dy>0)||(gesture.page==='search'&&gesture.bottom&&dy<0))))event.preventDefault();
  },{passive:false});
  document.addEventListener('touchend',event=>{
    if(!gesture||!event.changedTouches.length)return;
    const g=gesture;gesture=null;const t=event.changedTouches[0],dx=t.clientX-g.x,dy=t.clientY-g.y,sensitivity=db.preferences?.swipeSensitivity,threshold=sensitivity==='easy'?42:sensitivity==='deliberate'?86:65;
    if(Math.abs(dx)>threshold&&Math.abs(dx)>Math.abs(dy)*1.3){
      if(g.home&&view==='node')cycle(dx<0?1:-1,true);
      else if(g.page==='review'&&view==='review')go('community');
      else if(g.page==='community'&&view==='community')go('review');
    }else if(Math.abs(dy)>65&&Math.abs(dy)>Math.abs(dx)*1.4){
      if(g.page==='node'&&view==='node'&&g.top&&dy>0)openSearch();
      else if(g.page==='node'&&view==='node'&&g.home&&g.top&&dy<0)openReview();
      else if(g.page==='search'&&view==='search'&&g.bottom&&dy<0)closeSearchToHome();
      else if(g.page==='review'&&view==='review'&&g.top&&dy>0){resetRoot();go('node');}
    }
  },{passive:true});
  document.addEventListener('touchcancel',()=>{gesture=null;});
  document.addEventListener('keydown',event=>{
    if(modal&&event.key==='Tab'){const targets=[...document.querySelectorAll('.dialog button')];const at=targets.indexOf(document.activeElement);if(event.shiftKey&&at===0){event.preventDefault();targets.at(-1)?.focus();}else if(!event.shiftKey&&at===targets.length-1){event.preventDefault();targets[0]?.focus();}return;}
    if(event.key==='Escape'){event.preventDefault();back();return;}
    if(event.target.id==='search'&&event.key==='Enter'&&!event.isComposing){const match=T.search(book.root,query).find(x=>x.path.length===1);if(match){event.preventDefault();enter(match.node.id,true);query='';}return;}
    if(event.target.closest('input,textarea')||modal)return;
    if(view==='node'&&activeId===book.root.id&&['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();cycle(event.key==='ArrowLeft'?-1:1);}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDraft();});
  window.addEventListener('pagehide',saveDraft);
  render();
})();




