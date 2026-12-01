(function(root){
  'use strict';
  const copy=x=>JSON.parse(JSON.stringify(x));
  function walk(node,visit,parent=null,path=[]){visit(node,parent,path);for(const child of node.children||[])walk(child,visit,node,[...path,node]);}
  function find(tree,id){let found=null;walk(tree,n=>{if(n.id===id)found=n;});return found;}
  function pathTo(tree,id){let result=null;walk(tree,(node,parent,path)=>{if(node.id===id)result=[...path,node];});return result;}
  function validate(tree){
    const seen=new Set();let problem=null;
    function check(node,depth=0){
      if(depth>64||seen.size>=2000){problem='这棵树太大，最多 2000 个节点、64 层';return;}
      if(!node||typeof node.id!=='string'||!node.id||seen.has(node.id)){problem='每个节点必须有唯一标识，不能共享或形成循环';return;}
      seen.add(node.id);
      if(typeof node.title!=='string'||!node.title.trim()||node.title.length>60){problem='每个节点需要 1–60 字的名字';return;}
      for(const key of ['body','warning','keywords'])if(node[key]!=null&&typeof node[key]!=='string'){problem='节点的内容必须是文字';return;}
      if(node.private!=null&&typeof node.private!=='boolean'){problem='私密标记格式不正确';return;}
      if(!Array.isArray(node.children)){problem='子节点必须直接属于一个父节点';return;}
      for(const child of node.children){check(child,depth+1);if(problem)return;}
    }
    check(tree);if(!problem&&tree.private)problem='根节点不能设为私密';return problem;
  }
  function hidden(tree,id){const path=pathTo(tree,id);return !path||path.some(n=>n.private);}
  function siblings(tree,id){
    const path=pathTo(tree,id);if(!path||path.length<2)return [];
    return path[path.length-2].children.filter(n=>!n.private);
  }
  function search(tree,query){
    const q=String(query||'').normalize('NFKC').trim().toLowerCase();if(!q)return [];
    const matches=[];
    walk(tree,(node,parent,path)=>{
      if(!parent)return;
      const name=node.title.normalize('NFKC').toLowerCase();
      const aliases=String(node.keywords||'').split(/[,，\n、]/).map(s=>s.trim().normalize('NFKC').toLowerCase()).filter(Boolean);
      const score=name===q?100:name.includes(q)?70:q.includes(name)?60:aliases.some(s=>s===q)?50:aliases.some(s=>s.includes(q)||q.includes(s))?30:0;
      if(score)matches.push({node,path,score});
    });
    return matches.sort((a,b)=>b.score-a.score);
  }
  function fromPersonal(personal){
    const tree={id:'root',title:'我现在',body:'',warning:'',keywords:'',private:false,children:[]};
    const map=new Map();
    for(const branch of personal.branches){
      map.set(branch.id,{id:'branch-'+branch.id,title:branch.title,body:branch.advice||'',warning:branch.warning||'',keywords:branch.keywords||'',private:!!branch.private,children:(branch.actions||[]).map((action,index)=>({id:'branch-'+branch.id+'-action-'+index+'-'+action.id,title:action.title,body:action.script||'',warning:'',keywords:'',private:false,children:[]}))});
    }
    for(const branch of personal.branches){
      const node=map.get(branch.id),parent=map.get(branch.parentId);
      // Older data stores branch links; reject cycles before rebuilding ownership.
      let ancestor=branch,cycle=false;const checked=new Set();
      while(ancestor&&ancestor.parentId){if(checked.has(ancestor.id)||ancestor.parentId===branch.id){cycle=true;break;}checked.add(ancestor.id);ancestor=personal.branches.find(b=>b.id===ancestor.parentId);}
      if(parent&&parent!==node&&!cycle)parent.children.push(node);else tree.children.push(node);
    }
    const problem=validate(tree);if(problem)throw Error(problem);return tree;
  }
  // Signatures identify text shipped by older versions without keeping that copy in the app.
  const legacyPreset={
    calm:['28:6048f080','15:6ecd2f68','message:发消息:21:bde27653','work:提交东西:19:59d9dbf6'],
    angry:['26:b3e7884e','24:b6cc5608','reply:回复一个人:40:32635476','decide:做决定:24:7824dcad'],
    anxious:['33:4327604d','19:820a77c9','ask:问清楚一件事:23:59f4cfe4','task:开始做事:24:a0ce8ebe'],
    excited:['36:a68b5807','19:f0cfe1bc','buy:买东西:23:cce502c2','promise:答应别人:24:16af71cc'],
    tired:['31:2bf8f9c2','22:405e26b0','send:发送或提交:31:6e962bb6','decline:拒绝新任务:28:c9eec305'],
    low:['31:96b70b55','17:7036d002','talk:找人聊聊:29:a2fca01b','small:继续做事:29:f7d278eb'],
    afraid:['28:7ee32e00','26:b37f3c3a','check:确认安全:25:f050ea81'],
    wronged:['20:915cba28','24:de879616','explain:表达感受:26:10ecf30'],
    lonely:['23:4768ca0a','18:ccf550f5','reach:联系一个人:21:6fa20bce'],
    shame:['22:640b8d88','18:cc8dd3c8','repair:处理一件事:28:8165d901'],
    guilt:['24:f0f54e1d','14:66692439','apologize:道歉或补救:31:efbbbb65'],
    confused:['23:41c0ccb4','15:becb1e8c','clarify:问清关键点:27:2cb638f3'],
    jealous:['27:600c645f','23:61bd42e2','name:说出在意的事:23:899eee79'],
    numb:['26:4564de7','15:963e2098','ground:照顾当下:23:2fa93344'],
    stressed:['25:45113c13','24:d1c56e23','prioritize:排一个先后:31:ae79a8c2'],
    longing:['43:c1d1b41a','33:6503d4e9','message:写一条消息:32:f8017ef3'],
    resentful:['28:b5fb4394','31:eea7bfb8','state:说清诉求:34:381c1281'],
    crying:['32:a13220fe','29:66bfd9ea','ask:请人陪一会儿:29:88fa9316'],
    lust:['39:3464c13','52:8d7c6d16','pause:先暂停联系:36:1b8da4fd'],
    greed:['40:61dfe7cb','35:9d114d4e','limit:设定上限:37:bc2613b5'],
    downfall:['48:f2ac730a','41:e3ff47d6','restart:做一个小恢复:36:c10f7355']
  };
  function signature(value){const s=String(value||'');let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return s.length+':'+(h>>>0).toString(16);}
  function removeLegacyPresets(tree){
    const next=copy(tree);let changed=false;
    for(const node of next.children||[]){
      const id=node.id.startsWith('branch-')?node.id.slice(7):'',old=legacyPreset[id];if(!old)continue;
      if(signature(node.body)===old[0]){node.body='';changed=true;}
      if(signature(node.warning)===old[1]){node.warning='';changed=true;}
      node.children=node.children.filter(child=>{
        const match=old.slice(2).some((item,index)=>{const [actionId,title,...parts]=item.split(':');return child.id===`branch-${id}-action-${index}-${actionId}`&&child.title===title&&signature(child.body)===parts.join(':')&&!child.warning&&!child.keywords&&!child.private&&child.children.length===0;});
        if(match)changed=true;return !match;
      });
    }
    return {root:next,changed};
  }
  function update(tree,id,values){
    const next=copy(tree),node=find(next,id);if(!node)throw Error('节点不存在');
    // Content changes cannot alter ownership or touch sibling/child content.
    for(const key of ['title','body','warning','keywords','private'])if(Object.prototype.hasOwnProperty.call(values,key))node[key]=values[key];
    const problem=validate(next);if(problem)throw Error(problem);return next;
  }
  function remove(tree,id){
    if(tree.id===id)throw Error('不能删除根节点');
    const next=copy(tree);walk(next,node=>{node.children=node.children.filter(child=>child.id!==id);});return next;
  }
  function insert(tree,parentId,node,index=null){
    const next=copy(tree),parent=find(next,parentId);if(!parent)throw Error('原来的父节点已经不存在');
    parent.children.splice(index==null?parent.children.length:Math.max(0,Math.min(index,parent.children.length)),0,copy(node));
    const problem=validate(next);if(problem)throw Error(problem);return next;
  }
  function take(tree,id){
    const path=pathTo(tree,id);if(!path||path.length<2)throw Error('不能删除根节点');
    const parent=path[path.length-2];return {root:remove(tree,id),undo:{parentId:parent.id,index:parent.children.findIndex(n=>n.id===id),node:copy(path[path.length-1])}};
  }
  function reorder(tree,parentId,id,direction){
    const next=copy(tree),parent=find(next,parentId);if(!parent)throw Error('父节点不存在');
    const list=parent.children.filter(n=>!n.private),at=list.findIndex(n=>n.id===id),to=at+direction;
    if(at<0||to<0||to>=list.length)return next;
    const ia=parent.children.findIndex(n=>n.id===list[at].id),ib=parent.children.findIndex(n=>n.id===list[to].id);
    [parent.children[ia],parent.children[ib]]=[parent.children[ib],parent.children[ia]];return next;
  }
  function readBackup(raw){
    if(typeof raw!=='string'||raw.length>8000000)throw Error('备份文件过大');
    let data;try{data=JSON.parse(raw);}catch(e){throw Error('不是有效的 JSON 备份');}
    let root=data?.treebook?.root;
    if(!root&&data?.personal?.branches)root=fromPersonal(data.personal);
    if(!root)throw Error('文件里没有三思而后行的预设树');
    const problem=validate(root);if(problem)throw Error(problem);
    const builtInSetVersion=Number(data?.treebook?.builtInSetVersion)||0;
    const defaultWarningVersion=Number(data?.treebook?.defaultWarningVersion)||0;
    return {version:4,root:removeLegacyPresets(root).root,customized:true,...(builtInSetVersion>0?{builtInSetVersion}:{}),...(defaultWarningVersion>0?{defaultWarningVersion}:{})};
  }
  function stats(tree){let nodes=0;walk(tree,()=>nodes++);return {nodes,states:tree.children.filter(n=>!n.private).length};}
  const api={copy,walk,find,pathTo,validate,hidden,siblings,search,fromPersonal,removeLegacyPresets,update,remove,insert,take,reorder,readBackup,stats};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShenxingTree=api;
})(typeof window!=='undefined'?window:globalThis);

