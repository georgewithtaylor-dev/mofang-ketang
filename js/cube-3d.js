(function (global) {
  'use strict';

  var Engine = global.CubeApp.Engine;

  // 六个局部面的四个顶点（从外侧看逆时针，确保法线指向外部）
  var FACE_QUADS = {
    U: { n: [0, 1, 0],  pts: [[-0.5, 0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
    D: { n: [0, -1, 0], pts: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [-0.5, -0.5, -0.5]] },
    F: { n: [0, 0, 1],  pts: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
    B: { n: [0, 0, -1], pts: [[0.5, 0.5, -0.5], [-0.5, 0.5, -0.5], [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5]] },
    R: { n: [1, 0, 0],  pts: [[0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5]] },
    L: { n: [-1, 0, 0], pts: [[-0.5, 0.5, -0.5], [-0.5, 0.5, 0.5], [-0.5, -0.5, 0.5], [-0.5, -0.5, -0.5]] }
  };
  var FACE_KEYS = ['U', 'D', 'F', 'B', 'R', 'L'];
  var LIGHT_DIR = norm3([0.38, 0.78, 0.52]);

  function rotAxis(v, axis, angle) {
    var c = Math.cos(angle);
    var s = Math.sin(angle);
    var x = v[0], y = v[1], z = v[2];
    if (axis === 'x') return [x, y * c - z * s, y * s + z * c];
    if (axis === 'y') return [x * c + z * s, y, -x * s + z * c];
    return [x * c - y * s, x * s + y * c, z];
  }

  function clamp(val, lo, hi) {
    return val < lo ? lo : (val > hi ? hi : val);
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function shadeColor(hex, factor) {
    var rgb = hexToRgb(hex);
    var r = clamp(Math.round(rgb[0] * factor), 0, 255);
    var g = clamp(Math.round(rgb[1] * factor), 0, 255);
    var b = clamp(Math.round(rgb[2] * factor), 0, 255);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function dot3(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function norm3(v) {
    var len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function camPosWorld(yaw, pitch, camDist) {
    var cp = Math.cos(pitch);
    var sp = Math.sin(pitch);
    var cy = Math.cos(yaw);
    var sy = Math.sin(yaw);
    return [
      camDist * cp * sy,
      camDist * sp,
      camDist * cp * cy
    ];
  }

  function makeProjector(width, height, yaw, pitch, camDist, focalScale, centerYRatio) {
    var cy = Math.cos(-yaw), sy = Math.sin(-yaw);
    var cp = Math.cos(-pitch), sp = Math.sin(-pitch);
    var baseSize = Math.min(width, height);
    var focal = baseSize * (focalScale || 1.18);
    var cx = width * 0.5;
    var cyScreen = height * (centerYRatio || 0.44);
    return function (p) {
      var x1 = p[0] * cy + p[2] * sy;
      var z1 = -p[0] * sy + p[2] * cy;
      var y1 = p[1];
      var y2 = y1 * cp + z1 * sp;
      var z2 = -y1 * sp + z1 * cp;
      var depth = camDist - z2;
      var scale = focal / Math.max(depth, 0.5);
      return {
        x: cx + x1 * scale,
        y: cyScreen - y2 * scale,
        z: z2
      };
    };
  }

  function drawRoundedPoly(ctx, pts, radiusRatio) {
    var n = pts.length;
    var r = radiusRatio || 0.14;
    ctx.beginPath();
    for (var i = 0; i < n; i++) {
      var prev = pts[(i + n - 1) % n];
      var cur = pts[i];
      var next = pts[(i + 1) % n];
      var p1x = cur.x + (prev.x - cur.x) * r;
      var p1y = cur.y + (prev.y - cur.y) * r;
      var p2x = cur.x + (next.x - cur.x) * r;
      var p2y = cur.y + (next.y - cur.y) * r;
      if (i === 0) ctx.moveTo(p1x, p1y);
      else ctx.lineTo(p1x, p1y);
      ctx.quadraticCurveTo(cur.x, cur.y, p2x, p2y);
    }
    ctx.closePath();
  }

  function drawCubie(ctx, cb, camWorld, project, turn, opts) {
    var inTurn = false;
    if (turn) {
      var coord = turn.axis === 'x' ? cb.x : (turn.axis === 'y' ? cb.y : cb.z);
      inTurn = turn.layer === null || coord === turn.layer;
    }

    var half = 0.488;
    var stickerPad = 0.405;
    var stickerLift = 0.494;
    var focusEnabled = opts.focusEnabled;
    var focusFn = opts.focusFn;
    var heroKeys = opts.heroKeys;
    var isHero = !!(heroKeys && heroKeys[Engine.getCubieKey(cb)]);
    var heroColor = opts.heroColor || '#F59E0B';
    var pulse = typeof opts.pulse === 'number' ? opts.pulse : 1;
    var faceLabelMode = opts.faceLabelMode || 'none';
    var lineScale = opts.lineScale || 1;

    for (var fi = 0; fi < FACE_KEYS.length; fi++) {
      var faceKey = FACE_KEYS[fi];
      var fq = FACE_QUADS[faceKey];

      var nW = fq.n;
      var cW = [cb.x + fq.n[0] * half, cb.y + fq.n[1] * half, cb.z + fq.n[2] * half];
      if (inTurn && turn.angle !== 0) {
        cW = rotAxis(cW, turn.axis, turn.angle);
        nW = rotAxis(nW, turn.axis, turn.angle);
      }

      var toCam = [camWorld[0] - cW[0], camWorld[1] - cW[1], camWorld[2] - cW[2]];
      if (dot3(nW, toCam) <= 0.001) continue;

      // 塑料块底面
      var basePts = [];
      for (var pi = 0; pi < 4; pi++) {
        var lp = fq.pts[pi];
        var wp = [cb.x + lp[0] * (half * 2), cb.y + lp[1] * (half * 2), cb.z + lp[2] * (half * 2)];
        if (inTurn && turn.angle !== 0) wp = rotAxis(wp, turn.axis, turn.angle);
        basePts.push(project(wp));
      }
      drawRoundedPoly(ctx, basePts, 0.14);
      var bodyShade = 0.88 + Math.max(0, dot3(nW, LIGHT_DIR)) * 0.24;
      ctx.fillStyle = shadeColor('#1E293B', bodyShade);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(0.6, 0.9 * lineScale);
      ctx.stroke();

      var colorCode = cb.c[faceKey];
      if (!colorCode) continue;

      var highlighted = true;
      if (isHero) {
        highlighted = true;
      } else if (focusEnabled && typeof focusFn === 'function') {
        highlighted = !!focusFn(cb, faceKey, colorCode);
      }

      var baseHex = highlighted ? (Engine.COLORS[colorCode] || '#CBD5E1') : '#CBD5E1';
      var light = 0.82 + Math.max(0, dot3(nW, LIGHT_DIR)) * 0.24;
      if (!highlighted) light = 0.86 + Math.max(0, dot3(nW, LIGHT_DIR)) * 0.14;
      if (isHero) light = Math.min(1.06, light + 0.08);

      var sPts = [];
      for (var si = 0; si < 4; si++) {
        var sp = fq.pts[si];
        var sx = fq.n[0] !== 0 ? fq.n[0] * stickerLift : sp[0] * 2 * stickerPad;
        var sy = fq.n[1] !== 0 ? fq.n[1] * stickerLift : sp[1] * 2 * stickerPad;
        var sz = fq.n[2] !== 0 ? fq.n[2] * stickerLift : sp[2] * 2 * stickerPad;
        var swp = [cb.x + sx, cb.y + sy, cb.z + sz];
        if (inTurn && turn.angle !== 0) swp = rotAxis(swp, turn.axis, turn.angle);
        sPts.push(project(swp));
      }

      // 移动块醒目发光外框（底衬白色 + 主题亮色粗描边）
      if (isHero) {
        drawRoundedPoly(ctx, basePts, 0.16);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.72 + 0.22 * pulse).toFixed(2) + ')';
        ctx.lineWidth = Math.max(2.2, 4.2 * lineScale);
        ctx.stroke();

        ctx.strokeStyle = heroColor;
        ctx.lineWidth = Math.max(1.5, 2.5 * lineScale);
        ctx.stroke();
      }

      drawRoundedPoly(ctx, sPts, 0.22);
      ctx.fillStyle = shadeColor(baseHex, colorCode === 'W' && highlighted ? Math.min(1.0, light + 0.06) : light);
      ctx.fill();
      if (isHero) {
        ctx.strokeStyle = colorCode === 'W' ? heroColor : 'rgba(255,255,255,0.92)';
        ctx.lineWidth = Math.max(1.2, 1.8 * lineScale);
        ctx.stroke();
      } else if (highlighted) {
        ctx.strokeStyle = colorCode === 'W' ? 'rgba(148,163,184,0.7)' : 'rgba(255,255,255,0.36)';
        ctx.lineWidth = Math.max(0.7, 1.0 * lineScale);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(100,116,139,0.22)';
        ctx.lineWidth = Math.max(0.5, 0.7 * lineScale);
        ctx.stroke();
      }

      // 中心面字母标记：'all' 画全部 6 面，'ufr' 仅画空间上的 U/F/R 三面
      var drawLetter = false;
      if (cb.kind === 'center') {
        if (faceLabelMode === 'all') {
          drawLetter = true;
        } else if (faceLabelMode === 'ufr' && (faceKey === 'U' || faceKey === 'F' || faceKey === 'R')) {
          drawLetter = true;
        }
      }

      if (drawLetter) {
        var mx = (sPts[0].x + sPts[1].x + sPts[2].x + sPts[3].x) * 0.25;
        var my = (sPts[0].y + sPts[1].y + sPts[2].y + sPts[3].y) * 0.25;
        var dx = sPts[1].x - sPts[0].x, dy = sPts[1].y - sPts[0].y;
        var dx2 = sPts[2].x - sPts[1].x, dy2 = sPts[2].y - sPts[1].y;
        var minEdge = Math.min(Math.sqrt(dx * dx + dy * dy), Math.sqrt(dx2 * dx2 + dy2 * dy2));
        var fSize = Math.max(9.5, Math.min(28, minEdge * 0.64));
        ctx.save();
        ctx.font = '900 ' + fSize.toFixed(1) + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var lightBg = !highlighted || colorCode === 'Y' || colorCode === 'W';
        if (lightBg) {
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = 'rgba(15,23,42,0.55)';
        }
        ctx.lineWidth = Math.max(1.5, fSize * 0.14);
        ctx.strokeText(faceKey, mx, my + 0.5);
        ctx.fillText(faceKey, mx, my + 0.5);
        ctx.restore();
      }
    }
  }

  // 在 3D 魔方顶层后边 B 与左边 L 外缘浮贴侧色条（帮助看清背面双眼与黄点）
  function drawPeekSideStrips(ctx, state, project, mode, goalAllEyes, lineScale) {
    if (!mode) return;
    var pad = 0.40;
    var liftY = 1.54;
    var outDist = 1.72;
    var depthW = 0.24;

    function drawStrip(p1, p2, p3, p4, colorCode) {
      var pts = [project(p1), project(p2), project(p3), project(p4)];
      drawRoundedPoly(ctx, pts, 0.2);
      ctx.fillStyle = Engine.COLORS[colorCode] || '#CBD5E1';
      ctx.fill();
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = Math.max(0.8, 1.3 * lineScale);
      ctx.stroke();
    }

    // 后边 B (z = -1)
    for (var bx = -1; bx <= 1; bx++) {
      var cbB = Engine.getCubie(state, bx, 1, -1);
      var bCol = cbB && cbB.c.B;
      if (!bCol) continue;
      if (mode === 'yellow' && bCol !== 'Y') continue;
      drawStrip(
        [bx - pad, liftY, -outDist - depthW],
        [bx + pad, liftY, -outDist - depthW],
        [bx + pad, liftY, -outDist],
        [bx - pad, liftY, -outDist],
        bCol
      );
    }

    // 左边 L (x = -1)
    for (var lz = -1; lz <= 1; lz++) {
      var cbL = Engine.getCubie(state, -1, 1, lz);
      var lCol = cbL && cbL.c.L;
      if (!lCol) continue;
      if (mode === 'yellow' && lCol !== 'Y') continue;
      drawStrip(
        [-outDist - depthW, liftY, lz - pad],
        [-outDist, liftY, lz - pad],
        [-outDist, liftY, lz + pad],
        [-outDist - depthW, liftY, lz + pad],
        lCol
      );
    }

    // 第 7 步双眼提示：在后方外缘画可爱粉色双眼标记
    if (mode === 'eyes') {
      var eyes = Engine.getTopCornerEyes(state);
      var hasBackEye = false;
      for (var ei = 0; ei < eyes.length; ei++) {
        if (eyes[ei].face === 'B') hasBackEye = true;
      }
      if (goalAllEyes || hasBackEye) {
        var eL = project([-1.0, liftY + 0.08, -outDist - depthW - 0.14]);
        var eR = project([1.0, liftY + 0.08, -outDist - depthW - 0.14]);
        ctx.save();
        ctx.strokeStyle = '#EC4899';
        ctx.lineWidth = Math.max(1.5, 2.2 * lineScale);
        ctx.setLineDash([4 * lineScale, 3 * lineScale]);
        ctx.beginPath();
        ctx.moveTo(eL.x, eL.y);
        ctx.lineTo(eR.x, eR.y);
        ctx.stroke();
        ctx.setLineDash([]);
        var er = Math.max(3.2, 4.8 * lineScale);
        [eL, eR].forEach(function (ep) {
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, er, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#EC4899';
          ctx.lineWidth = Math.max(1.2, 1.8 * lineScale);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, er * 0.42, 0, Math.PI * 2);
          ctx.fillStyle = '#1E293B';
          ctx.fill();
        });
        ctx.restore();
      }
    }
  }

  // 底面 3D 映射托盘（第 1、2 步目标卡专用）：动态计算屏幕下移量，严格位于魔方最底角下方 +12px，完全不被挡住
  function drawBottomMirror(ctx, state, project, opts) {
    var lineScale = opts.lineScale || 1;
    var yBase = -1.5;
    var halfBoard = 1.46;

    // 1. 计算魔方 8 个外角投影后的最底端 Y 值
    var cubeMaxY = -9999;
    var cubeLeftCorner = null;
    var cubeRightCorner = null;
    for (var cx = -1; cx <= 1; cx += 2) {
      for (var cy = -1; cy <= 1; cy += 2) {
        for (var cz = -1; cz <= 1; cz += 2) {
          var cpt = project([cx * 1.5, cy * 1.5, cz * 1.5]);
          if (cpt.y > cubeMaxY) cubeMaxY = cpt.y;
          if (cy === -1 && (!cubeLeftCorner || cpt.x < cubeLeftCorner.x)) cubeLeftCorner = cpt;
          if (cy === -1 && (!cubeRightCorner || cpt.x > cubeRightCorner.x)) cubeRightCorner = cpt;
        }
      }
    }

    // 2. 用真实底面 y = -1.5 同比例投影计算托盘最顶端 Y 值，动态算出下移量 shiftY
    var rawCorners = [
      project([-halfBoard, yBase, -halfBoard]),
      project([halfBoard, yBase, -halfBoard]),
      project([halfBoard, yBase, halfBoard]),
      project([-halfBoard, yBase, halfBoard])
    ];
    var trayMinY = 9999;
    for (var ri = 0; ri < 4; ri++) {
      if (rawCorners[ri].y < trayMinY) trayMinY = rawCorners[ri].y;
    }
    var gap = Math.max(10, Math.round(13 * (opts.gapScale || 1)));
    var shiftY = (cubeMaxY - trayMinY) + gap;

    function shifted(pt3) {
      var p = project(pt3);
      return { x: p.x, y: p.y + shiftY, z: p.z };
    }

    var basePts = [
      shifted([-halfBoard, yBase, -halfBoard]),
      shifted([halfBoard, yBase, -halfBoard]),
      shifted([halfBoard, yBase, halfBoard]),
      shifted([-halfBoard, yBase, halfBoard])
    ];

    // 3. 轻柔虚线连接示意“底面往下拉出来看”
    ctx.save();
    ctx.strokeStyle = 'rgba(100,116,139,0.45)';
    ctx.lineWidth = Math.max(1, 1.3 * lineScale);
    ctx.setLineDash([3, 3]);
    var tLeft = basePts[0], tRight = basePts[2];
    for (var ti = 0; ti < 4; ti++) {
      if (basePts[ti].x < tLeft.x) tLeft = basePts[ti];
      if (basePts[ti].x > tRight.x) tRight = basePts[ti];
    }
    if (cubeLeftCorner) {
      ctx.beginPath();
      ctx.moveTo(cubeLeftCorner.x, cubeLeftCorner.y);
      ctx.lineTo(tLeft.x, tLeft.y);
      ctx.stroke();
    }
    if (cubeRightCorner) {
      ctx.beginPath();
      ctx.moveTo(cubeRightCorner.x, cubeRightCorner.y);
      ctx.lineTo(tRight.x, tRight.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 4. 绘制底面托盘边框与 9 格贴纸
    drawRoundedPoly(ctx, basePts, 0.14);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = Math.max(1.2, 2.0 * lineScale);
    ctx.stroke();

    var pad = 0.39;
    var lift = yBase + 0.01;
    for (var x = -1; x <= 1; x++) {
      for (var z = -1; z <= 1; z++) {
        var cb = Engine.getCubie(state, x, -1, z);
        var col = cb && cb.c.D;
        var hl = true;
        if (opts.focusEnabled && typeof opts.focusFn === 'function') {
          hl = !!opts.focusFn(cb, 'D', col);
        }
        var tPts = [
          shifted([x - pad, lift, z - pad]),
          shifted([x + pad, lift, z - pad]),
          shifted([x + pad, lift, z + pad]),
          shifted([x - pad, lift, z + pad])
        ];
        drawRoundedPoly(ctx, tPts, 0.22);
        ctx.fillStyle = hl ? (Engine.COLORS[col] || '#CBD5E1') : '#CBD5E1';
        ctx.fill();
        if (hl && col === 'W') {
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = Math.max(0.8, 1.1 * lineScale);
          ctx.stroke();
        }
      }
    }

    // 左侧小角标提示这是底面
    var lblY = (cubeMaxY + basePts[0].y + basePts[2].y) / 3;
    var lblX = Math.max(24, tLeft.x - 16);
    ctx.fillStyle = 'rgba(30,41,59,0.72)';
    ctx.font = '800 ' + Math.max(9.5, 11 * lineScale) + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('底面', lblX + 10, lblY + 14);
    ctx.restore();
  }

  // 统一风格 3D 箭头绘制器（白粗外描边 + 彩色主体 + 白描边三角箭头 + 可选角标）
  function drawArrowPolyline(ctx, pts, color, lineScale, badgeText) {
    if (!pts || pts.length < 3) return;
    var outerW = Math.max(5.5, 10.5 * lineScale);
    var innerW = Math.max(3.2, 5.8 * lineScale);
    var headLen = Math.max(9.5, 14.5 * lineScale);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.lineWidth = outerW;
    ctx.stroke();

    ctx.strokeStyle = color || '#EF4444';
    ctx.lineWidth = innerW;
    ctx.stroke();

    var tip = pts[pts.length - 1];
    var prev = pts[Math.max(0, pts.length - 3)];
    var ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    ctx.beginPath();
    ctx.moveTo(tip.x + Math.cos(ang) * (3.5 * lineScale), tip.y + Math.sin(ang) * (3.5 * lineScale));
    ctx.lineTo(tip.x - Math.cos(ang - 0.56) * headLen, tip.y - Math.sin(ang - 0.56) * headLen);
    ctx.lineTo(tip.x - Math.cos(ang + 0.56) * headLen, tip.y - Math.sin(ang + 0.56) * headLen);
    ctx.closePath();
    ctx.fillStyle = color || '#EF4444';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, 2.4 * lineScale);
    ctx.fill();
    ctx.stroke();

    if (badgeText) {
      var mid = pts[Math.floor(pts.length * 0.48)];
      var br = Math.max(9.5, 13 * lineScale);
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, br, 0, Math.PI * 2);
      ctx.fillStyle = color || '#EF4444';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(1.6, 2.2 * lineScale);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 ' + Math.round(br * 0.88) + 'px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, mid.x, mid.y + 0.5);
    }
    ctx.restore();
  }

  function sampleMoveArrowPts(move, project) {
    var spec;
    try { spec = Engine.getMoveSpec(move); } catch (e) { return null; }
    var axis = spec.axis;
    var dir = spec.dir;
    var mag = spec.reps === 2 ? 1.2 : 0.92;
    var base = spec.base;
    var p0;

    if (axis === 'x') {
      var xPos = base === 'R' ? 1.55 : (base === 'L' ? -1.55 : 0);
      p0 = dir < 0 ? [xPos, -0.45, 2.02] : [xPos, 1.38, 1.55];
    } else if (axis === 'y') {
      var yPos = base === 'U' ? 1.22 : (base === 'D' ? -1.22 : 0);
      var rZ = base === 'y' ? 2.15 : 1.92;
      p0 = dir < 0 ? [1.05, yPos, rZ] : [-1.05, yPos, rZ];
    } else {
      var zPos = base === 'F' ? 1.65 : (base === 'B' ? -1.65 : 0);
      p0 = dir < 0 ? [-1.05, 1.35, zPos] : [1.05, 1.35, zPos];
    }

    var pts = [];
    var segs = 22;
    for (var i = 0; i <= segs; i++) {
      var angle = dir * mag * (i / segs);
      pts.push(project(rotAxis(p0, axis, angle)));
    }
    return {
      pts: pts,
      defaultColor: (Engine.MOVE_INFO[move] && Engine.MOVE_INFO[move].color) || '#EF4444',
      defaultBadge: spec.reps === 2 ? '×2' : null
    };
  }

  // 核心无状态 3D 场景绘制函数（同时驱动主画布与离屏缩略图）
  function renderScene(ctx, width, height, opts) {
    var state = opts.state;
    var yaw = opts.yaw;
    var pitch = opts.pitch;
    var camDist = opts.camDist || 9.0;
    var turn = opts.activeTurn || null;
    var focalScale = opts.focalScale || 1.18;
    var centerYRatio = opts.centerYRatio || 0.44;
    var lineScale = opts.lineScale || 1;
    var camWorld = camPosWorld(yaw, pitch, camDist);
    var project = makeProjector(width, height, yaw, pitch, camDist, focalScale, centerYRatio);

    // 底部投影柔和椭圆阴影
    if (!opts.bottomMirror) {
      var shadowC = project([0, -2.05, 0]);
      var sRadius = Math.min(width, height) * 0.28;
      var grad = ctx.createRadialGradient(shadowC.x, shadowC.y, sRadius * 0.1, shadowC.x, shadowC.y, sRadius);
      grad.addColorStop(0, 'rgba(30, 41, 59, 0.18)');
      grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(shadowC.x, shadowC.y, sRadius, sRadius * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 目标底面托盘画在魔方下面
      drawBottomMirror(ctx, state, project, {
        focusEnabled: opts.focusEnabled,
        focusFn: opts.focusFn,
        lineScale: lineScale
      });
    }

    // 严格分层深度排序绘制 26 块
    if (!turn || Math.abs(turn.angle) < 0.001) {
      var list = state.slice().sort(function (a, b) {
        var da = (a.x - camWorld[0]) * (a.x - camWorld[0]) + (a.y - camWorld[1]) * (a.y - camWorld[1]) + (a.z - camWorld[2]) * (a.z - camWorld[2]);
        var db = (b.x - camWorld[0]) * (b.x - camWorld[0]) + (b.y - camWorld[1]) * (b.y - camWorld[1]) + (b.z - camWorld[2]) * (b.z - camWorld[2]);
        return db - da;
      });
      for (var i = 0; i < list.length; i++) {
        drawCubie(ctx, list[i], camWorld, project, null, opts);
      }
    } else {
      var axisCam = turn.axis === 'x' ? camWorld[0] : (turn.axis === 'y' ? camWorld[1] : camWorld[2]);
      var layers = [-1, 0, 1].sort(function (la, lb) {
        return Math.abs(lb - axisCam) - Math.abs(la - axisCam);
      });
      for (var li = 0; li < layers.length; li++) {
        var lv = layers[li];
        var isLayerRotating = (turn.layer === null || lv === turn.layer);
        var localCam = isLayerRotating ? rotAxis(camWorld, turn.axis, -turn.angle) : camWorld;
        var group = [];
        for (var ci = 0; ci < state.length; ci++) {
          var cb = state[ci];
          var cv = turn.axis === 'x' ? cb.x : (turn.axis === 'y' ? cb.y : cb.z);
          if (cv === lv) group.push(cb);
        }
        group.sort(function (a, b) {
          var da = (a.x - localCam[0]) * (a.x - localCam[0]) + (a.y - localCam[1]) * (a.y - localCam[1]) + (a.z - localCam[2]) * (a.z - localCam[2]);
          var db = (b.x - localCam[0]) * (b.x - localCam[0]) + (b.y - localCam[1]) * (b.y - localCam[1]) + (b.z - localCam[2]) * (b.z - localCam[2]);
          return db - da;
        });
        for (var gi = 0; gi < group.length; gi++) {
          drawCubie(ctx, group[gi], camWorld, project, isLayerRotating ? turn : null, opts);
        }
      }
    }

    // 背面/左侧外缘色条提示
    if (opts.peekSide) {
      drawPeekSideStrips(ctx, state, project, opts.peekSide, !!opts.goalAllEyes, lineScale);
    }

    // 3D 引导箭头（仅主 3D 动画当前转动步骤使用）
    var arrows = opts.arrows || [];
    for (var ai = 0; ai < arrows.length; ai++) {
      var a = arrows[ai];
      if (!a || a.type !== 'move') continue;
      var mvData = sampleMoveArrowPts(a.move, project);
      if (mvData) {
        drawArrowPolyline(ctx, mvData.pts, a.color || mvData.defaultColor, lineScale * (a.scale || 1), a.badge || mvData.defaultBadge);
      }
    }

    // 目标完成绿色对勾角标（仅缩略图用）
    if (opts.goalBadge) {
      var bx = width - 26;
      var by = height - 24;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bx, by, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#16A34A';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 17px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✓', bx, by + 1);
      ctx.restore();
    }
  }

  // 主交互 3D 渲染器
  function Cube3DRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 400;
    this.height = 360;
    this.dpr = 1;

    this.state = Engine.createSolved();
    this.focusFn = null;
    this.focusEnabled = true;
    this.faceLabelMode = 'ufr';
    this.heroKeys = null;
    this.heroColor = '#F59E0B';
    this.peekSide = null;

    this.yaw = 0.54;
    this.pitch = 0.46;
    this.targetYaw = null;
    this.targetPitch = null;
    this.camDist = 9.0;

    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.velYaw = 0;
    this.velPitch = 0;

    this.activeTurn = null;
    this.guideMove = null;
    this.confetti = [];

    this._rafId = null;
    this._lastTime = 0;
    this._clock = 0;

    this._bindEvents();
    this.resize();
    this._startLoop();
  }

  Cube3DRenderer.prototype._bindEvents = function () {
    var self = this;
    var el = this.canvas;

    el.addEventListener('pointerdown', function (e) {
      self.dragging = true;
      self.targetYaw = null;
      self.targetPitch = null;
      self.lastX = e.clientX;
      self.lastY = e.clientY;
      self.velYaw = 0;
      self.velPitch = 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });

    el.addEventListener('pointermove', function (e) {
      if (!self.dragging) return;
      var dx = e.clientX - self.lastX;
      var dy = e.clientY - self.lastY;
      self.lastX = e.clientX;
      self.lastY = e.clientY;
      var sens = 0.0085;
      self.yaw -= dx * sens;
      self.pitch = clamp(self.pitch + dy * sens, -1.35, 1.35);
      self.velYaw = -dx * sens;
      self.velPitch = dy * sens;
    });

    function endDrag(e) {
      if (!self.dragging) return;
      self.dragging = false;
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    el.addEventListener('lostpointercapture', endDrag);

    this._onResize = function () { self.resize(); };
    window.addEventListener('resize', this._onResize);

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(function () { self.resize(); });
      if (el.parentElement) this._ro.observe(el.parentElement);
    }
  };

  Cube3DRenderer.prototype.resize = function () {
    var parent = this.canvas.parentElement;
    var w = parent ? parent.clientWidth : 400;
    var h = parent ? parent.clientHeight : 360;
    if (w < 60) w = 320;
    if (h < 60) h = 280;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
  };

  Cube3DRenderer.prototype.setState = function (state) {
    this.state = state;
  };

  Cube3DRenderer.prototype.setFocus = function (focusFn, enabled) {
    this.focusFn = focusFn;
    if (typeof enabled === 'boolean') this.focusEnabled = enabled;
  };

  Cube3DRenderer.prototype.setFaceLabelMode = function (mode) {
    this.faceLabelMode = mode || 'none';
  };

  Cube3DRenderer.prototype.setShowFaceLetters = function (flag) {
    this.faceLabelMode = flag ? 'all' : 'ufr';
  };

  Cube3DRenderer.prototype.setHeroHighlight = function (keys, color) {
    this.heroKeys = keys || null;
    if (color) this.heroColor = color;
  };

  Cube3DRenderer.prototype.setPeekSide = function (mode) {
    this.peekSide = mode || null;
  };

  Cube3DRenderer.prototype.setActiveTurn = function (turn) {
    this.activeTurn = turn;
  };

  Cube3DRenderer.prototype.setGuideMove = function (move) {
    this.guideMove = move || null;
  };

  Cube3DRenderer.prototype.resetView = function (view) {
    var y = view && typeof view.yaw === 'number' ? view.yaw : 0.54;
    var p = view && typeof view.pitch === 'number' ? view.pitch : 0.44;
    var diff = y - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.targetYaw = this.yaw + diff;
    this.targetPitch = clamp(p, -1.35, 1.35);
    this.velYaw = 0;
    this.velPitch = 0;
  };

  Cube3DRenderer.prototype.burstConfetti = function () {
    var palette = ['#FACC15', '#EF4444', '#2563EB', '#16A34A', '#F97316', '#EC4899', '#8B5CF6'];
    this.confetti = [];
    for (var i = 0; i < 42; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = 120 + Math.random() * 240;
      this.confetti.push({
        x: this.width * 0.5 + (Math.random() - 0.5) * 60,
        y: this.height * 0.42 + (Math.random() - 0.5) * 40,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 140,
        size: 6 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
        color: palette[i % palette.length],
        life: 0,
        maxLife: 1.8 + Math.random() * 0.9
      });
    }
  };

  Cube3DRenderer.prototype._startLoop = function () {
    var self = this;
    this._lastTime = performance.now();
    function tick(now) {
      var dt = Math.min((now - self._lastTime) / 1000, 0.05);
      self._lastTime = now;
      self._clock += dt;
      self._update(dt);
      self._render();
      self._rafId = requestAnimationFrame(tick);
    }
    this._rafId = requestAnimationFrame(tick);
  };

  Cube3DRenderer.prototype._update = function (dt) {
    if (!this.dragging) {
      if (this.targetYaw !== null && this.targetPitch !== null) {
        var ease = 1 - Math.exp(-10 * dt);
        this.yaw += (this.targetYaw - this.yaw) * ease;
        this.pitch += (this.targetPitch - this.pitch) * ease;
        if (Math.abs(this.targetYaw - this.yaw) < 0.002 && Math.abs(this.targetPitch - this.pitch) < 0.002) {
          this.yaw = this.targetYaw;
          this.pitch = this.targetPitch;
          this.targetYaw = null;
          this.targetPitch = null;
        }
      } else {
        this.yaw += this.velYaw;
        this.pitch = clamp(this.pitch + this.velPitch, -1.35, 1.35);
        var damp = Math.exp(-8 * dt);
        this.velYaw *= damp;
        this.velPitch *= damp;
      }
    }

    if (this.confetti.length > 0) {
      for (var i = this.confetti.length - 1; i >= 0; i--) {
        var p = this.confetti[i];
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 460 * dt;
        p.vx *= 0.99;
        p.rot += p.vrot * dt;
        if (p.life >= p.maxLife) this.confetti.splice(i, 1);
      }
    }
  };

  Cube3DRenderer.prototype._drawConfetti = function (ctx) {
    if (this.confetti.length === 0) return;
    ctx.save();
    for (var i = 0; i < this.confetti.length; i++) {
      var p = this.confetti[i];
      var alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    ctx.restore();
  };

  Cube3DRenderer.prototype._render = function () {
    var ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    var arrows = this.guideMove ? [{ type: 'move', move: this.guideMove }] : [];
    var pulse = 0.5 + 0.5 * Math.sin(this._clock * 4.2);

    renderScene(ctx, this.width, this.height, {
      state: this.state,
      yaw: this.yaw,
      pitch: this.pitch,
      camDist: this.camDist,
      focalScale: 1.18,
      centerYRatio: 0.44,
      lineScale: 1.0,
      focusEnabled: this.focusEnabled,
      focusFn: this.focusFn,
      heroKeys: this.heroKeys,
      heroColor: this.heroColor,
      pulse: pulse,
      faceLabelMode: this.faceLabelMode,
      peekSide: this.peekSide,
      activeTurn: this.activeTurn,
      arrows: arrows
    });

    this._drawConfetti(ctx);
  };

  Cube3DRenderer.prototype.destroy = function () {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._ro) this._ro.disconnect();
  };

  // 共享离屏高清快照生成器（确保全部目标卡与情况卡与主 3D 动画 100% 同风格）
  var thumbCanvas = null;
  var thumbCache = {};

  Cube3DRenderer.renderThumbDataURL = function (opts) {
    var cacheKey = opts.cacheKey;
    if (cacheKey && thumbCache[cacheKey]) return thumbCache[cacheKey];

    var w = opts.width || 240;
    var h = opts.height || 200;
    if (!thumbCanvas) {
      thumbCanvas = document.createElement('canvas');
    }
    thumbCanvas.width = w;
    thumbCanvas.height = h;
    var ctx = thumbCanvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    var focalScale = opts.bottomMirror ? 0.90 : (opts.peekSide ? 1.16 : 1.24);
    var centerYRatio = opts.bottomMirror ? 0.29 : (opts.peekSide ? 0.54 : 0.50);

    renderScene(ctx, w, h, {
      state: opts.state,
      yaw: typeof opts.yaw === 'number' ? opts.yaw : 0.54,
      pitch: typeof opts.pitch === 'number' ? opts.pitch : 0.46,
      camDist: 9.0,
      focalScale: focalScale,
      centerYRatio: centerYRatio,
      lineScale: 0.72,
      focusEnabled: opts.focusEnabled !== false,
      focusFn: opts.focusFn || null,
      heroKeys: opts.heroKeys || null,
      heroColor: opts.heroColor || '#F59E0B',
      pulse: 1,
      faceLabelMode: opts.faceLabelMode || 'ufr',
      peekSide: opts.peekSide || null,
      goalAllEyes: !!opts.goalAllEyes,
      bottomMirror: !!opts.bottomMirror,
      goalBadge: !!opts.goalBadge,
      arrows: opts.arrows || []
    });

    var url = thumbCanvas.toDataURL('image/png');
    if (cacheKey) thumbCache[cacheKey] = url;
    return url;
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Renderer3D = Cube3DRenderer;
})(window);
