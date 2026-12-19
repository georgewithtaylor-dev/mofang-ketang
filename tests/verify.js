'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const Engine = require('../js/cube-engine.js');
const Lessons = require('../js/lessons.js');

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error('❌ FAIL:', msg);
  }
}

console.log('=== 1. 魔方引擎数学不变量校验 ===');
const s0 = Engine.createSolved();
assert(Engine.isSolved(s0), '初始态必须为已还原');
assert(Engine.getSticker(s0, 0, 1, 0, 'U') === 'Y', '顶面中心必须为黄');
assert(Engine.getSticker(s0, 0, -1, 0, 'D') === 'W', '底面中心必须为白');
assert(Engine.getSticker(s0, 0, 0, 1, 'F') === 'B', '前面中心必须为蓝');
assert(Engine.getSticker(s0, 0, 0, -1, 'B') === 'G', '后面中心必须为绿');
assert(Engine.getSticker(s0, 1, 0, 0, 'R') === 'R', '右面中心必须为红');
assert(Engine.getSticker(s0, -1, 0, 0, 'L') === 'O', '左面中心必须为橙');
assert(s0.length === 26, '外层块数量必须为 26');

for (const m of ['R', 'L', 'U', 'D', 'F', 'B']) {
  const st = Engine.createSolved();
  for (let i = 0; i < 4; i++) Engine.applyMove(st, m);
  assert(Engine.isSolved(st), `${m} 连转 4 次必须复原`);
}

for (const [name, alg, order] of [
  ['上勾下回', "R U R' U'", 6],
  ['右手小鱼', "R U R' U R U2 R'", 6],
  ['左手小鱼', "L' U' L U' L' U2 L", 6],
  ['Ua 逆时针三棱换', "R U' R U R U R U' R' U' R2", 3],
  ['Ub 顺时针三棱换', "R2 U R U R' U' R' U' R' U R'", 3],
  ['Aa 角换双眼', "R' F R' B2 R F' R' B2 R2", 3]
]) {
  const st = Engine.createSolved();
  for (let i = 0; i < order; i++) Engine.applyAlg(st, alg);
  assert(Engine.isSolved(st), `${name} 连做 ${order} 次必须复原`);
}

console.log('\n=== 2. 第 0 步认字母（无整体转）校验 ===');
assert(Array.isArray(Lessons.LETTER_RULES) && Lessons.LETTER_RULES.length === 3, '应有 3 条符号规则卡');
assert(Array.isArray(Lessons.LETTER_GROUPS) && Lessons.LETTER_GROUPS.length === 6, '应恰有 6 组面字母（无 y/x/z）');
for (const grp of Lessons.LETTER_GROUPS) {
  assert(!['x', 'y', 'z'].includes(grp.face), `认字母页不得包含整体转 ${grp.face}`);
  assert(grp.moves.length > 0, `字母组 ${grp.face} 须有动作`);
  for (const mv of grp.moves) {
    assert(!!Engine.MOVE_INFO[mv], `字母演示指令 ${mv} 必须有通俗中文说明`);
    const st = Engine.createSolved();
    Engine.applyMove(st, mv);
    assert(!Engine.isSolved(st), `字母演示指令 ${mv} 应改变魔方状态`);
  }
}

console.log('\n=== 3. 全部 7 步 23 张图卡前置/后置/无整体转/高亮块校验 ===');
assert(Lessons.LESSONS.length === 7, '取消小花后应恰有 7 大步');
let totalCases = 0;

for (const lesson of Lessons.LESSONS) {
  const gs = Lessons.getLessonGoalState(lesson);
  assert(!!lesson.goalView && !!lesson.goalShort, `第 ${lesson.id} 步须配置完成目标视图和短标签`);
  if (lesson.id === 1) assert(Engine.checkWhiteCross(gs) && lesson.goalBottomMirror === true, '第 1 步目标态应为白十字且带底面托盘');
  if (lesson.id === 2) assert(Engine.checkBottomLayer(gs) && lesson.goalBottomMirror === true, '第 2 步目标态应为全白底面且带底面托盘');
  if (lesson.id === 3) assert(Engine.checkF2L(gs), '第 3 步目标态应为前两层完成');
  if (lesson.id === 4) assert(Engine.checkF2L(gs) && Engine.checkYellowCross(gs), '第 4 步目标态应为黄十字');
  if (lesson.id === 5) assert(Engine.checkF2L(gs) && Engine.checkYellowTop(gs), '第 5 步目标态应为顶面全黄');
  if (lesson.id === 6) assert(Engine.checkF2L(gs) && Engine.checkYellowTop(gs) && Engine.getTopCornerEyes(gs).length === 4, '第 6 步目标态应为四面双眼');
  if (lesson.id === 7) assert(Engine.isSolved(gs), '第 7 步目标态应为六面还原');

  for (const c of lesson.cases) {
    totalCases++;
    const before = Lessons.getCaseInitialState(c);
    const after = Engine.cloneState(before);
    Engine.applyAlg(after, c.moves);
    const tag = `[第${lesson.id}步 ${c.id} ${c.title}]`;

    assert(!c.cardArrows, `${tag} 情况示意图已要求取消箭头`);
    assert(c.moveList.length > 0, `${tag} 必须有至少 1 步动画`);
    for (const mv of c.moveList) {
      assert(!['x', 'y', 'z'].includes(mv[0]), `${tag} 公式不得含整体转指令: ${mv}`);
      assert(!!Engine.MOVE_INFO[mv], `${tag} 指令 ${mv} 必须有通俗中文标签`);
      assert(Lessons.LETTER_GROUPS.some(g => g.face === mv[0]), `${tag} 指令 ${mv} 所属面须在第 0 步出现`);
    }

    const keys = Object.keys(Lessons.getCaseFocusKeys(lesson, c));
    assert(keys.length > 0 && keys.length <= 6, `${tag} 移动高亮块数量须合理(1~6)，实际=${keys.length}`);
    console.log(`  第${lesson.id}步 ${c.id.padEnd(13)} ${c.moves.padEnd(32)} 高亮块=${keys.length}`);

    if (lesson.id === 1) {
      assert(!Engine.checkWhiteCross(before), `${tag} 初始白十字应差 1 瓣`);
      assert(Engine.checkWhiteCross(after), `${tag} 完成后白十字应全部对齐`);
    } else if (lesson.id === 2) {
      assert(!Engine.checkBottomLayer(before), `${tag} 初始底角应未完成`);
      assert(Engine.checkBottomLayer(after), `${tag} 完成后底层应全部完成`);
      if (c.id === 's2-right') assert(Engine.getSticker(before, 1, 1, 1, 'R') === 'W', `${tag} 初始白朝右`);
      if (c.id === 's2-front') assert(Engine.getSticker(before, 1, 1, 1, 'F') === 'W', `${tag} 初始白朝前`);
      if (c.id === 's2-top') assert(Engine.getSticker(before, 1, 1, 1, 'U') === 'W', `${tag} 初始白朝上`);
      if (c.id === 's2-stuck') assert(Engine.getSticker(before, 1, -1, 1, 'R') === 'W' || Engine.getSticker(before, 1, -1, 1, 'F') === 'W', `${tag} 初始白角卡底层`);
    } else if (lesson.id === 3) {
      assert(Engine.checkBottomLayer(before), `${tag} 初始底层必已完成`);
      assert(!Engine.checkF2L(before), `${tag} 初始前两层应未完成`);
      if (c.id === 's3-right') {
        assert(Engine.getSticker(before, 0, 1, 1, 'F') === Engine.getSticker(before, 0, 0, 1, 'F'), `${tag} 前色须对齐`);
        assert(Engine.getSticker(before, 0, 1, 1, 'U') === Engine.getSticker(before, 1, 0, 0, 'R'), `${tag} 顶色须对齐右面`);
        assert(Engine.checkF2L(after), `${tag} 完成后前两层应全部完成`);
      } else if (c.id === 's3-left') {
        assert(Engine.getSticker(before, 0, 1, 1, 'F') === Engine.getSticker(before, 0, 0, 1, 'F'), `${tag} 前色须对齐`);
        assert(Engine.getSticker(before, 0, 1, 1, 'U') === Engine.getSticker(before, -1, 0, 0, 'L'), `${tag} 顶色须对齐左面`);
        assert(Engine.checkF2L(after), `${tag} 完成后前两层应全部完成`);
      } else if (c.id === 's3-stuck') {
        const frBefore = Engine.getCubie(before, 1, 0, 1);
        assert(frBefore.c.F === 'R' && frBefore.c.R === 'B', `${tag} 初始 FR 须为翻转的蓝红棱`);
        assert(Engine.checkBottomLayer(after), `${tag} 顶出后底层仍完好`);
        const frAfter = Engine.getCubie(after, 1, 0, 1);
        assert(!(frAfter.c.F === 'R' && frAfter.c.R === 'B'), `${tag} 坏棱须已被顶出`);
      }
    } else if (lesson.id === 4) {
      assert(Engine.checkF2L(before) && Engine.checkF2L(after), `${tag} 须保持前两层完好`);
      if (c.id === 's4-line' || c.id === 's4-l') assert(Engine.checkYellowCross(after), `${tag} 完成后必出黄十字`);
      if (c.id === 's4-dot') {
        const ycAfter = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([x, z]) => Engine.getSticker(after, x, 1, z, 'U') === 'Y').length;
        assert(ycAfter === 2, `${tag} 完成后应出 2 条黄棱`);
      }
    } else if (lesson.id === 5) {
      assert(Engine.checkF2L(before) && Engine.checkYellowCross(before), `${tag} 初始须保持 F2L + 黄十字`);
      assert(Engine.checkF2L(after) && Engine.checkYellowCross(after), `${tag} 完成后须保持 F2L + 黄十字`);
      if (c.id === 's5-sune' || c.id === 's5-antisune') assert(Engine.checkYellowTop(after), `${tag} 完成后顶面应全黄`);
      else assert(Engine.getYellowCornerCount(after) === 1, `${tag} 完成后必变小鱼`);
    } else if (lesson.id === 6) {
      assert(Engine.checkF2L(before) && Engine.checkYellowTop(before), `${tag} 初始须保持 F2L + 全黄顶`);
      assert(Engine.checkF2L(after) && Engine.checkYellowTop(after), `${tag} 完成后须保持 F2L + 全黄顶`);
      const eb = Engine.getTopCornerEyes(before), ea = Engine.getTopCornerEyes(after);
      if (c.id === 's6-back') assert(eb.length === 1 && eb[0].face === 'B' && ea.length === 4, `${tag} 后双眼须变四面双眼`);
      if (c.id === 's6-none') assert(eb.length === 0 && ea.length === 1, `${tag} 无双眼须变一对双眼`);
    } else if (lesson.id === 7) {
      assert(Engine.checkF2L(before) && Engine.checkYellowTop(before), `${tag} 初始须保持 F2L + 全黄顶`);
      assert(Engine.getTopCornerEyes(before).length === 4, `${tag} 初始须四面双眼`);
      if (c.id === 's7-ua' || c.id === 's7-ub') assert(Engine.isSolved(after), `${tag} 完成后必须 100% 还原`);
    }
  }
}

console.log('\n=== 3.5 情况顺序、过渡标签、U2 衔接与虚线跳转按钮校验 ===');
const byId = (lid) => Lessons.getLessonById(lid);
const labelsOf = (lid, cid) => {
  const l = byId(lid);
  const c = l.cases.find(x => x.id === cid);
  return (c.hintJumps || []).map(j => Lessons.getHintJumpLabel(l, j));
};

// 第2步 底角：2143
assert(JSON.stringify(byId(2).cases.map(c => c.id)) === JSON.stringify(['s2-front', 's2-right', 's2-stuck', 's2-top']), '第2步顺序须为 2143: front, right, stuck, top');

// 第3步 中层：132、角标过渡、s3-stuck + U2 => 直接解决 s3-right、按钮“跳转情况1”
assert(JSON.stringify(byId(3).cases.map(c => c.id)) === JSON.stringify(['s3-right', 's3-stuck', 's3-left']), '第3步顺序须为 132: right, stuck, left');
const s3Stuck = byId(3).cases[1];
assert(s3Stuck.cardTag === '过渡', '第3步卡在中层角标须为「过渡」');
assert(s3Stuck.moves.endsWith('U2'), '第3步卡在中层公式末尾须含 U2');
{
  const st = Lessons.getCaseInitialState(s3Stuck);
  Engine.applyAlg(st, s3Stuck.moves);
  Engine.applyAlg(st, byId(3).cases[0].moves);
  assert(Engine.checkF2L(st), '第3步情况2(含U2)做完后直接接情况1须完成前两层');
}
assert(JSON.stringify(labelsOf(3, 's3-stuck')) === JSON.stringify(['跳转情况1']), '第3步情况2按钮须为「跳转情况1」');

// 第4步 黄十字：231、s4-dot + U2 => 直接成左上小拐角并衔接 s4-l 完成黄十字、按钮“跳转情况1”
assert(JSON.stringify(byId(4).cases.map(c => c.id)) === JSON.stringify(['s4-l', 's4-dot', 's4-line']), '第4步顺序须为 231: l, dot, line');
const s4Dot = byId(4).cases[1];
assert(s4Dot.moves.endsWith('U2'), '第4步只有黄点公式末尾须含 U2');
{
  const st = Lessons.getCaseInitialState(s4Dot);
  Engine.applyAlg(st, s4Dot.moves);
  assert(Engine.getSticker(st, -1, 1, 0, 'U') === 'Y' && Engine.getSticker(st, 0, 1, -1, 'U') === 'Y', '第4步只有黄点(含U2)做完后须精确成左上小拐角');
  Engine.applyAlg(st, byId(4).cases[0].moves);
  assert(Engine.checkYellowCross(st) && Engine.checkF2L(st), '第4步只有黄点(含U2)直接接情况1须完成黄十字');
}
assert(JSON.stringify(labelsOf(4, 's4-dot')) === JSON.stringify(['跳转情况1']), '第4步情况2按钮须为「跳转情况1」');

// 第5步 小鱼：情况3/4 均有两个跳转按钮
assert(JSON.stringify(labelsOf(5, 's5-zero')) === JSON.stringify(['跳转情况1', '跳转情况2']), '第5步情况3按钮须为 跳转情况1 / 跳转情况2');
assert(JSON.stringify(labelsOf(5, 's5-two')) === JSON.stringify(['跳转情况1', '跳转情况2']), '第5步情况4按钮须为 跳转情况1 / 跳转情况2');

// 第6步 双眼：情况2
assert(JSON.stringify(labelsOf(6, 's6-none')) === JSON.stringify(['将双眼转到后面，跳转情况1']), '第6步情况2按钮须为「将双眼转到后面，跳转情况1」');

// 第7步 还原：情况3
assert(JSON.stringify(labelsOf(7, 's7-none')) === JSON.stringify(['将同色面转到后面，跳转情况1', '将同色面转到后面，跳转情况2']), '第7步情况3按钮须拆为两个且文案准确');

console.log('\n=== 3.5 转动符号与顺逆提示校验 ===');
const baseFaces = ['R', 'L', 'U', 'D', 'F', 'B'];
for (const face of baseFaces) {
  const cw = Engine.MOVE_INFO[face];
  const ccw = Engine.MOVE_INFO[face + "'"];
  const dbl = Engine.MOVE_INFO[face + '2'];
  assert(cw && cw.arrow === '↻' && cw.label.endsWith('↻') && cw.tip === '顺', `${face} 须为 ↻ / 顺`);
  assert(ccw && ccw.arrow === '↺' && ccw.label.endsWith('↺') && ccw.tip === '逆', `${face}' 须为 ↺ / 逆`);
  assert(dbl && dbl.arrow === '↻²' && dbl.tip === '顺两下', `${face}2 须为 ↻² / 顺两下`);
  for (const [k, item] of [[face, cw], [face + "'", ccw], [face + '2', dbl]]) {
    assert(!/[↑↓←→⇅⇄]/.test(item.arrow) && !/[↑↓←→⇅⇄]/.test(item.label), `${k} 不得含上下左右箭头`);
  }
}
for (const [k, item] of Object.entries(Engine.MOVE_INFO)) {
  assert(!/[↑↓←→⇅⇄]/.test(item.arrow) && !/[↑↓←→⇅⇄]/.test(item.label), `MOVE_INFO[${k}] 不得含上下左右箭头`);
  assert(!/[勾翻回]/.test(item.tip), `MOVE_INFO[${k}].tip 不得含 勾/翻/回`);
}

console.log('\n=== 4. 全站体量统计 ===');
const root = path.resolve(__dirname, '..');
const siteFiles = [
  'index.html',
  'css/style.css',
  'js/cube-engine.js',
  'js/lessons.js',
  'js/cards-svg.js',
  'js/sound.js',
  'js/cube-3d.js',
  'js/app.js'
];
let totalRaw = 0;
let totalGzip = 0;
for (const rel of siteFiles) {
  const buf = fs.readFileSync(path.join(root, rel));
  const gz = zlib.gzipSync(buf);
  totalRaw += buf.length;
  totalGzip += gz.length;
  console.log(`  ${rel.padEnd(22)} raw: ${(buf.length / 1024).toFixed(2).padStart(6)} KB  |  gzip: ${(gz.length / 1024).toFixed(2).padStart(5)} KB`);
}
console.log(`  总计 (${siteFiles.length} 个文件):       raw: ${(totalRaw / 1024).toFixed(2).padStart(6)} KB  |  gzip: ${(totalGzip / 1024).toFixed(2).padStart(5)} KB`);

console.log(`\n共校验 ${Lessons.LESSONS.length} 关、${totalCases} 张图卡，断言通过: ${passed}，失败: ${failed}`);
if (failed > 0) process.exit(1);
