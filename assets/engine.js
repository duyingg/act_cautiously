(function(root){
  'use strict';
  const copy=x=>JSON.parse(JSON.stringify(x));
  const normalize=s=>String(s||'').normalize('NFKC').trim().toLowerCase();
  const seeds=[
  {
    "id": "angry",
    "title": "生气",
    "keywords": "愤怒,火大,恼火",
    "advice": "",
    "warning": "尽量发泄出来，闷着反倒会酿成大问题，但尽量不要对着亲人。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "anxious",
    "title": "焦虑",
    "keywords": "担心,慌乱,紧张,不安",
    "advice": "",
    "warning": "放轻松，不需要把事情做到最好，只需要发挥出原本的水平，就足够了。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "excited",
    "title": "兴奋",
    "keywords": "激动,自信,冲动,开心",
    "advice": "",
    "warning": "乐极生悲，越是兴奋，越容易因为因此而酿成大祸。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "tired",
    "title": "疲惫",
    "keywords": "疲劳,困倦,累,没精神",
    "advice": "",
    "warning": "歇一歇吧，或者做一些机械、重复的事情，比如说整理相册。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "irritable",
    "title": "烦躁",
    "keywords": "心烦,焦躁,不耐烦,坐立不安",
    "advice": "",
    "warning": "既然闲不下来，那不妨做一次大扫除，或者有氧锻炼如何？",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "afraid",
    "title": "害怕",
    "keywords": "恐惧,担心危险,不敢",
    "advice": "",
    "warning": "听一些自己常听的音乐，找朋友聊聊天，总之一定要让自己干点什么。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "low",
    "title": "低落",
    "keywords": "沮丧,难过,失落,不开心",
    "advice": "",
    "warning": "人在陷入低谷的时候，常会陷入报复性行为，但这往往并不是刚需。",
    "actions": [],
    "private": false,
    "parentId": null
  },
  {
    "id": "downfall",
    "title": "堕落",
    "keywords": "放纵,自暴自弃,摆烂,失控,越陷越深",
    "advice": "",
    "warning": "能沦落到堕落这一环节，一定是哪个环节出现了差错。多问问自己的心，究竟是发生了什么。",
    "actions": [],
    "private": false,
    "parentId": null
  }
];
  function initial(){return {version:2,branches:copy(seeds),lastPublicId:'angry',customized:false};}
  function visible(p){return p.branches.filter(x=>!x.private);}
  function search(p,query){
    const q=normalize(query);if(!q)return [];
    return p.branches.map((b,index)=>{
      const title=normalize(b.title),keys=String(b.keywords||'').split(/[,，\n、]/).map(normalize).filter(Boolean),tokens=[title,...keys];
      const score=title===q?100:title.includes(q)?70:q.includes(title)?60:tokens.some(k=>k===q)?50:tokens.some(k=>k.includes(q)||q.includes(k))?30:0;
      return {b,score,index};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.b);
  }
  function validate(b){
    if(!String(b.title||'').trim())return '给这个状态起个名字';
    if(b.title.trim().length>40)return '名字最多 40 个字';
    return null;
  }
  const api={copy,initial,visible,search,validate};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.Shenxing=api;
})(typeof window!=='undefined'?window:globalThis);
