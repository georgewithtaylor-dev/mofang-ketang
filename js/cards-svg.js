(function (global) {
  'use strict';

  var Engine = global.CubeApp.Engine;
  var Lessons = global.CubeApp.Lessons;

  function colorFor(lesson, cb, face, colorCode) {
    if (!colorCode) return Engine.COLORS.DIM;
    if (lesson.isHighlighted(cb, face, colorCode)) {
      return Engine.COLORS[colorCode] || Engine.COLORS.DIM;
    }
    return '#DDE4EE';
  }

  function strokeFor(colorCode) {
    if (colorCode === 'W') return '#94A3B8';
    return '#1E293B';
  }

  // 生成等轴立体 SVG 图卡（顶面 U + 前面 F + 右面 R）
  function renderIsoCard(lesson, caseObj) {
    var st = Lessons.getCaseInitialState(caseObj);
    // 等轴投影中心坐标与基向量（严格右前左分布：U 在上，F 在左下，R 在右下）
    var ox = 56, oy = 53;
    var ux = 11.2, uy = 6.2;   // +X 朝右下
    var vx = -11.2, vy = 6.2;  // +Z 朝左下
    var wx = 0, wy = -12.6;    // +Y 朝上

    function pt(px, py, pz) {
      return [
        (ox + px * ux + py * wx + pz * vx).toFixed(1),
        (oy + px * uy + py * wy + pz * vy).toFixed(1)
      ];
    }

    function poly(pts, fill, stroke, sw) {
      var str = pts.map(function (p) { return p[0] + ',' + p[1]; }).join(' ');
      return '<polygon points="' + str + '" fill="' + fill + '" stroke="' + (stroke || '#1E293B') + '" stroke-width="' + (sw || 1.6) + '" stroke-linejoin="round"/>';
    }

    var svg = ['<svg viewBox="0 0 112 104" class="card-svg" aria-hidden="true">'];
    // 外壳底影
    svg.push('<ellipse cx="56" cy="96" rx="28" ry="5" fill="rgba(30,41,59,0.12)"/>');

    // 先画 3 个面的黑色底框
    svg.push(poly([pt(-1.5, 1.5, -1.5), pt(1.5, 1.5, -1.5), pt(1.5, 1.5, 1.5), pt(-1.5, 1.5, 1.5)], '#1E293B', '#1E293B', 2.4));
    svg.push(poly([pt(-1.5, 1.5, 1.5), pt(1.5, 1.5, 1.5), pt(1.5, -1.5, 1.5), pt(-1.5, -1.5, 1.5)], '#1E293B', '#1E293B', 2.4));
    svg.push(poly([pt(1.5, 1.5, 1.5), pt(1.5, 1.5, -1.5), pt(1.5, -1.5, -1.5), pt(1.5, -1.5, 1.5)], '#1E293B', '#1E293B', 2.4));

    var pad = 0.08;
    // 顶面 U (y=1)
    for (var x = -1; x <= 1; x++) {
      for (var z = -1; z <= 1; z++) {
        var cbU = Engine.getCubie(st, x, 1, z);
        var colU = cbU ? cbU.c.U : null;
        var fillU = colorFor(lesson, cbU, 'U', colU);
        svg.push(poly([
          pt(x - 0.5 + pad, 1.5, z - 0.5 + pad),
          pt(x + 0.5 - pad, 1.5, z - 0.5 + pad),
          pt(x + 0.5 - pad, 1.5, z + 0.5 - pad),
          pt(x - 0.5 + pad, 1.5, z + 0.5 - pad)
        ], fillU, strokeFor(fillU === Engine.COLORS.W ? 'W' : ''), 1));
      }
    }
    // 前面 F (z=1)
    for (var xf = -1; xf <= 1; xf++) {
      for (var yf = -1; yf <= 1; yf++) {
        var cbF = Engine.getCubie(st, xf, yf, 1);
        var colF = cbF ? cbF.c.F : null;
        var fillF = colorFor(lesson, cbF, 'F', colF);
        svg.push(poly([
          pt(xf - 0.5 + pad, yf + 0.5 - pad, 1.5),
          pt(xf + 0.5 - pad, yf + 0.5 - pad, 1.5),
          pt(xf + 0.5 - pad, yf - 0.5 + pad, 1.5),
          pt(xf - 0.5 + pad, yf - 0.5 + pad, 1.5)
        ], fillF, strokeFor(fillF === Engine.COLORS.W ? 'W' : ''), 1));
      }
    }
    // 右面 R (x=1)
    for (var zr = -1; zr <= 1; zr++) {
      for (var yr = -1; yr <= 1; yr++) {
        var cbR = Engine.getCubie(st, 1, yr, zr);
        var colR = cbR ? cbR.c.R : null;
        var fillR = colorFor(lesson, cbR, 'R', colR);
        svg.push(poly([
          pt(1.5, yr + 0.5 - pad, zr + 0.5 - pad),
          pt(1.5, yr + 0.5 - pad, zr - 0.5 + pad),
          pt(1.5, yr - 0.5 + pad, zr - 0.5 + pad),
          pt(1.5, yr - 0.5 + pad, zr + 0.5 - pad)
        ], fillR, strokeFor(fillR === Engine.COLORS.W ? 'W' : ''), 1));
      }
    }

    // 针对性叠加引导箭头（白描边确保清晰）
    svg.push(renderIsoArrow(caseObj.cardArrow));
    svg.push('</svg>');
    return svg.join('');
  }

  function arrowLine(d, color) {
    return (
      '<path d="' + d + '" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'
    );
  }

  function arrowHead(points, color) {
    return (
      '<polygon points="' + points + '" fill="' + color + '" stroke="#FFFFFF" stroke-width="1.8" stroke-linejoin="round"/>'
    );
  }

  function renderIsoArrow(kind) {
    if (!kind) return '';
    switch (kind) {
      case 'right-up':
        return arrowLine('M69 65 L69 40', '#EF4444') + arrowHead('69,31 63,43 75,43', '#EF4444');
      case 'front-flip':
        return arrowLine('M45 86 Q28 78 33 56', '#2563EB') + arrowHead('35,47 26,57 39,60', '#2563EB') +
               '<circle cx="48" cy="84" r="7" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.8"/><text x="48" y="87" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2563EB">白</text>';
      case 'room-up':
        return arrowLine('M41 37 Q55 44 68 37', '#EAB308') + arrowHead('75,34 64,33 69,43', '#EAB308') +
               arrowLine('M74 66 L74 47', '#EF4444') + arrowHead('74,39 68,49 80,49', '#EF4444');
      case 'flip-up':
        return arrowLine('M34 46 Q45 55 54 64', '#2563EB') + arrowHead('58,69 56,57 47,65', '#2563EB');
      case 'front-down':
        return arrowLine('M43 44 Q43 66 43 76', '#2563EB') + arrowHead('43,84 37,73 49,73', '#2563EB');
      case 'u-down':
        return arrowLine('M68 35 Q56 44 43 40', '#EAB308') + arrowHead('36,37 45,35 42,46', '#EAB308');
      case 'u2-down':
        return arrowLine('M56 17 Q37 22 40 37', '#EAB308') + arrowHead('42,44 35,34 46,33', '#EAB308');
      case 'corner-r':
        return '<circle cx="67" cy="48" r="6" fill="#FFFFFF" stroke="#10B981" stroke-width="2.2"/>' +
               arrowLine('M76 58 Q83 45 77 33', '#10B981') + arrowHead('74,26 72,37 83,33', '#10B981');
      case 'corner-f':
        return '<circle cx="48" cy="54" r="6" fill="#FFFFFF" stroke="#2563EB" stroke-width="2.2"/>' +
               arrowLine('M48 41 Q35 37 29 29', '#2563EB') + arrowHead('24,23 26,34 35,28', '#2563EB');
      case 'corner-u':
        return '<circle cx="56" cy="42" r="6" fill="#FFFFFF" stroke="#10B981" stroke-width="2.2"/>' +
               '<rect x="74" y="13" width="24" height="16" rx="8" fill="#10B981"/><text x="86" y="24" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">×3</text>';
      case 'corner-d':
        return arrowLine('M72 78 L72 58', '#F59E0B') + arrowHead('72,50 66,60 78,60', '#F59E0B') +
               '<rect x="74" y="13" width="24" height="16" rx="8" fill="#F59E0B"/><text x="86" y="24" text-anchor="middle" font-size="9.5" font-weight="800" fill="#FFFFFF">×2</text>';
      case 'mid-right':
        return arrowLine('M45 40 Q68 48 68 62', '#EF4444') + arrowHead('68,70 62,59 74,59', '#EF4444');
      case 'mid-left':
        return arrowLine('M45 40 Q27 48 27 62', '#F97316') + arrowHead('27,70 21,59 33,59', '#F97316');
      case 'mid-stuck':
        return arrowLine('M64 62 L52 44', '#F59E0B') + arrowHead('47,37 48,49 58,43', '#F59E0B');
      default:
        return '';
    }
  }

  // 生成顶面俯视 + 四周侧条 SVG 图卡（用于第 5~8 步）
  function renderTopCard(lesson, caseObj) {
    var st = Lessons.getCaseInitialState(caseObj);
    var size = 22;
    var gap = 2.5;
    var startX = 20;
    var startY = 17;
    var bar = 7.5;

    var svg = ['<svg viewBox="0 0 112 104" class="card-svg" aria-hidden="true">'];
    // 底框
    var gridSize = size * 3 + gap * 2;
    svg.push('<rect x="' + (startX - 4) + '" y="' + (startY - 4) + '" width="' + (gridSize + 8) + '" height="' + (gridSize + 8) + '" rx="7" fill="#1E293B"/>');

    // 3x3 顶面格子 (z=-1 上方, z=1 下方; x=-1 左, x=1 右)
    for (var rz = -1; rz <= 1; rz++) {
      for (var cx = -1; cx <= 1; cx++) {
        var gx = startX + (cx + 1) * (size + gap);
        var gy = startY + (rz + 1) * (size + gap);
        var cb = Engine.getCubie(st, cx, 1, rz);
        var col = cb ? cb.c.U : null;
        var fill = colorFor(lesson, cb, 'U', col);
        svg.push('<rect x="' + gx.toFixed(1) + '" y="' + gy.toFixed(1) + '" width="' + size + '" height="' + size + '" rx="4" fill="' + fill + '"/>');
      }
    }

    // 四周侧边条（按教学步骤显示全部颜色或只标黄色点）
    var showSideAll = caseObj.showEyes || caseObj.showCycle;
    var showYellowOnly = caseObj.showYellowDots;

    if (showSideAll || showYellowOnly) {
      // 后边 B (z=-1, top of SVG)
      for (var bx = -1; bx <= 1; bx++) {
        var cbB = Engine.getCubie(st, bx, 1, -1);
        var bCol = cbB.c.B;
        var drawB = showSideAll || (showYellowOnly && bCol === 'Y');
        if (!drawB) continue;
        var pxB = startX + (bx + 1) * (size + gap) + 1;
        svg.push('<rect x="' + pxB.toFixed(1) + '" y="' + (startY - bar - 5.5) + '" width="' + (size - 2) + '" height="' + (bar - 1) + '" rx="3" fill="' + Engine.COLORS[bCol] + '" stroke="#1E293B" stroke-width="1"/>');
      }
      // 前边 F (z=1, bottom of SVG)
      for (var fx = -1; fx <= 1; fx++) {
        var cbF = Engine.getCubie(st, fx, 1, 1);
        var fCol = cbF.c.F;
        var drawF = showSideAll || (showYellowOnly && fCol === 'Y');
        if (!drawF) continue;
        var pxF = startX + (fx + 1) * (size + gap) + 1;
        svg.push('<rect x="' + pxF.toFixed(1) + '" y="' + (startY + gridSize + 5.5) + '" width="' + (size - 2) + '" height="' + (bar - 1) + '" rx="3" fill="' + Engine.COLORS[fCol] + '" stroke="#1E293B" stroke-width="1"/>');
      }
      // 左边 L (x=-1, left of SVG)
      for (var lz = -1; lz <= 1; lz++) {
        var cbL = Engine.getCubie(st, -1, 1, lz);
        var lCol = cbL.c.L;
        var drawL = showSideAll || (showYellowOnly && lCol === 'Y');
        if (!drawL) continue;
        var pyL = startY + (lz + 1) * (size + gap) + 1;
        svg.push('<rect x="' + (startX - bar - 5.5) + '" y="' + pyL.toFixed(1) + '" width="' + (bar - 1) + '" height="' + (size - 2) + '" rx="3" fill="' + Engine.COLORS[lCol] + '" stroke="#1E293B" stroke-width="1"/>');
      }
      // 右边 R (x=1, right of SVG)
      for (var rz2 = -1; rz2 <= 1; rz2++) {
        var cbR = Engine.getCubie(st, 1, 1, rz2);
        var rCol = cbR.c.R;
        var drawR = showSideAll || (showYellowOnly && rCol === 'Y');
        if (!drawR) continue;
        var pyR = startY + (rz2 + 1) * (size + gap) + 1;
        svg.push('<rect x="' + (startX + gridSize + 5.5) + '" y="' + pyR.toFixed(1) + '" width="' + (bar - 1) + '" height="' + (size - 2) + '" rx="3" fill="' + Engine.COLORS[rCol] + '" stroke="#1E293B" stroke-width="1"/>');
      }
    }

    // 第 7 步双眼提示（用可爱的眼睛框标出后方一对同色角块）
    if (caseObj.showEyes) {
      var eyes = Engine.getTopCornerEyes(st);
      var backEye = false;
      for (var ei = 0; ei < eyes.length; ei++) {
        if (eyes[ei].face === 'B') backEye = true;
      }
      if (backEye) {
        svg.push('<line x1="30" y1="6.5" x2="82" y2="6.5" stroke="#EC4899" stroke-width="2.6" stroke-dasharray="4 3"/>');
        svg.push('<circle cx="31" cy="7.5" r="4" fill="#FFFFFF" stroke="#EC4899" stroke-width="1.8"/><circle cx="31" cy="7.5" r="1.6" fill="#1E293B"/>');
        svg.push('<circle cx="81" cy="7.5" r="4" fill="#FFFFFF" stroke="#EC4899" stroke-width="1.8"/><circle cx="81" cy="7.5" r="1.6" fill="#1E293B"/>');
      } else {
        svg.push('<text x="56" y="57" text-anchor="middle" font-size="13" font-weight="900" fill="#EC4899">无双眼</text>');
      }
    }

    // 第 8 步三棱循环箭头提示
    if (caseObj.showCycle === 'ccw') {
      svg.push(arrowLine('M56 76 L80 52 L32 52 Z', 'rgba(22,163,74,0.85)'));
      svg.push(arrowHead('82,50 72,49 77,58', '#15803D'));
    } else if (caseObj.showCycle === 'cw') {
      svg.push(arrowLine('M56 76 L32 52 L80 52 Z', 'rgba(2,132,199,0.85)'));
      svg.push(arrowHead('30,50 40,49 35,58', '#0369A1'));
    } else if (caseObj.showCycle === 'none') {
      svg.push('<text x="56" y="57" text-anchor="middle" font-size="11.5" font-weight="900" fill="#D97706">全没好</text>');
    }

    // 第 6 步小鱼简笔轮廓
    if (caseObj.id === 's6-sune') {
      svg.push('<polygon points="31,74 31,55 56,31 80,55 56,74" fill="none" stroke="#EA580C" stroke-width="2" stroke-dasharray="3 2" opacity="0.65"/>');
      svg.push('<circle cx="31" cy="74" r="3.4" fill="#1E293B"/>');
    } else if (caseObj.id === 's6-antisune') {
      svg.push('<polygon points="80,74 80,55 56,31 31,55 56,74" fill="none" stroke="#0284C7" stroke-width="2" stroke-dasharray="3 2" opacity="0.65"/>');
      svg.push('<circle cx="80" cy="74" r="3.4" fill="#1E293B"/>');
    }

    svg.push('</svg>');
    return svg.join('');
  }

  function renderCardSVG(lesson, caseObj) {
    if (caseObj.cardType === 'top') {
      return renderTopCard(lesson, caseObj);
    }
    return renderIsoCard(lesson, caseObj);
  }

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Cards = {
    renderCardSVG: renderCardSVG
  };
})(window);
