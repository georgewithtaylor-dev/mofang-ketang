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

// 1.1 标准配色与手性 (黄顶 U=Y, 白底 D=W, 蓝前 F=B, 绿后 B=G, 红右 R=R, 橙左 L=O)
const s0 = Engine.createSolved();
assert(Engine.isSolved(s0), '初始态必须为已还原');
assert(Engine.getSticker(s0, 0, 1, 0, 'U') === 'Y', '顶面中心必须为黄');
assert(Engine.getSticker(s0, 0, -1, 0, 'D') === 'W', '底面中心必须为白');
assert(Engine.getSticker(s0, 0, 0, 1, 'F') === 'B', '前面中心必须为蓝');
assert(Engine.getSticker(s0, 0, 0, -1, 'B') === 'G', '后面中心必须为绿');
assert(Engine.getSticker(s0, 1, 0, 0, 'R') === 'R', '右面中心必须为红');
assert(Engine.getSticker(s0, -1, 0, 0, 'L') === 'O', '左面中心必须为橙');
assert(s0.length === 26, '外层块数量必须为 26');

// 1.2 单面转 4 次复原
for (const m of ['R', 'L', 'U', 'D', 'F', 'B', 'x', 'y', 'z']) {
  const st = Engine.createSolved();
  for (let i = 0; i < 4; i++) Engine.applyMove(st, m);
  assert(Engine.isSolved(st), `${m} 连转 4 次必须复原`);
}

// 1.3 经典循环阶数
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

console.log('\n=== 2. 全部 8 步图卡前置与后置状态校验 ===');
let totalCases = 0;

for (const lesson of Lessons.LESSONS) {
  for (const c of lesson.cases) {
    totalCases++;
    const before = Lessons.getCaseInitialState(c);
    const after = Engine.cloneState(before);
    Engine.applyAlg(after, c.moves);
    const tag = `[第${lesson.id}步 ${c.id} ${c.title}]`;

    // 验证所有步骤指令合法
    assert(c.moveList.length > 0, `${tag} 必须有至少 1 步动画`);
    for (const mv of c.moveList) {
      assert(!!Engine.MOVE_INFO[mv], `${tag} 指令 ${mv} 必须有通俗中文标签`);
    }

    // 针对每一步验证精确的前置特征与后置结果
    if (lesson.id === 1) {
      assert(Engine.getSticker(before, 0, 1, 0, 'U') === 'Y', `${tag} 初始顶心必为黄`);
      assert(Engine.countDaisyPetals(before) === 3, `${tag} 初始应恰有 3 片白瓣（演示第 4 片）`);
      assert(Engine.countDaisyPetals(after) === 4, `${tag} 完成后顶面应有 4 片白花瓣`);
    } else if (lesson.id === 2) {
      assert(!Engine.checkWhiteCross(before), `${tag} 初始白十字应差 1 瓣`);
      assert(Engine.checkWhiteCross(after), `${tag} 完成后白十字应全部对齐`);
    } else if (lesson.id === 3) {
      assert(!Engine.checkBottomLayer(before), `${tag} 初始底角应未完成`);
      assert(Engine.checkBottomLayer(after), `${tag} 完成后底层应全部完成`);
      if (c.id === 's3-right') assert(Engine.getSticker(before, 1, 1, 1, 'R') === 'W', `${tag} 初始白朝右`);
      if (c.id === 's3-front') assert(Engine.getSticker(before, 1, 1, 1, 'F') === 'W', `${tag} 初始白朝前`);
      if (c.id === 's3-top') assert(Engine.getSticker(before, 1, 1, 1, 'U') === 'W', `${tag} 初始白朝上`);
      if (c.id === 's3-stuck') assert(Engine.getSticker(before, 1, -1, 1, 'R') === 'W' || Engine.getSticker(before, 1, -1, 1, 'F') === 'W', `${tag} 初始白角卡在底层且未朝底`);
    } else if (lesson.id === 4) {
      assert(Engine.checkBottomLayer(before), `${tag} 初始底层必已完成`);
      assert(!Engine.checkF2L(before), `${tag} 初始前两层应未完成`);
      if (c.id === 's4-right') {
        assert(Engine.getSticker(before, 0, 1, 1, 'F') === Engine.getSticker(before, 0, 0, 1, 'F'), `${tag} 顶棱前面颜色须对齐前中心`);
        assert(Engine.getSticker(before, 0, 1, 1, 'U') === Engine.getSticker(before, 1, 0, 0, 'R'), `${tag} 顶棱顶面颜色须对齐右中心`);
        assert(Engine.checkF2L(after), `${tag} 完成后前两层应全部完成`);
      } else if (c.id === 's4-left') {
        assert(Engine.getSticker(before, 0, 1, 1, 'F') === Engine.getSticker(before, 0, 0, 1, 'F'), `${tag} 顶棱前面颜色须对齐前中心`);
        assert(Engine.getSticker(before, 0, 1, 1, 'U') === Engine.getSticker(before, -1, 0, 0, 'L'), `${tag} 顶棱顶面颜色须对齐左中心`);
        assert(Engine.checkF2L(after), `${tag} 完成后前两层应全部完成`);
      } else if (c.id === 's4-stuck') {
        // 确认前右槽里的块被顶出来且底层仍完好
        const frBefore = Engine.getCubie(before, 1, 0, 1);
        const frAfter = Engine.getCubie(after, 1, 0, 1);
        const isFRSwapped = frBefore.c.F !== Engine.getSticker(before, 0, 0, 1, 'F') || frBefore.c.R !== Engine.getSticker(before, 1, 0, 0, 'R');
        assert(isFRSwapped, `${tag} 初始 FR 槽必为错位/翻转棱`);
        assert(Engine.checkBottomLayer(after), `${tag} 顶出后底层仍须完好`);
        // 确认顶层有不含黄色的中层棱
        const topHasNonYellow = [[0, 1, 'F'], [1, 0, 'R'], [0, -1, 'B'], [-1, 0, 'L']].some(([x, z, f]) => {
          return Engine.getSticker(after, x, 1, z, 'U') !== 'Y' && Engine.getSticker(after, x, 1, z, f) !== 'Y';
        });
        assert(topHasNonYellow, `${tag} 顶出后顶层必出现可放入的中层棱`);
        // 额外检查：卡在中层时其余 3 个中层棱是否都完好
        const bC = Engine.getSticker(before, 0, 0, -1, 'B');
        const lC = Engine.getSticker(before, -1, 0, 0, 'L');
        const fC = Engine.getSticker(before, 0, 0, 1, 'F');
        const rC = Engine.getSticker(before, 1, 0, 0, 'R');
        const othersOk =
          Engine.getSticker(before, -1, 0, 1, 'F') === fC && Engine.getSticker(before, -1, 0, 1, 'L') === lC &&
          Engine.getSticker(before, -1, 0, -1, 'B') === bC && Engine.getSticker(before, -1, 0, -1, 'L') === lC &&
          Engine.getSticker(before, 1, 0, -1, 'B') === bC && Engine.getSticker(before, 1, 0, -1, 'R') === rC;
        assert(othersOk, `${tag} 除 FR 外其余 3 个中层槽须已完好`);
      }
    } else if (lesson.id === 5) {
      assert(Engine.checkF2L(before), `${tag} 初始前两层必完好`);
      assert(Engine.checkF2L(after), `${tag} 完成后前两层仍完好`);
      if (c.id === 's5-line') {
        assert(Engine.getSticker(before, -1, 1, 0, 'U') === 'Y' && Engine.getSticker(before, 1, 1, 0, 'U') === 'Y' && Engine.getSticker(before, 0, 1, 1, 'U') !== 'Y' && Engine.getSticker(before, 0, 1, -1, 'U') !== 'Y', `${tag} 初始应为横放一字`);
        assert(Engine.checkYellowCross(after), `${tag} 完成后必出黄十字`);
      } else if (c.id === 's5-l') {
        assert(Engine.getSticker(before, -1, 1, 0, 'U') === 'Y' && Engine.getSticker(before, 0, 1, -1, 'U') === 'Y' && Engine.getSticker(before, 1, 1, 0, 'U') !== 'Y' && Engine.getSticker(before, 0, 1, 1, 'U') !== 'Y', `${tag} 初始应为左上小拐角`);
        assert(Engine.checkYellowCross(after), `${tag} 完成后必出黄十字`);
      } else if (c.id === 's5-dot') {
        assert(Engine.getSticker(before, -1, 1, 0, 'U') !== 'Y' && Engine.getSticker(before, 1, 1, 0, 'U') !== 'Y' && Engine.getSticker(before, 0, 1, 1, 'U') !== 'Y' && Engine.getSticker(before, 0, 1, -1, 'U') !== 'Y', `${tag} 初始应为纯中心点`);
        // 完成后应恰有 2 个相邻黄色棱（小拐角或一字）
        const ycAfter = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([x, z]) => Engine.getSticker(after, x, 1, z, 'U') === 'Y').length;
        assert(ycAfter === 2, `${tag} 完成后应出现 2 条黄棱（拐角/一字），实际=${ycAfter}`);
      }
    } else if (lesson.id === 6) {
      assert(Engine.checkF2L(before) && Engine.checkYellowCross(before), `${tag} 初始须保持 F2L + 黄十字`);
      assert(Engine.checkF2L(after) && Engine.checkYellowCross(after), `${tag} 完成后须保持 F2L + 黄十字`);
      if (c.id === 's6-sune') {
        assert(Engine.getYellowCornerCount(before) === 1 && Engine.getSticker(before, -1, 1, 1, 'U') === 'Y', `${tag} 初始须为左前黄鱼头`);
        assert(Engine.checkYellowTop(after), `${tag} 完成后顶面应全黄`);
      } else if (c.id === 's6-antisune') {
        assert(Engine.getYellowCornerCount(before) === 1 && Engine.getSticker(before, 1, 1, 1, 'U') === 'Y', `${tag} 初始须为右前黄鱼头`);
        assert(Engine.checkYellowTop(after), `${tag} 完成后顶面应全黄`);
      } else if (c.id === 's6-zero') {
        assert(Engine.getYellowCornerCount(before) === 0 && Engine.getSticker(before, -1, 1, 1, 'L') === 'Y', `${tag} 初始须为 0 角且左前黄朝左`);
        assert(Engine.getYellowCornerCount(after) === 1, `${tag} 完成后必变小鱼（1 黄角）`);
      } else if (c.id === 's6-two') {
        assert(Engine.getYellowCornerCount(before) === 2 && Engine.getSticker(before, -1, 1, 1, 'F') === 'Y', `${tag} 初始须为 2 角且左前黄朝前`);
        assert(Engine.getYellowCornerCount(after) === 1, `${tag} 完成后必变小鱼（1 黄角）`);
      }
    } else if (lesson.id === 7) {
      assert(Engine.checkF2L(before) && Engine.checkYellowTop(before), `${tag} 初始须保持 F2L + 全黄顶`);
      assert(Engine.checkF2L(after) && Engine.checkYellowTop(after), `${tag} 完成后须保持 F2L + 全黄顶`);
      const eyesBefore = Engine.getTopCornerEyes(before);
      const eyesAfter = Engine.getTopCornerEyes(after);
      if (c.id === 's7-back') {
        assert(eyesBefore.length === 1 && eyesBefore[0].face === 'B', `${tag} 初始须仅后面有一对双眼`);
        assert(eyesAfter.length === 4, `${tag} 完成后须四面全变双眼`);
      } else if (c.id === 's7-none') {
        assert(eyesBefore.length === 0, `${tag} 初始须无双眼`);
        assert(eyesAfter.length === 1, `${tag} 完成后必变出 1 对双眼`);
      }
    } else if (lesson.id === 8) {
      assert(Engine.checkF2L(before) && Engine.checkYellowTop(before), `${tag} 初始须保持 F2L + 全黄顶`);
      assert(Engine.getTopCornerEyes(before).length === 4, `${tag} 初始须四面都有双眼`);
      if (c.id === 's8-ua' || c.id === 's8-ub') {
        assert(Engine.getSticker(before, -1, 1, -1, 'B') === Engine.getSticker(before, 0, 1, -1, 'B') && Engine.getSticker(before, 0, 1, -1, 'B') === Engine.getSticker(before, 1, 1, -1, 'B'), `${tag} 初始后面须为拼好的一整面`);
        assert(Engine.isSolved(after), `${tag} 完成后魔方必须 100% 还原！`);
      } else if (c.id === 's8-none') {
        const solvedSides = (st) => {
          let n = 0;
          if (Engine.getSticker(st, -1, 1, 1, 'F') === Engine.getSticker(st, 0, 1, 1, 'F') && Engine.getSticker(st, 0, 1, 1, 'F') === Engine.getSticker(st, 1, 1, 1, 'F')) n++;
          if (Engine.getSticker(st, -1, 1, -1, 'B') === Engine.getSticker(st, 0, 1, -1, 'B') && Engine.getSticker(st, 0, 1, -1, 'B') === Engine.getSticker(st, 1, 1, -1, 'B')) n++;
          if (Engine.getSticker(st, 1, 1, 1, 'R') === Engine.getSticker(st, 1, 1, 0, 'R') && Engine.getSticker(st, 1, 1, 0, 'R') === Engine.getSticker(st, 1, 1, -1, 'R')) n++;
          if (Engine.getSticker(st, -1, 1, 1, 'L') === Engine.getSticker(st, -1, 1, 0, 'L') && Engine.getSticker(st, -1, 1, 0, 'L') === Engine.getSticker(st, -1, 1, -1, 'L')) n++;
          return n;
        };
        assert(solvedSides(before) === 0, `${tag} 初始须四面顶层棱全没好`);
        assert(solvedSides(after) === 1, `${tag} 完成后必恰好拼好一整面`);
      }
    }
  }
}

console.log('\n=== 2.5 第 0 步认字母与 8 大步完成目标态校验 ===');
assert(Array.isArray(Lessons.LETTER_RULES) && Lessons.LETTER_RULES.length === 3, '应有 3 条符号规则卡');
assert(Array.isArray(Lessons.LETTER_GROUPS) && Lessons.LETTER_GROUPS.length === 7, '应有 7 组可点击字母');
const coveredMoves = new Set();
for (const grp of Lessons.LETTER_GROUPS) {
  assert(grp.moves.length > 0 && grp.demoView, `字母组 ${grp.face} 须有动作与演示视角`);
  for (const mv of grp.moves) {
    assert(!!Engine.MOVE_INFO[mv], `字母演示指令 ${mv} 必须有通俗中文说明`);
    const st = Engine.createSolved();
    Engine.applyMove(st, mv);
    assert(!Engine.isSolved(st) || mv.startsWith('y'), `字母演示指令 ${mv} 应合法执行`);
    coveredMoves.add(mv);
  }
}
// 确保所有课程用到的公式指令在字母表中都有对应面
for (const lesson of Lessons.LESSONS) {
  const gs = Lessons.getLessonGoalState(lesson);
  assert(!!lesson.goalView && !!lesson.goalShort, `第 ${lesson.id} 步须配置完成目标视图和短标签`);
  if (lesson.id === 1) assert(Engine.countDaisyPetals(gs) === 4 && Engine.getSticker(gs, 0, 1, 0, 'U') === 'Y', '第 1 步目标态应为黄心+4白瓣');
  if (lesson.id === 2) assert(Engine.checkWhiteCross(gs), '第 2 步目标态应满足白十字对齐');
  if (lesson.id === 3) assert(Engine.checkBottomLayer(gs), '第 3 步目标态应满足白底全好');
  if (lesson.id === 4) assert(Engine.checkF2L(gs), '第 4 步目标态应满足前两层完成');
  if (lesson.id === 5) assert(Engine.checkF2L(gs) && Engine.checkYellowCross(gs), '第 5 步目标态应满足黄十字');
  if (lesson.id === 6) assert(Engine.checkF2L(gs) && Engine.checkYellowTop(gs), '第 6 步目标态应满足顶面全黄');
  if (lesson.id === 7) assert(Engine.checkF2L(gs) && Engine.checkYellowTop(gs) && Engine.getTopCornerEyes(gs).length === 4, '第 7 步目标态应满足四面双眼');
  if (lesson.id === 8) assert(Engine.isSolved(gs), '第 8 步目标态应满足六面还原');
  for (const c of lesson.cases) {
    for (const mv of c.moveList) {
      const base = mv[0];
      assert(Lessons.LETTER_GROUPS.some(g => g.face === base), `指令 ${mv} 所属面 ${base} 须在第 0 步认字母中出现`);
    }
  }
}

console.log('\n=== 2.8 全部 26 种情况的移动块高亮与 3D 箭头校验 ===');
for (const lesson of Lessons.LESSONS) {
  for (const c of lesson.cases) {
    const keys = Lessons.getCaseFocusKeys(lesson, c);
    const keyList = Object.keys(keys);
    assert(keyList.length > 0 && keyList.length <= 6, `[第${lesson.id}步 ${c.id}] 移动高亮块数量须合理(1~6)，实际=${keyList.length}`);
    assert(Array.isArray(c.cardArrows) && c.cardArrows.length > 0, `[第${lesson.id}步 ${c.id}] 须配置同风格 3D 引导箭头 cardArrows`);
    for (const a of c.cardArrows) {
      if (a.type === 'move') {
        assert(!!Engine.MOVE_DEF[a.move[0]], `[第${lesson.id}步 ${c.id}] 箭头指令 ${a.move} 须合法`);
      } else if (a.type === 'arc3d') {
        assert(Array.isArray(a.from) && Array.isArray(a.ctrl) && Array.isArray(a.to), `[第${lesson.id}步 ${c.id}] arc3d 箭头须包含 from/ctrl/to`);
      } else {
        assert(false, `[第${lesson.id}步 ${c.id}] 未知箭头类型: ${a.type}`);
      }
    }
    console.log(`  第${lesson.id}步 ${c.id.padEnd(13)} 高亮块=${keyList.length}  箭头=${c.cardArrows.length}`);
  }
}

console.log('\n=== 3. 全站体量统计 ===');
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
