(function (global) {
  'use strict';

  // 标准西方配色（全程黄顶白底，蓝-橙-黄顺时针满足右手手性）
  var COLORS = {
    Y: '#FACC15', // 黄 - 顶面 U
    W: '#FFFFFF', // 白 - 底面 D
    B: '#2563EB', // 蓝 - 前面 F
    G: '#16A34A', // 绿 - 后面 B
    R: '#EF4444', // 红 - 右面 R
    O: '#F97316', // 橙 - 左面 L
    DIM: '#CBD5E1' // 聚焦模式柔灰
  };

  var COLOR_NAMES = {
    Y: '黄', W: '白', B: '蓝', G: '绿', R: '红', O: '橙'
  };

  var FACE_VECS = {
    U: [0, 1, 0],
    D: [0, -1, 0],
    F: [0, 0, 1],
    B: [0, 0, -1],
    R: [1, 0, 0],
    L: [-1, 0, 0]
  };

  // [旋转轴, 层坐标(null表示整块旋转), 顺时针在右手坐标系中的符号(+1逆/-1顺)]
  var MOVE_DEF = {
    R: ['x', 1, -1],
    L: ['x', -1, 1],
    U: ['y', 1, -1],
    D: ['y', -1, 1],
    F: ['z', 1, -1],
    B: ['z', -1, 1],
    x: ['x', null, -1],
    y: ['y', null, -1],
    z: ['z', null, -1]
  };

  // 面向小学生的通俗短标签、箭头符号和配色
  var MOVE_INFO = {
    R:  { label: '右↑', arrow: '↑', tip: '上', color: '#EF4444', face: '右' },
    "R'": { label: '右↓', arrow: '↓', tip: '下', color: '#DC2626', face: '右' },
    R2: { label: '右×2', arrow: '⇅', tip: '右两下', color: '#B91C1C', face: '右' },
    L:  { label: '左↓', arrow: '↓', tip: '左', color: '#F97316', face: '左' },
    "L'": { label: '左↑', arrow: '↑', tip: '左', color: '#EA580C', face: '左' },
    L2: { label: '左×2', arrow: '⇅', tip: '左两下', color: '#C2410C', face: '左' },
    U:  { label: '顶←', arrow: '←', tip: '勾', color: '#EAB308', face: '顶' },
    "U'": { label: '顶→', arrow: '→', tip: '回', color: '#CA8A04', face: '顶' },
    U2: { label: '顶×2', arrow: '⇄', tip: '勾勾', color: '#A16207', face: '顶' },
    D:  { label: '底→', arrow: '→', tip: '底右', color: '#64748B', face: '底' },
    "D'": { label: '底←', arrow: '←', tip: '底左', color: '#475569', face: '底' },
    D2: { label: '底×2', arrow: '⇄', tip: '底两下', color: '#334155', face: '底' },
    F:  { label: '前↻', arrow: '↻', tip: '前', color: '#2563EB', face: '前' },
    "F'": { label: '前↺', arrow: '↺', tip: '前回', color: '#1D4ED8', face: '前' },
    F2: { label: '前×2', arrow: '↻²', tip: '前翻', color: '#1E40AF', face: '前' },
    B:  { label: '后↺', arrow: '↺', tip: '后', color: '#16A34A', face: '后' },
    "B'": { label: '后↻', arrow: '↻', tip: '后回', color: '#15803D', face: '后' },
    B2: { label: '后×2', arrow: '↺²', tip: '后后', color: '#166534', face: '后' },
    y:  { label: '整转←', arrow: '⟲', tip: '换右面', color: '#8B5CF6', face: '整体' },
    "y'": { label: '整转→', arrow: '⟳', tip: '换左面', color: '#7C3AED', face: '整体' },
    y2: { label: '整转半圈', arrow: '↻', tip: '转半圈', color: '#6D28D9', face: '整体' },
    x:  { label: '整翻↑', arrow: '↑', tip: '整翻', color: '#8B5CF6', face: '整体' },
    "x'": { label: '整翻↓', arrow: '↓', tip: '整翻', color: '#7C3AED', face: '整体' },
    z:  { label: '整转↻', arrow: '↻', tip: '整转', color: '#8B5CF6', face: '整体' },
    "z'": { label: '整转↺', arrow: '↺', tip: '整转', color: '#7C3AED', face: '整体' }
  };

  function getKind(x, y, z) {
    var count = (x !== 0 ? 1 : 0) + (y !== 0 ? 1 : 0) + (z !== 0 ? 1 : 0);
    if (count === 1) return 'center';
    if (count === 2) return 'edge';
    if (count === 3) return 'corner';
    return 'core';
  }

  function createSolved() {
    var cubies = [];
    for (var x = -1; x <= 1; x++) {
      for (var y = -1; y <= 1; y++) {
        for (var z = -1; z <= 1; z++) {
          if (x === 0 && y === 0 && z === 0) continue;
          var c = {};
          if (y === 1) c.U = 'Y';
          if (y === -1) c.D = 'W';
          if (z === 1) c.F = 'B';
          if (z === -1) c.B = 'G';
          if (x === 1) c.R = 'R';
          if (x === -1) c.L = 'O';
          cubies.push({
            homeX: x,
            homeY: y,
            homeZ: z,
            kind: getKind(x, y, z),
            x: x,
            y: y,
            z: z,
            c: c
          });
        }
      }
    }
    return cubies;
  }

  function cloneState(cubies) {
    var out = new Array(cubies.length);
    for (var i = 0; i < cubies.length; i++) {
      var cb = cubies[i];
      var nc = {};
      for (var k in cb.c) {
        if (Object.prototype.hasOwnProperty.call(cb.c, k)) nc[k] = cb.c[k];
      }
      out[i] = {
        homeX: cb.homeX,
        homeY: cb.homeY,
        homeZ: cb.homeZ,
        kind: cb.kind,
        x: cb.x,
        y: cb.y,
        z: cb.z,
        c: nc
      };
    }
    return out;
  }

  function rotVec(x, y, z, axis, dir) {
    if (axis === 'x') return dir === 1 ? [x, -z, y] : [x, z, -y];
    if (axis === 'y') return dir === 1 ? [z, y, -x] : [-z, y, x];
    return dir === 1 ? [-y, x, z] : [y, -x, z];
  }

  function vecToFace(v) {
    var vx = v[0], vy = v[1], vz = v[2];
    if (vy === 1) return 'U';
    if (vy === -1) return 'D';
    if (vz === 1) return 'F';
    if (vz === -1) return 'B';
    if (vx === 1) return 'R';
    if (vx === -1) return 'L';
    return null;
  }

  function parseAlg(alg) {
    if (!alg) return [];
    if (Array.isArray(alg)) return alg.slice();
    var trimmed = String(alg).trim();
    if (!trimmed) return [];
    return trimmed.split(/\s+/);
  }

  function invertMove(move) {
    if (!move) return move;
    if (move.endsWith('2')) return move;
    if (move.endsWith("'")) return move.slice(0, -1);
    return move + "'";
  }

  function invertAlg(alg) {
    var list = parseAlg(alg);
    var out = [];
    for (var i = list.length - 1; i >= 0; i--) {
      out.push(invertMove(list[i]));
    }
    return out.join(' ');
  }

  function getMoveSpec(move) {
    var base = move[0];
    var suf = move.slice(1);
    var def = MOVE_DEF[base];
    if (!def) throw new Error('未知转动指令: ' + move);
    var axis = def[0];
    var layer = def[1];
    var cwDir = def[2];
    var reps = suf === '2' ? 2 : 1;
    var dir = suf === "'" ? -cwDir : cwDir;
    var angle = dir * reps * (Math.PI / 2);
    return { move: move, base: base, suf: suf, axis: axis, layer: layer, dir: dir, reps: reps, angle: angle };
  }

  function applyMove(cubies, move) {
    var spec = getMoveSpec(move);
    var axis = spec.axis;
    var layer = spec.layer;
    var dir = spec.dir;
    for (var r = 0; r < spec.reps; r++) {
      for (var i = 0; i < cubies.length; i++) {
        var cb = cubies[i];
        var coord = axis === 'x' ? cb.x : (axis === 'y' ? cb.y : cb.z);
        if (layer !== null && coord !== layer) continue;
        var nv = rotVec(cb.x, cb.y, cb.z, axis, dir);
        cb.x = nv[0];
        cb.y = nv[1];
        cb.z = nv[2];
        var nc = {};
        for (var f in cb.c) {
          if (!Object.prototype.hasOwnProperty.call(cb.c, f)) continue;
          var fv = FACE_VECS[f];
          var nf = vecToFace(rotVec(fv[0], fv[1], fv[2], axis, dir));
          nc[nf] = cb.c[f];
        }
        cb.c = nc;
      }
    }
    return cubies;
  }

  function applyAlg(cubies, alg) {
    var moves = parseAlg(alg);
    for (var i = 0; i < moves.length; i++) {
      applyMove(cubies, moves[i]);
    }
    return cubies;
  }

  function getCubie(cubies, x, y, z) {
    for (var i = 0; i < cubies.length; i++) {
      var cb = cubies[i];
      if (cb.x === x && cb.y === y && cb.z === z) return cb;
    }
    return null;
  }

  function getSticker(cubies, x, y, z, face) {
    var cb = getCubie(cubies, x, y, z);
    return cb && cb.c[face] ? cb.c[face] : null;
  }

  // 检查是否每面都是单一纯色（兼容整体 y 旋转后）
  function isSolved(cubies) {
    var faces = ['U', 'D', 'F', 'B', 'R', 'L'];
    var centers = {
      U: getSticker(cubies, 0, 1, 0, 'U'),
      D: getSticker(cubies, 0, -1, 0, 'D'),
      F: getSticker(cubies, 0, 0, 1, 'F'),
      B: getSticker(cubies, 0, 0, -1, 'B'),
      R: getSticker(cubies, 1, 0, 0, 'R'),
      L: getSticker(cubies, -1, 0, 0, 'L')
    };
    for (var i = 0; i < cubies.length; i++) {
      var cb = cubies[i];
      for (var fi = 0; fi < faces.length; fi++) {
        var f = faces[fi];
        if (cb.c[f] && cb.c[f] !== centers[f]) return false;
      }
    }
    return true;
  }

  function checkWhiteCross(cubies) {
    var dCenter = getSticker(cubies, 0, -1, 0, 'D');
    var fCenter = getSticker(cubies, 0, 0, 1, 'F');
    var bCenter = getSticker(cubies, 0, 0, -1, 'B');
    var rCenter = getSticker(cubies, 1, 0, 0, 'R');
    var lCenter = getSticker(cubies, -1, 0, 0, 'L');
    if (dCenter !== 'W') return false;
    return (
      getSticker(cubies, 0, -1, 1, 'D') === 'W' && getSticker(cubies, 0, -1, 1, 'F') === fCenter &&
      getSticker(cubies, 0, -1, -1, 'D') === 'W' && getSticker(cubies, 0, -1, -1, 'B') === bCenter &&
      getSticker(cubies, 1, -1, 0, 'D') === 'W' && getSticker(cubies, 1, -1, 0, 'R') === rCenter &&
      getSticker(cubies, -1, -1, 0, 'D') === 'W' && getSticker(cubies, -1, -1, 0, 'L') === lCenter
    );
  }

  function checkBottomLayer(cubies) {
    var fC = getSticker(cubies, 0, 0, 1, 'F');
    var bC = getSticker(cubies, 0, 0, -1, 'B');
    var rC = getSticker(cubies, 1, 0, 0, 'R');
    var lC = getSticker(cubies, -1, 0, 0, 'L');
    if (getSticker(cubies, 0, -1, 0, 'D') !== 'W') return false;
    for (var i = 0; i < cubies.length; i++) {
      var cb = cubies[i];
      if (cb.y !== -1) continue;
      if (cb.c.D !== 'W') return false;
      if (cb.c.F && cb.c.F !== fC) return false;
      if (cb.c.B && cb.c.B !== bC) return false;
      if (cb.c.R && cb.c.R !== rC) return false;
      if (cb.c.L && cb.c.L !== lC) return false;
    }
    return true;
  }

  function checkF2L(cubies) {
    var fC = getSticker(cubies, 0, 0, 1, 'F');
    var bC = getSticker(cubies, 0, 0, -1, 'B');
    var rC = getSticker(cubies, 1, 0, 0, 'R');
    var lC = getSticker(cubies, -1, 0, 0, 'L');
    if (getSticker(cubies, 0, -1, 0, 'D') !== 'W') return false;
    for (var i = 0; i < cubies.length; i++) {
      var cb = cubies[i];
      if (cb.y > 0) continue;
      if (cb.c.D && cb.c.D !== 'W') return false;
      if (cb.c.F && cb.c.F !== fC) return false;
      if (cb.c.B && cb.c.B !== bC) return false;
      if (cb.c.R && cb.c.R !== rC) return false;
      if (cb.c.L && cb.c.L !== lC) return false;
    }
    return true;
  }

  function checkYellowCross(cubies) {
    return (
      getSticker(cubies, 0, 1, 0, 'U') === 'Y' &&
      getSticker(cubies, 0, 1, 1, 'U') === 'Y' &&
      getSticker(cubies, 0, 1, -1, 'U') === 'Y' &&
      getSticker(cubies, 1, 1, 0, 'U') === 'Y' &&
      getSticker(cubies, -1, 1, 0, 'U') === 'Y'
    );
  }

  function checkYellowTop(cubies) {
    for (var x = -1; x <= 1; x++) {
      for (var z = -1; z <= 1; z++) {
        if (getSticker(cubies, x, 1, z, 'U') !== 'Y') return false;
      }
    }
    return true;
  }

  function getYellowCornerCount(cubies) {
    var coords = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    var n = 0;
    for (var i = 0; i < coords.length; i++) {
      if (getSticker(cubies, coords[i][0], 1, coords[i][1], 'U') === 'Y') n++;
    }
    return n;
  }

  function getTopCornerEyes(cubies) {
    var eyes = [];
    if (getSticker(cubies, -1, 1, 1, 'F') === getSticker(cubies, 1, 1, 1, 'F')) {
      eyes.push({ face: 'F', color: getSticker(cubies, -1, 1, 1, 'F') });
    }
    if (getSticker(cubies, 1, 1, 1, 'R') === getSticker(cubies, 1, 1, -1, 'R')) {
      eyes.push({ face: 'R', color: getSticker(cubies, 1, 1, 1, 'R') });
    }
    if (getSticker(cubies, 1, 1, -1, 'B') === getSticker(cubies, -1, 1, -1, 'B')) {
      eyes.push({ face: 'B', color: getSticker(cubies, 1, 1, -1, 'B') });
    }
    if (getSticker(cubies, -1, 1, -1, 'L') === getSticker(cubies, -1, 1, 1, 'L')) {
      eyes.push({ face: 'L', color: getSticker(cubies, -1, 1, -1, 'L') });
    }
    return eyes;
  }

  function countDaisyPetals(cubies) {
    var pts = [[0, 1], [1, 0], [0, -1], [-1, 0]];
    var n = 0;
    for (var i = 0; i < pts.length; i++) {
      if (getSticker(cubies, pts[i][0], 1, pts[i][1], 'U') === 'W') n++;
    }
    return n;
  }

  function getCubieKey(cb) {
    return cb.homeX + ',' + cb.homeY + ',' + cb.homeZ;
  }

  // 反向消除公式中净整体 y 旋转，方便精准对比哪些块发生了相对移动/翻转
  function alignStateByNetY(state, moves) {
    var list = parseAlg(moves);
    var netY = 0;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m === 'y') netY = (netY + 1) % 4;
      else if (m === "y'") netY = (netY + 3) % 4;
      else if (m === 'y2') netY = (netY + 2) % 4;
    }
    var aligned = cloneState(state);
    var backSteps = (4 - netY) % 4;
    for (var r = 0; r < backSteps; r++) {
      applyMove(aligned, 'y');
    }
    return aligned;
  }

  function stickerSig(c) {
    var keys = Object.keys(c).sort();
    var out = '';
    for (var i = 0; i < keys.length; i++) {
      out += keys[i] + ':' + c[keys[i]] + ';';
    }
    return out;
  }

  function getChangedCubieKeys(before, after, moves) {
    var afterAligned = alignStateByNetY(after, moves);
    var mapAfter = {};
    for (var i = 0; i < afterAligned.length; i++) {
      mapAfter[getCubieKey(afterAligned[i])] = afterAligned[i];
    }
    var changed = [];
    for (var j = 0; j < before.length; j++) {
      var b = before[j];
      var key = getCubieKey(b);
      var a = mapAfter[key];
      if (!a || b.x !== a.x || b.y !== a.y || b.z !== a.z || stickerSig(b.c) !== stickerSig(a.c)) {
        changed.push(key);
      }
    }
    return changed;
  }

  var api = {
    COLORS: COLORS,
    COLOR_NAMES: COLOR_NAMES,
    FACE_VECS: FACE_VECS,
    MOVE_DEF: MOVE_DEF,
    MOVE_INFO: MOVE_INFO,
    createSolved: createSolved,
    cloneState: cloneState,
    parseAlg: parseAlg,
    invertMove: invertMove,
    invertAlg: invertAlg,
    getMoveSpec: getMoveSpec,
    applyMove: applyMove,
    applyAlg: applyAlg,
    getCubie: getCubie,
    getSticker: getSticker,
    isSolved: isSolved,
    checkWhiteCross: checkWhiteCross,
    checkBottomLayer: checkBottomLayer,
    checkF2L: checkF2L,
    checkYellowCross: checkYellowCross,
    checkYellowTop: checkYellowTop,
    getYellowCornerCount: getYellowCornerCount,
    getTopCornerEyes: getTopCornerEyes,
    countDaisyPetals: countDaisyPetals,
    getCubieKey: getCubieKey,
    alignStateByNetY: alignStateByNetY,
    getChangedCubieKeys: getChangedCubieKeys
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Engine = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
