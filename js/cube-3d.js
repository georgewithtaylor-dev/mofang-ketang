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

  function Cube3DRenderer(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 400;
    this.height = 360;
    this.dpr = 1;

    this.state = Engine.createSolved();
    this.focusFn = null;
    this.focusEnabled = true;

    // 相机角（yaw=水平绕Y，pitch=俯仰）
    this.yaw = 0.56;
    this.pitch = 0.46;
    this.targetYaw = 0.56;
    this.targetPitch = 0.46;
    this.camDist = 9.0;

    // 拖拽惯性
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.velYaw = 0;
    this.velPitch = 0;

    // 当前正在播放的转动覆盖层 { axis, layer, angle }
    this.activeTurn = null;
    // 待提示的步骤箭头指令（字符串，如 'R' / "U'" / 'F2' / 'y'）
    this.guideMove = null;

    // 彩带粒子
    this.confetti = [];

    this._rafId = null;
    this._lastTime = 0;
    this._lightDir = norm3([0.38, 0.78, 0.52]);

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

  Cube3DRenderer.prototype.setActiveTurn = function (turn) {
    this.activeTurn = turn;
  };

  Cube3DRenderer.prototype.setGuideMove = function (move) {
    this.guideMove = move || null;
  };

  Cube3DRenderer.prototype.resetView = function (view) {
    var y = view && typeof view.yaw === 'number' ? view.yaw : 0.56;
    var p = view && typeof view.pitch === 'number' ? view.pitch : 0.46;
    // 取最短旋转角回正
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

  Cube3DRenderer.prototype._camPosWorld = function () {
    var cp = Math.cos(this.pitch);
    var sp = Math.sin(this.pitch);
    var cy = Math.cos(this.yaw);
    var sy = Math.sin(this.yaw);
    return [
      this.camDist * cp * sy,
      this.camDist * sp,
      this.camDist * cp * cy
    ];
  };

  Cube3DRenderer.prototype._project = function (p) {
    // 世界坐标 -> 相机坐标
    var cy = Math.cos(-this.yaw), sy = Math.sin(-this.yaw);
    var x1 = p[0] * cy + p[2] * sy;
    var z1 = -p[0] * sy + p[2] * cy;
    var y1 = p[1];

    var cp = Math.cos(-this.pitch), sp = Math.sin(-this.pitch);
    var y2 = y1 * cp + z1 * sp;
    var z2 = -y1 * sp + z1 * cp;

    var depth = this.camDist - z2;
    var baseSize = Math.min(this.width, this.height);
    var focal = baseSize * 1.18;
    var scale = focal / Math.max(depth, 0.5);
    return {
      x: this.width * 0.5 + x1 * scale,
      y: this.height * 0.44 - y2 * scale,
      z: z2
    };
  };

  Cube3DRenderer.prototype._drawRoundedPoly = function (ctx, pts, radiusRatio) {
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
  };

  Cube3DRenderer.prototype._startLoop = function () {
    var self = this;
    this._lastTime = performance.now();
    function tick(now) {
      var dt = Math.min((now - self._lastTime) / 1000, 0.05);
      self._lastTime = now;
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

  Cube3DRenderer.prototype._drawCubie = function (ctx, cb, camWorld, turn) {
    var inTurn = false;
    if (turn) {
      var coord = turn.axis === 'x' ? cb.x : (turn.axis === 'y' ? cb.y : cb.z);
      inTurn = turn.layer === null || coord === turn.layer;
    }

    var half = 0.488;
    var stickerPad = 0.405;
    var stickerLift = 0.494;

    for (var fi = 0; fi < FACE_KEYS.length; fi++) {
      var faceKey = FACE_KEYS[fi];
      var fq = FACE_QUADS[faceKey];

      // 计算面中心与法线在世界坐标下的位置
      var nW = fq.n;
      var cx = cb.x + fq.n[0] * half;
      var cy = cb.y + fq.n[1] * half;
      var cz = cb.z + fq.n[2] * half;
      var cW = [cx, cy, cz];

      if (inTurn && turn.angle !== 0) {
        cW = rotAxis(cW, turn.axis, turn.angle);
        nW = rotAxis(nW, turn.axis, turn.angle);
      }

      // 背面剔除
      var toCam = [camWorld[0] - cW[0], camWorld[1] - cW[1], camWorld[2] - cW[2]];
      if (dot3(nW, toCam) <= 0.001) continue;

      // 绘制塑料块底面
      var basePts = [];
      for (var pi = 0; pi < 4; pi++) {
        var lp = fq.pts[pi];
        var wp = [cb.x + lp[0] * (half * 2), cb.y + lp[1] * (half * 2), cb.z + lp[2] * (half * 2)];
        if (inTurn && turn.angle !== 0) wp = rotAxis(wp, turn.axis, turn.angle);
        basePts.push(this._project(wp));
      }
      this._drawRoundedPoly(ctx, basePts, 0.14);
      var bodyShade = 0.88 + Math.max(0, dot3(nW, this._lightDir)) * 0.24;
      ctx.fillStyle = shadeColor('#1E293B', bodyShade);
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 若该面有贴纸，绘制带柔和光照的圆角贴纸
      var colorCode = cb.c[faceKey];
      if (!colorCode) continue;

      var highlighted = true;
      if (this.focusEnabled && typeof this.focusFn === 'function') {
        highlighted = !!this.focusFn(cb, faceKey, colorCode);
      }

      var baseHex = highlighted ? (Engine.COLORS[colorCode] || '#CBD5E1') : '#CBD5E1';
      var light = 0.80 + Math.max(0, dot3(nW, this._lightDir)) * 0.26;
      if (!highlighted) light = 0.86 + Math.max(0, dot3(nW, this._lightDir)) * 0.16;

      var sPts = [];
      for (var si = 0; si < 4; si++) {
        var sp = fq.pts[si];
        var sx = fq.n[0] !== 0 ? fq.n[0] * stickerLift : sp[0] * 2 * stickerPad;
        var sy = fq.n[1] !== 0 ? fq.n[1] * stickerLift : sp[1] * 2 * stickerPad;
        var sz = fq.n[2] !== 0 ? fq.n[2] * stickerLift : sp[2] * 2 * stickerPad;
        var swp = [cb.x + sx, cb.y + sy, cb.z + sz];
        if (inTurn && turn.angle !== 0) swp = rotAxis(swp, turn.axis, turn.angle);
        sPts.push(this._project(swp));
      }

      this._drawRoundedPoly(ctx, sPts, 0.22);
      ctx.fillStyle = shadeColor(baseHex, colorCode === 'W' && highlighted ? Math.min(1.0, light + 0.06) : light);
      ctx.fill();
      if (highlighted) {
        ctx.strokeStyle = colorCode === 'W' ? 'rgba(148,163,184,0.65)' : 'rgba(255,255,255,0.38)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(100,116,139,0.25)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }
  };

  // 严格按旋转层 BSP 深度顺序渲染全部 26 块，杜绝穿模
  Cube3DRenderer.prototype._drawCube = function (ctx) {
    var camWorld = this._camPosWorld();
    var turn = this.activeTurn;
    var cubies = this.state;

    // 底部投影柔和椭圆阴影
    var shadowC = this._project([0, -2.05, 0]);
    var sRadius = Math.min(this.width, this.height) * 0.28;
    var grad = ctx.createRadialGradient(shadowC.x, shadowC.y, sRadius * 0.1, shadowC.x, shadowC.y, sRadius);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.18)');
    grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(shadowC.x, shadowC.y, sRadius, sRadius * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!turn || Math.abs(turn.angle) < 0.001) {
      // 无转动动画时直接按相机距离从远到近排序
      var list = cubies.slice().sort(function (a, b) {
        var da = (a.x - camWorld[0]) * (a.x - camWorld[0]) + (a.y - camWorld[1]) * (a.y - camWorld[1]) + (a.z - camWorld[2]) * (a.z - camWorld[2]);
        var db = (b.x - camWorld[0]) * (b.x - camWorld[0]) + (b.y - camWorld[1]) * (b.y - camWorld[1]) + (b.z - camWorld[2]) * (b.z - camWorld[2]);
        return db - da;
      });
      for (var i = 0; i < list.length; i++) {
        this._drawCubie(ctx, list[i], camWorld, null);
      }
      return;
    }

    // 有转动动画时：先按旋转轴将 3 层按沿轴到相机投影距离排序（远的先画）
    var axisCam = turn.axis === 'x' ? camWorld[0] : (turn.axis === 'y' ? camWorld[1] : camWorld[2]);
    var layers = [-1, 0, 1].sort(function (la, lb) {
      return Math.abs(lb - axisCam) - Math.abs(la - axisCam);
    });

    for (var li = 0; li < layers.length; li++) {
      var lv = layers[li];
      var isLayerRotating = (turn.layer === null || lv === turn.layer);
      // 将相机转到本层局部坐标系，保证本层 9 块内部严格远→近绘制
      var localCam = isLayerRotating ? rotAxis(camWorld, turn.axis, -turn.angle) : camWorld;
      var group = [];
      for (var ci = 0; ci < cubies.length; ci++) {
        var cb = cubies[ci];
        var cv = turn.axis === 'x' ? cb.x : (turn.axis === 'y' ? cb.y : cb.z);
        if (cv === lv) group.push(cb);
      }
      group.sort(function (a, b) {
        var da = (a.x - localCam[0]) * (a.x - localCam[0]) + (a.y - localCam[1]) * (a.y - localCam[1]) + (a.z - localCam[2]) * (a.z - localCam[2]);
        var db = (b.x - localCam[0]) * (b.x - localCam[0]) + (b.y - localCam[1]) * (b.y - localCam[1]) + (b.z - localCam[2]) * (b.z - localCam[2]);
        return db - da;
      });
      for (var gi = 0; gi < group.length; gi++) {
        this._drawCubie(ctx, group[gi], camWorld, isLayerRotating ? turn : null);
      }
    }
  };

  // 绘制 3D 弧形引导箭头
  Cube3DRenderer.prototype._drawGuideArrow = function (ctx) {
    var move = this.guideMove;
    if (!move) return;
    var spec;
    try {
      spec = Engine.getMoveSpec(move);
    } catch (e) {
      return;
    }
    var info = Engine.MOVE_INFO[move] || { color: '#EF4444' };
    var axis = spec.axis;
    var dir = spec.dir;
    var mag = spec.reps === 2 ? 1.2 : 0.92;
    var base = spec.base;
    var p0;

    // 直接选取最显眼外侧的起点，再复用 rotAxis 采样，保证箭头方向与实际转动 100% 一致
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
      var p = rotAxis(p0, axis, angle);
      pts.push(this._project(p));
    }

    // 白色描边底层
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.lineWidth = 11;
    ctx.stroke();

    // 彩色主体箭头线
    ctx.strokeStyle = info.color || '#EF4444';
    ctx.lineWidth = 6;
    ctx.stroke();

    // 箭头头部三角形
    var tip = pts[pts.length - 1];
    var prev = pts[pts.length - 3];
    var ang = Math.atan2(tip.y - prev.y, tip.x - prev.x);
    var headLen = 15;
    ctx.beginPath();
    ctx.moveTo(tip.x + Math.cos(ang) * 4, tip.y + Math.sin(ang) * 4);
    ctx.lineTo(tip.x - Math.cos(ang - 0.55) * headLen, tip.y - Math.sin(ang - 0.55) * headLen);
    ctx.lineTo(tip.x - Math.cos(ang + 0.55) * headLen, tip.y - Math.sin(ang + 0.55) * headLen);
    ctx.closePath();
    ctx.fillStyle = info.color || '#EF4444';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.6;
    ctx.fill();
    ctx.stroke();

    // 如果是 180° 双转（×2），在中点画圆章提示
    if (spec.reps === 2) {
      var mid = pts[Math.floor(pts.length / 2)];
      ctx.beginPath();
      ctx.arc(mid.x, mid.y, 13, 0, Math.PI * 2);
      ctx.fillStyle = info.color || '#EF4444';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 11px system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('×2', mid.x, mid.y + 0.5);
    }
    ctx.restore();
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
    this._drawCube(ctx);
    this._drawGuideArrow(ctx);
    this._drawConfetti(ctx);
  };

  Cube3DRenderer.prototype.destroy = function () {
    if (this._rafId) cancelAnimationFrame(this._rafId);
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this._ro) this._ro.disconnect();
  };

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Renderer3D = Cube3DRenderer;
})(window);
