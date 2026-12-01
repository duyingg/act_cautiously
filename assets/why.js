(function(root){
  'use strict';
  const adjectives=new Set('开心 快乐 高兴 幸福 自由 健康 漂亮 美丽 优秀 强大 自信 勇敢 平静 冷静 轻松 安稳 安全 舒服 舒适 富有 有钱 富裕 成功 满足 温柔 独立 清醒 难过 伤心 孤独 焦虑 疲惫 生气 愉快 充实 清闲 安心 稳定 完美 重要 年轻 成熟 放松 兴奋 低落 害怕 委屈 羞愧 内疚 困惑 嫉妒 麻木 压力 思念 不甘 贪婪 堕落'.split(' '));
  const singleAdjectives=new Set('好 美 强 稳 累 忙 富 穷 胖 瘦 高 低 冷 热 快 慢 静 难 易 远 近 甜 苦');
  function isAdjectiveStart(value){
    let s=String(value||'').trim();
    s=s.replace(/^(很|更|更加|非常|比较|特别|十分|不太|不够|不)/,'');
    const two=Array.from(s).slice(0,2).join('');
    return adjectives.has(two)||singleAdjectives.has(Array.from(s)[0]);
  }
  function question(value){const answer=String(value||'').trim();return answer?'你为什么'+(isAdjectiveStart(answer)||/^(不想|想要|想|要)/.test(answer)?'':'想要')+answer:'你想要做什么?';}
  const api={isAdjectiveStart,question};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShenxingWhy=api;
})(typeof window!=='undefined'?window:globalThis);
