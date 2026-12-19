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

  var DAISY = 'F2 R2 B2 L2';

  var LESSONS = [
    {
      id: 1,
      shortTitle: '小花',
      emoji: '🌼',
      goal: '黄心朝上，拼 4 片白花瓣',
      accent: '#F59E0B',
      defaultView: { yaw: 0.56, pitch: 0.52 },
      isHighlighted: function (cb, face, color) {
        if (cb.kind === 'center' && cb.homeY === 1) return true;
        if (isWhiteEdgeCubie(cb)) return color === 'W';
        return false;
      },
      cases: [
        {
          id: 's1-mid',
          title: '中层直上',
          mnemonic: '右↑ 举上去',
          setup: DAISY + ' ' + inv('R'),
          moves: 'R',
          groups: [{ label: '举花瓣', count: 1, color: '#F59E0B' }],
          cardType: 'iso',
          cardTag: '1 步',
          cardBadge: 'R',
          cardArrow: 'right-up'
        },
        {
          id: 's1-bottom',
          title: '底层直翻',
          mnemonic: '前↻×2 翻上来',
          setup: DAISY + ' ' + inv('F2'),
          moves: 'F2',
          groups: [{ label: '翻半圈', count: 1, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '1 步',
          cardBadge: 'F2',
          cardArrow: 'front-flip',
          hintView: { yaw: 0.45, pitch: 0.12 }
        },
        {
          id: 's1-room',
          title: '让位再上',
          mnemonic: '顶→ 让空位，右↑',
          setup: DAISY + ' ' + inv("U' R"),
          moves: "U' R",
          groups: [
            { label: '让空位', count: 1, color: '#EAB308' },
            { label: '举上去', count: 1, color: '#EF4444' }
          ],
          cardType: 'iso',
          cardTag: '2 步',
          cardBadge: "U' R",
          cardArrow: 'room-up'
        },
        {
          id: 's1-flip',
          title: '侧瓣翻正',
          mnemonic: '前↻ 顶→ 右↑',
          setup: DAISY + ' ' + inv("F U' R"),
          moves: "F U' R",
          groups: [
            { label: '甩到侧边', count: 1, color: '#2563EB' },
            { label: '让位举上', count: 2, color: '#EF4444' }
          ],
          cardType: 'iso',
          cardTag: '3 步',
          cardBadge: "F U' R",
          cardArrow: 'flip-up'
        }
      ]
    },
    {
      id: 2,
      shortTitle: '白十字',
      emoji: '➕',
      goal: '侧色对齐中心，翻到底下',
      accent: '#2563EB',
      defaultView: { yaw: 0.56, pitch: 0.46 },
      isHighlighted: function (cb) {
        return isCenter(cb) || isWhiteEdgeCubie(cb);
      },
      cases: [
        {
          id: 's2-aligned',
          title: '已对齐直翻',
          mnemonic: '前×2 翻到底',
          setup: inv('F2'),
          moves: 'F2',
          groups: [{ label: '翻到底', count: 1, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '1 步',
          cardBadge: 'F2',
          cardArrow: 'front-down'
        },
        {
          id: 's2-u1',
          title: '转一下对齐',
          mnemonic: '顶← 对齐蓝，前×2',
          setup: inv('U F2'),
          moves: 'U F2',
          groups: [
            { label: '转顶对齐', count: 1, color: '#EAB308' },
            { label: '翻到底', count: 1, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '2 步',
          cardBadge: 'U F2',
          cardArrow: 'u-down'
        },
        {
          id: 's2-u2',
          title: '转两下对齐',
          mnemonic: '顶×2 对齐蓝，前×2',
          setup: inv('U2 F2'),
          moves: 'U2 F2',
          groups: [
            { label: '转顶半圈', count: 1, color: '#EAB308' },
            { label: '翻到底', count: 1, color: '#2563EB' }
          ],
          cardType: 'iso',
          cardTag: '2 步',
          cardBadge: 'U2 F2',
          cardArrow: 'u2-down'
        }
      ]
    },
    {
      id: 3,
      shortTitle: '底角',
      emoji: '🧱',
      goal: '顶层找白角，做上勾下回',
      accent: '#10B981',
      defaultView: { yaw: 0.56, pitch: 0.44 },
      isHighlighted: function (cb) {
        return isCenter(cb) || cb.homeY === -1;
      },
      cases: [
        {
          id: 's3-right',
          title: '白朝右',
          mnemonic: '上 · 勾 · 下 · 回',
          setup: inv("R U R' U'"),
          moves: "R U R' U'",
          groups: [{ label: '上勾下回 ×1', count: 4, color: '#10B981' }],
          cardType: 'iso',
          cardTag: '1 遍',
          cardBadge: '白朝右',
          cardArrow: 'corner-r'
        },
        {
          id: 's3-front',
          title: '白朝前',
          mnemonic: '勾 · 上 · 回 · 下',
          setup: inv("U R U' R'"),
          moves: "U R U' R'",
          groups: [{ label: '勾上回下', count: 4, color: '#2563EB' }],
          cardType: 'iso',
          cardTag: '4 步',
          cardBadge: '白朝前',
          cardArrow: 'corner-f'
        },
        {
          id: 's3-top',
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
          cardBadge: '白朝上',
          cardArrow: 'corner-u'
        },
        {
          id: 's3-stuck',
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
          cardBadge: '卡底下',
          cardArrow: 'corner-d'
        }
      ]
    },
    {
      id: 4,
      shortTitle: '中层',
      emoji: '🧩',
      goal: '顶棱对齐中色，远离做公式',
      accent: '#8B5CF6',
      defaultView: { yaw: 0.56, pitch: 0.44 },
      isHighlighted: function (cb) {
        return cb.homeY <= 0;
      },
      cases: [
        {
          id: 's4-right',
          title: '往右进槽',
          mnemonic: '远离 → 右手 → 转面 → 左手',
          setup: 'y ' + inv("U R U R' U' y L' U' L U"),
          moves: "U R U R' U' y L' U' L U",
          groups: [
            { label: '远离+右手', count: 5, color: '#EF4444' },
            { label: '转面', count: 1, color: '#8B5CF6' },
            { label: '左手回家', count: 4, color: '#F97316' }
          ],
          cardType: 'iso',
          cardTag: '往右',
          cardBadge: '→ 右槽',
          cardArrow: 'mid-right'
        },
        {
          id: 's4-left',
          title: '往左进槽',
          mnemonic: '远离 → 左手 → 转面 → 右手',
          setup: "y' " + inv("U' L' U' L U y' R U R' U'"),
          moves: "U' L' U' L U y' R U R' U'",
          groups: [
            { label: '远离+左手', count: 5, color: '#F97316' },
            { label: '转面', count: 1, color: '#8B5CF6' },
            { label: '右手回家', count: 4, color: '#EF4444' }
          ],
          cardType: 'iso',
          cardTag: '往左',
          cardBadge: '← 左槽',
          cardArrow: 'mid-left'
        },
        {
          id: 's4-stuck',
          title: '卡在中层',
          mnemonic: '借「往右公式」顶出来',
          setup: "R U' R' U' F' U F U2 R U' R' U' F' U F",
          moves: "U R U R' U' y L' U' L U",
          groups: [
            { label: '顶出坏棱', count: 5, color: '#F59E0B' },
            { label: '转面', count: 1, color: '#8B5CF6' },
            { label: '接回白角', count: 4, color: '#10B981' }
          ],
          cardType: 'iso',
          cardTag: '顶出',
          cardBadge: '反了/错位',
          cardArrow: 'mid-stuck',
          nextCaseId: 's4-right',
          nextHint: '顶到顶层后，去点「往右进槽」再放好'
        }
      ]
    },
    {
      id: 5,
      shortTitle: '黄十字',
      emoji: '✨',
      goal: '只看顶面黄色，拼出黄十字',
      accent: '#EAB308',
      defaultView: { yaw: 0.42, pitch: 0.84 },
      isHighlighted: function (cb, face, color) {
        if (cb.homeY <= 0) return true;
        if (cb.kind === 'center' && cb.homeY === 1) return true;
        if (cb.y === 1 && cb.kind === 'edge') return color === 'Y';
        return false;
      },
      cases: [
        {
          id: 's5-line',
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
        },
        {
          id: 's5-l',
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
          id: 's5-dot',
          title: '只有黄点',
          mnemonic: '做一遍，先变出小拐角',
          setup: inv("F R U R' U' F' U2 F R U R' U' R U R' U' F'"),
          moves: "F R U R' U' F'",
          groups: [
            { label: '压前', count: 1, color: '#2563EB' },
            { label: '上勾下回', count: 4, color: '#F59E0B' },
            { label: '回前', count: 1, color: '#1D4ED8' }
          ],
          cardType: 'top',
          cardTag: '过渡',
          cardBadge: '变拐角',
          nextCaseId: 's5-l',
          nextHint: '出现小拐角后，转到左上再做「小拐角左上」'
        }
      ]
    },
    {
      id: 6,
      shortTitle: '小鱼',
      emoji: '🐟',
      goal: '找小鱼，让顶面全变黄',
      accent: '#F97316',
      defaultView: { yaw: 0.48, pitch: 0.72 },
      isHighlighted: function (cb, face, color) {
        if (cb.homeY <= 0) return true;
        if (cb.y === 1) return color === 'Y';
        return false;
      },
      cases: [
        {
          id: 's6-sune',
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
          showYellowDots: true
        },
        {
          id: 's6-antisune',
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
          showYellowDots: true
        },
        {
          id: 's6-zero',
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
          nextCaseId: 's6-sune',
          nextHint: '变出小鱼啦！点「左小鱼」或「右小鱼」继续'
        },
        {
          id: 's6-two',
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
          nextCaseId: 's6-sune',
          nextHint: '变出小鱼啦！点「左小鱼」或「右小鱼」继续'
        }
      ]
    },
    {
      id: 7,
      shortTitle: '双眼',
      emoji: '👀',
      goal: '同色双眼放后面，四面变双眼',
      accent: '#EC4899',
      defaultView: { yaw: 0.56, pitch: 0.56 },
      isHighlighted: function (cb, face) {
        if (cb.homeY <= 0) return true;
        if (face === 'U') return true;
        if (cb.y === 1 && cb.kind === 'corner') return true;
        return false;
      },
      cases: [
        {
          id: 's7-back',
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
          showEyes: true
        },
        {
          id: 's7-none',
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
          nextCaseId: 's7-back',
          nextHint: '找到一对双眼啦！把它放到后面再点「双眼放后面」'
        }
      ]
    },
    {
      id: 8,
      shortTitle: '还原',
      emoji: '🏆',
      goal: '拼好一面放后面，最后一步！',
      accent: '#16A34A',
      defaultView: { yaw: 0.56, pitch: 0.52 },
      isHighlighted: function () {
        return true;
      },
      cases: [
        {
          id: 's8-ua',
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
          showCycle: 'ccw'
        },
        {
          id: 's8-ub',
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
          showCycle: 'cw'
        },
        {
          id: 's8-none',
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
          nextCaseId: 's8-ua',
          nextHint: '拼好一整面啦！放到后面，再选顺/逆时针换棱'
        }
      ]
    }
  ];

  // 为每张图卡预计算可读的步骤数组
  for (var li = 0; li < LESSONS.length; li++) {
    var lesson = LESSONS[li];
    for (var ci = 0; ci < lesson.cases.length; ci++) {
      var item = lesson.cases[ci];
      item.moveList = Engine.parseAlg(item.moves);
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

  var api = {
    LESSONS: LESSONS,
    getLessonById: getLessonById,
    getCaseInitialState: getCaseInitialState
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Lessons = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
