(function (global) {
  'use strict';

  var Engine = (global.CubeApp && global.CubeApp.Engine) || (typeof require === 'function' ? require('./cube-engine.js') : null);
  var inv = Engine.invertAlg;

  function isWhiteEdgeCubie(cb) {
    return cb.kind === 'edge' && cb.homeY === -1;
  }

  function isCenter(cb) {
    return cb.kind === 'center';
  }

  // 第 0 步：公式符号规则（3 张极简卡）
  var LETTER_RULES = [
    { symbol: 'R',  title: '单字母',   desc: '顺时针转 1 下', color: '#2563EB' },
    { symbol: "R'", title: "带小撇 '", desc: '逆时针转 1 下', color: '#EA580C' },
    { symbol: 'R2', title: '带数字 2', desc: '连转 2 下半圈', color: '#16A34A' }
  ];

  // 第 0 步：可点击互动字母分组（仅 6 个面，不使用整体转 x/y/z）
  var LETTER_GROUPS = [
    { face: 'R', name: '右面', colorName: '红', color: '#EF4444', moves: ['R', "R'", 'R2'] },
    { face: 'L', name: '左面', colorName: '橙', color: '#F97316', moves: ['L', "L'"] },
    { face: 'U', name: '顶面', colorName: '黄', color: '#EAB308', moves: ['U', "U'", 'U2'] },
    { face: 'F', name: '前面', colorName: '蓝', color: '#2563EB', moves: ['F', "F'", 'F2'] },
    { face: 'B', name: '后面', colorName: '绿', color: '#16A34A', moves: ['B', 'B2'] },
    { face: 'D', name: '底面', colorName: '白', color: '#64748B', moves: ['D', "D'"] }
  ];

  var LESSONS = [
    {
      id: 1,
      shortTitle: '白十字',
      emoji: '➕',
      goal: '白心朝下，拼出底面白十字并对齐侧色',
      goalView: 'bottom',
      goalBottomMirror: true,
      goalSetup: '',
      goalShort: '底面拼成白十字',
      accent: '#2563EB',
      thumbView: { yaw: 0.54, pitch: 0.46 },
      isHighlighted: function (cb) {
        return isCenter(cb) || isWhiteEdgeCubie(cb);
      },
      cases: [
        {
          id: 's1-direct',
          title: '顶面已对齐',
          mnemonic: '蓝对蓝，前×2 直翻',
          setup: inv('F2'),
          moves: 'F2',
          groups: [{ label: '直翻落底', count: 1, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '1 步',
          cardBadge: 'F2'
        },
        {
          id: 's1-align',
          title: '转顶对齐',
          mnemonic: '顶← 对齐蓝，前×2 翻下',
          setup: inv('U F2'),
          moves: 'U F2',
          groups: [
            { label: '对齐蓝心', count: 1, color: '#EAB308' },
            { label: '翻到底下', count: 1, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '2 步',
          cardBadge: 'U F2'
        },
        {
          id: 's1-mid',
          title: '中层直落',
          mnemonic: '右前白瓣，前↻ 一步落底',
          setup: inv('F'),
          moves: 'F',
          groups: [{ label: '一步落底', count: 1, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '1 步',
          cardBadge: 'F'
        },
        {
          id: 's1-flip',
          title: '顶面白朝前',
          mnemonic: '顶→ 右↓ · 前↻ 右↑',
          setup: inv("U' R' F R"),
          moves: "U' R' F R",
          groups: [
            { label: '让位转侧', count: 2, color: '#EAB308' },
            { label: '落底归位', count: 2, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '4 步',
          cardBadge: "U' R' F R"
        }
      ]
    },
    {
      id: 2,
      shortTitle: '底角',
      emoji: '🧱',
      goal: '顶层找白角，做上勾下回',
      goalView: 'bottom',
      goalBottomMirror: true,
      goalSetup: '',
      goalShort: '白底全好 + 底圈同色',
      accent: '#10B981',
      thumbView: { yaw: 0.54, pitch: 0.44 },
      isHighlighted: function (cb) {
        return isCenter(cb) || cb.homeY === -1;
      },
      cases: [
        {
          id: 's2-front',
          title: '白朝前',
          mnemonic: '勾 · 上 · 回 · 下',
          setup: inv("U R U' R'"),
          moves: "U R U' R'",
          groups: [{ label: '勾上回下', count: 4, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '4 步',
          cardBadge: '白朝前'
        },
        {
          id: 's2-right',
          title: '白朝右',
          mnemonic: '上 · 勾 · 下 · 回',
          setup: inv("R U R' U'"),
          moves: "R U R' U'",
          groups: [{ label: '上勾下回 ×1', count: 4, color: '#10B981' }],
          cardType: 'iso',
          cardTag: '1 遍',
          cardBadge: '白朝右'
        },
        {
          id: 's2-stuck',
          title: '卡在底下',
          mnemonic: '上勾下回 × 2 遍',
          setup: inv("R U R' U' R U R' U'"),
          moves: "R U R' U' R U R' U'",
          groups: [
            { label: '第 1 遍顶出', count: 4, color: '#F59E0B' },
            { label: '第 2 遍归位', count: 4, color: '#10B981' }
          ],
          cardType: 'iso',
          cardTag: '2 遍',
          cardBadge: '卡底下'
        },
        {
          id: 's2-top',
          title: '白朝上',
          mnemonic: '上勾下回 × 3 遍',
          setup: inv("R U R' U' R U R' U' R U R' U'"),
          moves: "R U R' U' R U R' U' R U R' U'",
          groups: [
            { label: '第 1 遍', count: 4, color: '#10B981' },
            { label: '第 2 遍', count: 4, color: '#059669' },
            { label: '第 3 遍', count: 4, color: '#047857' }
          ],
          cardType: 'iso',
          cardTag: '3 遍',
          cardBadge: '白朝上'
        }
      ]
    },
    {
      id: 3,
      shortTitle: '中层',
      emoji: '🧩',
      goal: '顶棱对齐中色，不转整体放进槽',
      goalView: 'iso',
      goalSetup: '',
      goalShort: '前两层全部拼好',
      accent: '#8B5CF6',
      thumbView: { yaw: 0.54, pitch: 0.46 },
      isHighlighted: function (cb) {
        return cb.homeY <= 0;
      },
      cases: [
        {
          id: 's3-right',
          title: '往右进槽',
          mnemonic: '远离右上回下 · 回顶翻前',
          setup: inv("U R U' R' U' F' U F"),
          moves: "U R U' R' U' F' U F",
          groups: [
            { label: '远离+右手', count: 4, color: '#EF4444' },
            { label: '回顶翻前', count: 4, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '往右',
          cardBadge: '→ 右槽'
        },
        {
          id: 's3-stuck',
          title: '卡在中层',
          mnemonic: '借往右公式顶出 + 顶×2',
          setup: "U R U' R' U' F' U F U' R U' R' U' F' U F",
          moves: "U R U' R' U' F' U F U2",
          groups: [
            { label: '顶出坏棱', count: 4, color: '#F59E0B' },
            { label: '接回白角', count: 4, color: '#10B981' },
            { label: '对齐', count: 1, color: '#EAB308' }
          ],
          cardType: 'iso',
          cardTag: '过渡',
          cardBadge: '反了/错位',
          hintJumps: [{ targetId: 's3-right' }]
        },
        {
          id: 's3-left',
          title: '往左进槽',
          mnemonic: '远离左上回下 · 勾顶翻前',
          setup: inv("U' L' U L U F U' F'"),
          moves: "U' L' U L U F U' F'",
          groups: [
            { label: '远离+左手', count: 4, color: '#F97316' },
            { label: '勾顶翻前', count: 4, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '往左',
          cardBadge: '← 左槽',
          thumbView: { yaw: -0.45, pitch: 0.44 }
        }
      ]
    },
    {
      id: 4,
      shortTitle: '黄十字',
      emoji: '✨',
      goal: '只看顶面黄色，拼出黄十字',
      goalView: 'top',
      goalSetup: '',
      goalShort: '顶面拼出黄十字',
      accent: '#EAB308',
      thumbView: { yaw: 0.50, pitch: 0.64 },
      isHighlighted: function (cb, face, color) {
        if (cb.homeY <= 0) return true;
        if (cb.kind === 'center' && cb.homeY === 1) return true;
        if (cb.y === 1 && cb.kind === 'edge') return color === 'Y';
        return false;
      },
      cases: [
        {
          id: 's4-l',
          title: '小拐角左上',
          mnemonic: '前 · 两遍上勾下回 · 前回',
          setup: inv("F R U R' U' R U R' U' F'"),
          moves: "F R U R' U' R U R' U' F'",
          groups: [
            { label: '压前', count: 1, color: '#2563EB' },
            { label: '第 1 遍', count: 4, color: '#EAB308' },
            { label: '第 2 遍', count: 4, color: '#CA8A04' },
            { label: '回前', count: 1, color: '#1D4ED8' }
          ],
          cardType: 'top',
          cardTag: '10 步',
          cardBadge: '放左上'
        },
        {
          id: 's4-dot',
          title: '只有黄点',
          mnemonic: '做完变小拐角 + 顶×2 转左上',
          setup: inv("F R U R' U' F' U2 F R U R' U' R U R' U' F'"),
          moves: "F R U R' U' F' U2",
          groups: [
            { label: '压前', count: 1, color: '#2563EB' },
            { label: '上勾下回', count: 4, color: '#F59E0B' },
            { label: '回前+转顶', count: 2, color: '#1D4ED8' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '变拐角',
          hintJumps: [{ targetId: 's4-l' }]
        },
        {
          id: 's4-line',
          title: '一字横放',
          mnemonic: '前 · 上勾下回 · 前回',
          setup: inv("F R U R' U' F'"),
          moves: "F R U R' U' F'",
          groups: [
            { label: '压前', count: 1, color: '#2563EB' },
            { label: '上勾下回', count: 4, color: '#EAB308' },
            { label: '回前', count: 1, color: '#1D4ED8' }
          ],
          cardType: 'top',
          cardTag: '6 步',
          cardBadge: '横着放'
        }
      ]
    },
    {
      id: 5,
      shortTitle: '小鱼',
      emoji: '🐟',
      goal: '找小鱼，让顶面全变黄',
      goalView: 'top',
      goalSetup: '',
      goalShort: '顶面 9 格全变黄',
      accent: '#F97316',
      thumbView: { yaw: 0.50, pitch: 0.64 },
      peekSide: 'yellow',
      isHighlighted: function (cb, face, color) {
        if (cb.homeY <= 0) return true;
        if (cb.y === 1) return color === 'Y';
        return false;
      },
      cases: [
        {
          id: 's5-sune',
          title: '左小鱼',
          mnemonic: '上勾下勾 上勾勾下',
          setup: inv("R U R' U R U2 R'"),
          moves: "R U R' U R U2 R'",
          groups: [
            { label: '上勾下勾', count: 4, color: '#F97316' },
            { label: '上勾勾下', count: 3, color: '#EA580C' }
          ],
          cardType: 'top',
          cardTag: '右手',
          cardBadge: '鱼头左下',
          showYellowDots: true,
          peekSide: 'yellow'
        },
        {
          id: 's5-antisune',
          title: '右小鱼',
          mnemonic: '上回下回 上回回下',
          setup: inv("L' U' L U' L' U2 L"),
          moves: "L' U' L U' L' U2 L",
          groups: [
            { label: '左手上回下回', count: 4, color: '#0EA5E9' },
            { label: '上回回下', count: 3, color: '#0284C7' }
          ],
          cardType: 'top',
          cardTag: '左手',
          cardBadge: '鱼头右下',
          showYellowDots: true,
          peekSide: 'yellow'
        },
        {
          id: 's5-zero',
          title: '0角纯十字',
          mnemonic: '左前黄朝左 → 右手小鱼',
          setup: "R U R' U R U' R' U R U2 R' U",
          moves: "R U R' U R U2 R'",
          groups: [
            { label: '变小鱼', count: 7, color: '#F59E0B' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '黄点朝左',
          showYellowDots: true,
          peekSide: 'yellow',
          hintJumps: [
            { targetId: 's5-sune' },
            { targetId: 's5-antisune' }
          ]
        },
        {
          id: 's5-two',
          title: '2角坦克',
          mnemonic: '左前黄朝前 → 右手小鱼',
          setup: "R2 D' R U2 R' D R U2 R U",
          moves: "R U R' U R U2 R'",
          groups: [
            { label: '变小鱼', count: 7, color: '#F59E0B' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '黄点朝前',
          showYellowDots: true,
          peekSide: 'yellow',
          hintJumps: [
            { targetId: 's5-sune' },
            { targetId: 's5-antisune' }
          ]
        }
      ]
    },
    {
      id: 6,
      shortTitle: '双眼',
      emoji: '👀',
      goal: '同色双眼放后面，四面变双眼',
      goalView: 'top',
      goalSetup: '',
      goalShowEyes: true,
      goalShort: '四面都有同色双眼',
      accent: '#EC4899',
      thumbView: { yaw: 0.50, pitch: 0.62 },
      peekSide: 'eyes',
      isHighlighted: function (cb, face) {
        if (cb.homeY <= 0) return true;
        if (face === 'U') return true;
        if (cb.y === 1 && cb.kind === 'corner') return true;
        return false;
      },
      cases: [
        {
          id: 's6-back',
          title: '双眼放后面',
          mnemonic: '下前下后后 · 上前回下后后 · 上上',
          setup: inv("R' F R' B2 R F' R' B2 R2"),
          moves: "R' F R' B2 R F' R' B2 R2",
          groups: [
            { label: '下前下', count: 3, color: '#EC4899' },
            { label: '后后', count: 1, color: '#16A34A' },
            { label: '上前回下', count: 3, color: '#DB2777' },
            { label: '后后上上', count: 2, color: '#15803D' }
          ],
          cardType: 'top',
          cardTag: '9 步',
          cardBadge: '双眼在后',
          showEyes: true,
          peekSide: 'eyes'
        },
        {
          id: 's6-none',
          title: '没有双眼',
          mnemonic: '任意面做一遍，变出双眼',
          setup: "F R U' R' U' R U R' F' R U R' U' R' F R F'",
          moves: "R' F R' B2 R F' R' B2 R2",
          groups: [
            { label: '变出一对双眼', count: 9, color: '#F59E0B' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '变双眼',
          showEyes: true,
          peekSide: 'eyes',
          hintJumps: [
            { prefix: '将双眼转到后面', targetId: 's6-back' }
          ]
        }
      ]
    },
    {
      id: 7,
      shortTitle: '还原',
      emoji: '🏆',
      goal: '拼好一面放后面，最后一步！',
      goalView: 'iso',
      goalSetup: '',
      goalShort: '六面全部还原！',
      accent: '#16A34A',
      thumbView: { yaw: 0.52, pitch: 0.60 },
      peekSide: 'all',
      isHighlighted: function () {
        return true;
      },
      cases: [
        {
          id: 's7-ua',
          title: '逆时针换棱',
          mnemonic: '前→右→左，只转右和顶',
          setup: inv("R U' R U R U R U' R' U' R2"),
          moves: "R U' R U R U R U' R' U' R2",
          groups: [
            { label: '起手', count: 4, color: '#16A34A' },
            { label: '中间', count: 4, color: '#22C55E' },
            { label: '收尾', count: 3, color: '#15803D' }
          ],
          cardType: 'top',
          cardTag: '逆时针',
          cardBadge: '三棱转',
          showCycle: 'ccw',
          peekSide: 'all'
        },
        {
          id: 's7-ub',
          title: '顺时针换棱',
          mnemonic: '前→左→右，只转右和顶',
          setup: inv("R2 U R U R' U' R' U' R' U R'"),
          moves: "R2 U R U R' U' R' U' R' U R'",
          groups: [
            { label: '起手', count: 4, color: '#0EA5E9' },
            { label: '中间', count: 4, color: '#0284C7' },
            { label: '收尾', count: 3, color: '#0369A1' }
          ],
          cardType: 'top',
          cardTag: '顺时针',
          cardBadge: '三棱转',
          showCycle: 'cw',
          peekSide: 'all'
        },
        {
          id: 's7-none',
          title: '四面都没好',
          mnemonic: '任意面做一遍，拼好一面',
          setup: "R2 U2 R U2 R2 U2 R2 U2 R U2 R2",
          moves: "R U' R U R U R U' R' U' R2",
          groups: [
            { label: '先拼好一面', count: 11, color: '#F59E0B' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '变一面',
          showCycle: 'none',
          peekSide: 'all',
          hintJumps: [
            { prefix: '将同色面转到后面', targetId: 's7-ua' },
            { prefix: '将同色面转到后面', targetId: 's7-ub' }
          ]
        }
      ]
    }
  ];

  for (var li = 0; li < LESSONS.length; li++) {
    var lesson = LESSONS[li];
    for (var ci = 0; ci < lesson.cases.length; ci++) {
      lesson.cases[ci].moveList = Engine.parseAlg(lesson.cases[ci].moves);
    }
  }

  function getLessonById(id) {
    for (var i = 0; i < LESSONS.length; i++) {
      if (LESSONS[i].id === id) return LESSONS[i];
    }
    return LESSONS[0];
  }

  function getCaseInitialState(caseObj) {
    var st = Engine.createSolved();
    Engine.applyAlg(st, caseObj.setup);
    return st;
  }

  function getLessonGoalState(lessonObj) {
    var st = Engine.createSolved();
    if (lessonObj && lessonObj.goalSetup) {
      Engine.applyAlg(st, lessonObj.goalSetup);
    }
    return st;
  }

  // 精准计算某种情况下“公式会移动/翻转的核心色块”键集合 { 'hx,hy,hz': true }
  function getCaseFocusKeys(lessonObj, caseObj) {
    var before = getCaseInitialState(caseObj);
    var after = Engine.cloneState(before);
    Engine.applyAlg(after, caseObj.moves);
    var changedList = Engine.getChangedCubieKeys(before, after, caseObj.moves);
    var changed = {};
    for (var i = 0; i < changedList.length; i++) changed[changedList[i]] = true;

    var out = {};
    var lid = lessonObj.id;

    if (lid === 1) {
      // 未归位到底面白十字的白色棱块
      for (var i1 = 0; i1 < before.length; i1++) {
        var c1 = before[i1];
        if (isWhiteEdgeCubie(c1) && !(c1.y === -1 && c1.c.D === 'W')) {
          out[Engine.getCubieKey(c1)] = true;
        }
      }
    } else if (lid === 2) {
      // 底层归位涉及的白底角块
      for (var i2 = 0; i2 < before.length; i2++) {
        var c2 = before[i2];
        if (c2.homeY === -1 && changed[Engine.getCubieKey(c2)]) {
          out[Engine.getCubieKey(c2)] = true;
        }
      }
    } else if (lid === 3) {
      // 中层进槽/顶出涉及的中层棱块
      for (var i3 = 0; i3 < before.length; i3++) {
        var c3 = before[i3];
        if (c3.kind === 'edge' && c3.homeY === 0 && changed[Engine.getCubieKey(c3)]) {
          out[Engine.getCubieKey(c3)] = true;
        }
      }
    } else if (lid === 4) {
      // 顶层棱块中，初始顶面非黄、做完公式翻成黄顶的棱块
      var mapA = {};
      for (var a4 = 0; a4 < after.length; a4++) mapA[Engine.getCubieKey(after[a4])] = after[a4];
      for (var i4 = 0; i4 < before.length; i4++) {
        var c4 = before[i4];
        if (c4.y === 1 && c4.kind === 'edge' && c4.c.U !== 'Y') {
          var key4 = Engine.getCubieKey(c4);
          if (mapA[key4] && mapA[key4].c.U === 'Y') out[key4] = true;
        }
      }
    } else if (lid === 5) {
      // 顶层角块中，初始顶面非黄且在公式中被翻动的角块
      for (var i5 = 0; i5 < before.length; i5++) {
        var c5 = before[i5];
        var key5 = Engine.getCubieKey(c5);
        if (c5.y === 1 && c5.kind === 'corner' && c5.c.U !== 'Y' && changed[key5]) {
          out[key5] = true;
        }
      }
    } else if (lid === 6) {
      // 顶层角块中发生位置互换的角块
      for (var i6 = 0; i6 < before.length; i6++) {
        var c6 = before[i6];
        var key6 = Engine.getCubieKey(c6);
        if (c6.y === 1 && c6.kind === 'corner' && changed[key6]) {
          out[key6] = true;
        }
      }
    } else if (lid === 7) {
      // 顶层棱块中发生轮换的棱块
      for (var i7 = 0; i7 < before.length; i7++) {
        var c7 = before[i7];
        var key7 = Engine.getCubieKey(c7);
        if (c7.y === 1 && c7.kind === 'edge' && changed[key7]) {
          out[key7] = true;
        }
      }
    }

    if (Object.keys(out).length === 0) {
      for (var fi = 0; fi < changedList.length; fi++) out[changedList[fi]] = true;
    }
    return out;
  }

  // 按 targetId 在当前步骤中的真实顺序生成按钮文本，避免改序后编号写错
  function getHintJumpLabel(lessonObj, jumpItem) {
    var idx = -1;
    for (var i = 0; i < lessonObj.cases.length; i++) {
      if (lessonObj.cases[i].id === jumpItem.targetId) {
        idx = i;
        break;
      }
    }
    var targetText = '跳转情况' + (idx >= 0 ? (idx + 1) : '?');
    return jumpItem.prefix ? (jumpItem.prefix + '，' + targetText) : targetText;
  }

  var api = {
    LETTER_RULES: LETTER_RULES,
    LETTER_GROUPS: LETTER_GROUPS,
    LESSONS: LESSONS,
    getLessonById: getLessonById,
    getCaseInitialState: getCaseInitialState,
    getLessonGoalState: getLessonGoalState,
    getCaseFocusKeys: getCaseFocusKeys,
    getHintJumpLabel: getHintJumpLabel
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Lessons = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
