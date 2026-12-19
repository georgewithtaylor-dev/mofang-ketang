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

  // 第 0 步：公式符号规则（3 张极简卡）
  var LETTER_RULES = [
    { symbol: 'R',  title: '单字母',   desc: '顺时针转 1 下', color: '#2563EB' },
    { symbol: "R'", title: "带小撇 '", desc: '反方向转 1 下', color: '#EA580C' },
    { symbol: 'R2', title: '带数字 2', desc: '连转 2 下半圈', color: '#16A34A' }
  ];

  // 第 0 步：可点击互动字母分组（覆盖全站用到的所有面和指令）
  var LETTER_GROUPS = [
    {
      face: 'R', name: '右面', colorName: '红', color: '#EF4444',
      demoView: { yaw: 0.56, pitch: 0.46 },
      moves: ['R', "R'", 'R2']
    },
    {
      face: 'L', name: '左面', colorName: '橙', color: '#F97316',
      demoView: { yaw: -0.52, pitch: 0.46 },
      moves: ['L', "L'"]
    },
    {
      face: 'U', name: '顶面', colorName: '黄', color: '#EAB308',
      demoView: { yaw: 0.56, pitch: 0.46 },
      moves: ['U', "U'", 'U2']
    },
    {
      face: 'F', name: '前面', colorName: '蓝', color: '#2563EB',
      demoView: { yaw: 0.56, pitch: 0.46 },
      moves: ['F', "F'", 'F2']
    },
    {
      face: 'B', name: '后面', colorName: '绿', color: '#16A34A',
      demoView: { yaw: 1.05, pitch: 0.46 },
      moves: ['B', 'B2']
    },
    {
      face: 'D', name: '底面', colorName: '白', color: '#64748B',
      demoView: { yaw: 0.56, pitch: -0.22 },
      moves: ['D', "D'"]
    },
    {
      face: 'y', name: '整体转', colorName: '整', color: '#8B5CF6',
      demoView: { yaw: 0.56, pitch: 0.46 },
      moves: ['y', "y'"]
    }
  ];

  var LESSONS = [
    {
      id: 1,
      shortTitle: '小花',
      emoji: '🌼',
      goal: '黄心朝上，拼 4 片白花瓣',
      goalView: 'top',
      goalSetup: DAISY,
      goalShort: '黄心 + 4白瓣',
      accent: '#F59E0B',
      defaultView: { yaw: 0.54, pitch: 0.48 },
      thumbView: { yaw: 0.54, pitch: 0.50 },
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
          cardArrows: [{ type: 'move', move: 'R', color: '#EF4444' }]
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
          hintView: { yaw: 0.48, pitch: 0.14 },
          thumbView: { yaw: 0.48, pitch: 0.22 },
          cardArrows: [{ type: 'move', move: 'F2', color: '#2563EB', badge: '×2' }]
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
          cardArrows: [
            { type: 'move', move: "U'", color: '#EAB308' },
            { type: 'move', move: 'R', color: '#EF4444' }
          ]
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
          cardArrows: [
            { type: 'move', move: 'F', color: '#2563EB' },
            { type: 'move', move: 'R', color: '#EF4444' }
          ]
        }
      ]
    },
    {
      id: 2,
      shortTitle: '白十字',
      emoji: '➕',
      goal: '侧色对齐中心，翻到底下',
      goalView: 'bottom',
      goalBottomMirror: true,
      goalSetup: '',
      goalShort: '底面拼成白十字',
      accent: '#2563EB',
      defaultView: { yaw: 0.54, pitch: 0.44 },
      thumbView: { yaw: 0.54, pitch: 0.46 },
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
          cardArrows: [{ type: 'move', move: 'F2', color: '#2563EB', badge: '×2' }]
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
          cardArrows: [
            { type: 'move', move: 'U', color: '#EAB308' },
            { type: 'move', move: 'F2', color: '#2563EB', badge: '×2' }
          ]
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
          cardArrows: [
            { type: 'move', move: 'U2', color: '#EAB308', badge: '×2' },
            { type: 'move', move: 'F2', color: '#2563EB', badge: '×2' }
          ]
        }
      ]
    },
    {
      id: 3,
      shortTitle: '底角',
      emoji: '🧱',
      goal: '顶层找白角，做上勾下回',
      goalView: 'bottom',
      goalBottomMirror: true,
      goalSetup: '',
      goalShort: '白底全好 + 底圈同色',
      accent: '#10B981',
      defaultView: { yaw: 0.54, pitch: 0.42 },
      thumbView: { yaw: 0.54, pitch: 0.44 },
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
          cardArrows: [{ type: 'arc3d', from: [1.55, 1.0, 1.55], ctrl: [2.35, 0.0, 2.05], to: [1.55, -1.0, 1.55], color: '#10B981' }]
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
          cardArrows: [{ type: 'arc3d', from: [1.35, 1.15, 1.75], ctrl: [1.95, 0.15, 2.45], to: [1.35, -1.0, 1.75], color: '#2563EB' }]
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
          cardArrows: [{ type: 'arc3d', from: [1.35, 1.55, 1.35], ctrl: [2.45, 0.45, 2.15], to: [1.55, -1.0, 1.55], color: '#10B981', badge: '×3' }]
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
          cardArrows: [{ type: 'arc3d', from: [1.55, -1.0, 1.55], ctrl: [2.45, 0.1, 2.15], to: [1.55, 0.95, 1.55], color: '#F59E0B', badge: '×2' }]
        }
      ]
    },
    {
      id: 4,
      shortTitle: '中层',
      emoji: '🧩',
      goal: '顶棱对齐中色，远离做公式',
      goalView: 'iso',
      goalSetup: '',
      goalShort: '前两层全部拼好',
      accent: '#8B5CF6',
      defaultView: { yaw: 0.54, pitch: 0.44 },
      thumbView: { yaw: 0.54, pitch: 0.46 },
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
          cardArrows: [{ type: 'arc3d', from: [0.0, 1.35, 1.75], ctrl: [1.25, 1.2, 2.45], to: [1.55, 0.0, 1.55], color: '#EF4444' }]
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
          hintView: { yaw: -0.45, pitch: 0.44 },
          thumbView: { yaw: -0.42, pitch: 0.44 },
          cardArrows: [{ type: 'arc3d', from: [0.0, 1.35, 1.75], ctrl: [-1.25, 1.2, 2.45], to: [-1.55, 0.0, 1.55], color: '#F97316' }]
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
          cardArrows: [{ type: 'arc3d', from: [1.55, 0.0, 1.55], ctrl: [1.35, 1.25, 2.4], to: [0.0, 1.45, 1.6], color: '#F59E0B' }],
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
      goalView: 'top',
      goalSetup: '',
      goalShort: '顶面拼出黄十字',
      accent: '#EAB308',
      defaultView: { yaw: 0.50, pitch: 0.64 },
      thumbView: { yaw: 0.50, pitch: 0.64 },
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
          cardBadge: '横着放',
          cardArrows: [
            { type: 'move', move: 'F', color: '#2563EB' },
            { type: 'move', move: 'R', color: '#EAB308' }
          ]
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
          cardBadge: '放左上',
          cardArrows: [
            { type: 'move', move: 'F', color: '#2563EB' },
            { type: 'arc3d', from: [1.0, 1.72, 0.0], ctrl: [0.65, 2.22, 0.65], to: [0.0, 1.72, 1.0], color: '#EAB308', badge: '×2' }
          ]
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
          cardArrows: [{ type: 'move', move: 'F', color: '#F59E0B' }],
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
      goalView: 'top',
      goalSetup: '',
      goalShort: '顶面 9 格全变黄',
      accent: '#F97316',
      defaultView: { yaw: 0.50, pitch: 0.64 },
      thumbView: { yaw: 0.50, pitch: 0.64 },
      peekSide: 'yellow',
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
          showYellowDots: true,
          peekSide: 'yellow',
          cardArrows: [{ type: 'move', move: 'R', color: '#F97316' }]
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
          showYellowDots: true,
          peekSide: 'yellow',
          cardArrows: [{ type: 'move', move: "L'", color: '#0EA5E9' }]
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
          peekSide: 'yellow',
          cardArrows: [{ type: 'move', move: 'R', color: '#F59E0B' }],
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
          peekSide: 'yellow',
          cardArrows: [{ type: 'move', move: 'R', color: '#F59E0B' }],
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
      goalView: 'top',
      goalSetup: '',
      goalShowEyes: true,
      goalShort: '四面都有同色双眼',
      accent: '#EC4899',
      defaultView: { yaw: 0.50, pitch: 0.62 },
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
          showEyes: true,
          peekSide: 'eyes',
          cardArrows: [
            { type: 'arc3d', from: [-1.0, 1.72, 1.0], ctrl: [0.0, 2.25, 1.45], to: [1.0, 1.72, 1.0], color: '#EC4899' },
            { type: 'arc3d', from: [1.0, 1.72, 1.0], ctrl: [1.5, 2.25, 0.0], to: [1.0, 1.72, -1.0], color: '#DB2777' }
          ]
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
          peekSide: 'eyes',
          cardArrows: [
            { type: 'arc3d', from: [-1.0, 1.72, 1.0], ctrl: [0.0, 2.28, 0.0], to: [1.0, 1.72, -1.0], color: '#F59E0B' }
          ],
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
      goalView: 'iso',
      goalSetup: '',
      goalShort: '六面全部还原！',
      accent: '#16A34A',
      defaultView: { yaw: 0.52, pitch: 0.58 },
      thumbView: { yaw: 0.52, pitch: 0.60 },
      peekSide: 'all',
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
          showCycle: 'ccw',
          peekSide: 'all',
          cardArrows: [
            { type: 'arc3d', from: [0.0, 1.72, 1.05], ctrl: [0.85, 2.15, 0.85], to: [1.05, 1.72, 0.0], color: '#16A34A' },
            { type: 'arc3d', from: [1.05, 1.72, 0.0], ctrl: [0.0, 2.22, -0.35], to: [-1.05, 1.72, 0.0], color: '#22C55E' },
            { type: 'arc3d', from: [-1.05, 1.72, 0.0], ctrl: [-0.85, 2.15, 0.85], to: [0.0, 1.72, 1.05], color: '#15803D' }
          ]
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
          showCycle: 'cw',
          peekSide: 'all',
          cardArrows: [
            { type: 'arc3d', from: [0.0, 1.72, 1.05], ctrl: [-0.85, 2.15, 0.85], to: [-1.05, 1.72, 0.0], color: '#0EA5E9' },
            { type: 'arc3d', from: [-1.05, 1.72, 0.0], ctrl: [0.0, 2.22, -0.35], to: [1.05, 1.72, 0.0], color: '#0284C7' },
            { type: 'arc3d', from: [1.05, 1.72, 0.0], ctrl: [0.85, 2.15, 0.85], to: [0.0, 1.72, 1.05], color: '#0369A1' }
          ]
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
          peekSide: 'all',
          cardArrows: [
            { type: 'arc3d', from: [0.0, 1.72, 1.05], ctrl: [0.85, 2.18, 0.85], to: [1.05, 1.72, 0.0], color: '#F59E0B' },
            { type: 'arc3d', from: [1.05, 1.72, 0.0], ctrl: [0.0, 2.25, -0.35], to: [-1.05, 1.72, 0.0], color: '#F59E0B' }
          ],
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
      // 未在顶面朝上的白色棱块（即将被举上小花的那 1 片白瓣）
      for (var i1 = 0; i1 < before.length; i1++) {
        var c1 = before[i1];
        if (isWhiteEdgeCubie(c1) && !(c1.y === 1 && c1.c.U === 'W')) {
          out[Engine.getCubieKey(c1)] = true;
        }
      }
    } else if (lid === 2) {
      // 未归位到底面的白色棱块（即将翻到底下的那 1 块蓝白棱）
      for (var i2 = 0; i2 < before.length; i2++) {
        var c2 = before[i2];
        if (isWhiteEdgeCubie(c2) && !(c2.y === -1 && c2.c.D === 'W')) {
          out[Engine.getCubieKey(c2)] = true;
        }
      }
    } else if (lid === 3) {
      // 底层归位涉及的白底角块
      for (var i3 = 0; i3 < before.length; i3++) {
        var c3 = before[i3];
        if (c3.homeY === -1 && changed[Engine.getCubieKey(c3)]) {
          out[Engine.getCubieKey(c3)] = true;
        }
      }
    } else if (lid === 4) {
      // 中层进槽/顶出涉及的中层棱块
      for (var i4 = 0; i4 < before.length; i4++) {
        var c4 = before[i4];
        if (c4.kind === 'edge' && c4.homeY === 0 && changed[Engine.getCubieKey(c4)]) {
          out[Engine.getCubieKey(c4)] = true;
        }
      }
    } else if (lid === 5) {
      // 顶层棱块中，初始顶面非黄、做完公式翻成黄顶的棱块
      var mapA = {};
      for (var a5 = 0; a5 < after.length; a5++) mapA[Engine.getCubieKey(after[a5])] = after[a5];
      for (var i5 = 0; i5 < before.length; i5++) {
        var c5 = before[i5];
        if (c5.y === 1 && c5.kind === 'edge' && c5.c.U !== 'Y') {
          var key5 = Engine.getCubieKey(c5);
          if (mapA[key5] && mapA[key5].c.U === 'Y') out[key5] = true;
        }
      }
    } else if (lid === 6) {
      // 顶层角块中，初始顶面非黄且在公式中被翻动的角块
      for (var i6 = 0; i6 < before.length; i6++) {
        var c6 = before[i6];
        var key6 = Engine.getCubieKey(c6);
        if (c6.y === 1 && c6.kind === 'corner' && c6.c.U !== 'Y' && changed[key6]) {
          out[key6] = true;
        }
      }
    } else if (lid === 7) {
      // 顶层角块中发生位置互换的角块
      for (var i7 = 0; i7 < before.length; i7++) {
        var c7 = before[i7];
        var key7 = Engine.getCubieKey(c7);
        if (c7.y === 1 && c7.kind === 'corner' && changed[key7]) {
          out[key7] = true;
        }
      }
    } else if (lid === 8) {
      // 顶层棱块中发生轮换的棱块
      for (var i8 = 0; i8 < before.length; i8++) {
        var c8 = before[i8];
        var key8 = Engine.getCubieKey(c8);
        if (c8.y === 1 && c8.kind === 'edge' && changed[key8]) {
          out[key8] = true;
        }
      }
    }

    // 兜底：若某步条件过窄为空，则返回所有 changed 块
    if (Object.keys(out).length === 0) {
      for (var fi = 0; fi < changedList.length; fi++) out[changedList[fi]] = true;
    }
    return out;
  }

  var api = {
    LETTER_RULES: LETTER_RULES,
    LETTER_GROUPS: LETTER_GROUPS,
    LESSONS: LESSONS,
    getLessonById: getLessonById,
    getCaseInitialState: getCaseInitialState,
    getLessonGoalState: getLessonGoalState,
    getCaseFocusKeys: getCaseFocusKeys
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Lessons = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
