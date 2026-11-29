// 游戏核心逻辑自动化模拟测试（轻量 DOM stub，不依赖浏览器）
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const base = __dirname;
const html = fs.readFileSync(path.join(base, '24点挑战赛.html'), 'utf-8');
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const main = scripts.find(s => s.includes('const BANK'));
const bankText = scripts.find(s => s.startsWith('{"L1"'));
if (!main || !bankText) throw new Error('未能提取主脚本或题库');

const store = {};
function El(id) {
  return {
    id, innerHTML: '', textContent: '', className: '', style: {},
    classList: { add() {}, remove() {}, contains() { return false; } },
    appendChild() {}, remove() {},
  };
}
const document = {
  getElementById(id) {
    if (!store[id]) store[id] = El(id);
    if (id === 'bank-data') store[id].textContent = bankText;
    return store[id];
  },
  querySelectorAll() { return []; },
  createElement() { return El('tmp'); },
  body: { appendChild() {} },
};
let saved = null;
const ctx = vm.createContext({
  document,
  window: {},
  localStorage: {
    getItem() { return saved; },
    setItem(k, v) { saved = v; },
  },
  confirm: () => true,
  setInterval: () => 1, clearInterval: () => {},
  setTimeout: () => 1, clearTimeout: () => {},
  console,
});

const tests = String.raw`
/* ---------- 测试用例 ---------- */
let pass = 0, fail = 0;
function ok(cond, name){ if(cond){pass++;console.log('  ✅ '+name);} else {fail++;console.log('  ❌ '+name);} }

console.log('\n[1] 全量题库加载');
ok(ALL.length>=1300, '全量题库 '+ALL.length+' 道（三级 '+BANK.L1.length+'/'+BANK.L2.length+'/'+BANK.L3.length+'）');
ok(BANK.L3.filter(q=>q.hard).length>=500, '特训难题 '+BANK.L3.filter(q=>q.hard).length+' 道');
ok(ALL.every(q=>q.steps.length===3 && q.steps[2][3]===24), '所有主解法三步且结果为 24');
ok(ALL.every(q=>q.h1&&q.h2&&q.tags.length>0), '所有题目已生成思路标签与三层提示');

console.log('\n[2] 逐步合并玩法（按标准解法完整走一遍）');
ui.level='L3'; ui.mode='drill'; startGame();
const q=G.q;
ok(G.cards.length===4, '开局 4 张牌：'+q.n.join(','));
ok(G.q.h1 && G.q.h2, '题目带思路方向与第一层提示文案');
const opHtml=document.getElementById('opBox').innerHTML;
ok((opHtml.match(/applyOp\(/g)||[]).length===4 && opHtml.includes("applyOp('*')") && opHtml.includes("applyOp('/')"),
   '四个运算按钮（+ - × ÷）绑定正确');
ok(document.getElementById('cardBox').innerHTML.includes('class="card'), '数字牌已渲染');

// 第一步 + 撤销
const s0=q.steps[0];
let c1=G.cards.find(c=>c.v===s0[0]);
let c2=G.cards.find(c=>c.id!==c1.id && c.v===s0[2]);
G.sel=[c1.id,c2.id];
applyOp(s0[1]==='×'?'*':s0[1]==='÷'?'/':s0[1]);
ok(G.cards.length===3 && G.trail.length===1, '一次合并后剩 3 张牌，记录 1 个步骤');
ok(G.trail[0].r===s0[3], '合并结果 '+G.trail[0].r+' 与标准解法一致');
undo();
ok(G.cards.length===4 && G.trail.length===0, '撤销后恢复 4 张牌、清空步骤');

// 完整走完三步
for(const [x,op,y,r] of q.steps){
  const a=G.cards.find(c=>c.v===x);
  const b=G.cards.find(c=>c.id!==a.id && c.v===y);
  ok(!!a && !!b, '  可找到操作数 '+x+' 和 '+y);
  G.sel=[a.id,b.id];
  applyOp(op==='×'?'*':op==='÷'?'/':op);
}
ok(G.cards.length===1 && G.cards[0].v===24, '三步后只剩一张 24，自动判定成功');
ok(G.finished===true, '触发结算');
ok(document.getElementById('reviewBox').innerHTML.includes('算出来啦'), '弹出成功复盘');
ok(document.getElementById('reviewBox').innerHTML.includes('标准解法三步'), '复盘含标准解法三步');
ok(document.getElementById('reviewBox').innerHTML.includes('思路复盘'), '复盘含思路讲解');
ok(S.totalSolved===1 && S.times.length===1, '成绩已记录（累计解出/用时）');

console.log('\n[3] 运算规则（三年级友好：不出负数、不出分数）');
G.finished=false;
G.cards=[{id:1,v:5},{id:2,v:2},{id:3,v:7},{id:4,v:9}];G.sel=[1,2];G.trail=[];G.stack=[];G.q=q;
applyOp('/');
ok(G.cards.length===4 && G.trail.length===0, '5÷2 除不尽时被拦下，不产生分数');
G.sel=[1,2];applyOp('-');
ok(G.cards.length===3 && G.trail[0].r===3, '自动用大数减小数：5-2=3，不出现负数');

console.log('\n[3b] 思路引导的可行性校验（不给孩子指错方向）');
ok(canMake([1,2,3],8)===true, '1,2,3 确实能凑出 8（(1+3)×2）');
ok(canMake([1,1,1],8)===false, '凑不出的方向不会提示');
ok(canMake([5,5],1)===true, '5÷5=1 这类「凑 1 消掉」也能识别');
ok(BANK.L3.slice(0,25).every(q=>canMake(q.n,24)), '引导求解器与题库一致（25 道难题均可解）');

console.log('\n[4] 三层提示');
G.finished=false;G.hints=0;document.getElementById('hintBox').innerHTML='';
giveHint();giveHint();giveHint();
const hb=document.getElementById('hintBox').innerHTML;
ok(hb.includes('第 1 层')&&hb.includes('第 2 层')&&hb.includes('第 3 层'), '三层提示依次展开');
ok(document.getElementById('hintBtn').textContent==='💡 提示 3/3', '提示计数正确');
giveHint();
ok(document.getElementById('hintBtn').textContent==='💡 提示 3/3', '用满后不越界');

console.log('\n[5] 难题特训出题策略');
ui.level='L3';ui.mode='drill';startGame();
let hardCount=0;
for(let i=0;i<40;i++){ if(pickQuestion().hard) hardCount++; }
ok(hardCount>=28, '40 次抽题中 '+hardCount+' 次命中竞赛难题');
S.wrong['L3|'+G.q.key]={fails:2,solved:0,streak:0};
const wk=Object.keys(S.wrong).filter(k=>k.startsWith('L3|')&&S.wrong[k].fails>0&&!S.mastered.includes(k)).map(k=>k.split('|')[1]);
ok(wk.length===1 && wk[0]===G.q.key, '错题 key 可正确匹配到题库（前缀修复验证）');
let hit=0;for(let i=0;i<40;i++){ if(pickQuestion().key===G.q.key)hit++; }
ok(hit>0, '错题会重新出现在特训中');

console.log('\n[6] 限时竞速倒计时');
ui.mode='speed';startGame();G.leftMs=3000;
const before=G.leftMs;
tick();tick();
ok(G.leftMs===before-400, '倒计时严格递减 400ms（'+before+' → '+G.leftMs+'）');
ok(/%$/.test(document.getElementById('timeFill').style.width||''), '时间条同步更新');
G.leftMs=0;endSpeed();
ok(document.getElementById('reviewBox').innerHTML.includes('时间到'), '时间到弹出竞速小结');

console.log('\n[7] 分组专项');
ok(Object.keys(MODES).length===4 && !!MODES.group, '新增「分组专项」模式');
ok(GROUP_KEYS.length===7, '7 个解题规律组');
ok(GROUP_KEYS.every(g=>GROUP_POOL[g].length>=200),
   '每组题量 ≥200：'+GROUP_KEYS.map(g=>GROUP_POOL[g].length).join('/'));
let routeOK=true;
for(const q of ALL){
  for(const g of q.groups){
    const last=q.routes[g][q.routes[g].length-1];
    const a=last[0],op=last[1],b=last[2];
    let expect;
    if(op==='×'){
      const p=[a,b].sort((x,y)=>x-y).join(',');
      expect=({'3,8':'mul38','4,6':'mul46','2,12':'mul212','1,24':'mul1'})[p]||'other';
    }else expect=({'+':'add','-':'sub','÷':'div'})[op];
    if(expect!==g){routeOK=false;break;}
  }
  if(!routeOK)break;
}
ok(routeOK, '3363 条分组解法与所属规律完全一致');

ui.mode='group';ui.group='div';ui.pace=true;startGame();
ok(G.target===12, '比赛节奏开关：目标 12 秒/题（对应 25 题 / 5 分钟）');
ok(GROUPS[G.groupKey].name==='除法凑 24', '出题按所选规律：'+GROUPS[G.groupKey].name);
ok(G.q.groups.indexOf('div')>=0, '题目确实属于所选组');
const glast=G.q.steps[G.q.steps.length-1];
ok(glast[1]==='÷'&&glast[3]===24, '本题解法确实是「除法凑 24」');
ok(document.getElementById('hudLevel').textContent.indexOf('除法凑 24')>=0, '顶栏显示组名');
for(const [x,op,y,r] of G.q.steps){
  const a=G.cards.find(c=>c.v===x), b=G.cards.find(c=>c.id!==a.id&&c.v===y);
  G.sel=[a.id,b.id];applyOp(op==='×'?'*':op==='÷'?'/':op);
}
ok(G.finished===true, '分组题可正常解出');
ok(groupStat('div').seen===1&&groupStat('div').solved===1, '分组掌握度已记录（已练/做对）');
ok(document.getElementById('reviewBox').innerHTML.indexOf('本组规律')>=0, '复盘强化本组规律');

ui.group='mix';startGame();
ok(ALL.some(q=>q.key===G.q.key), '混合复习从全量题库出题');
ok(G.q.groups.indexOf(G.groupKey)>=0, '混合复习随机切换规律且合法：'+G.groupKey);
S.groups.mul38={seen:5,solved:1,indep:1,times:[]};
S.groups.mul46={seen:5,solved:5,indep:5,times:[]};
ok(weakGroup()==='mul38', '弱组推荐命中正确率最低的组');

console.log('\n结果：'+pass+' 通过 / '+fail+' 失败');
if(fail) throw new Error('存在失败用例');
`;

vm.runInContext(main + '\n' + tests, ctx, { filename: 'game-test.js' });
console.log('\n全部核心逻辑测试通过 ✅');
