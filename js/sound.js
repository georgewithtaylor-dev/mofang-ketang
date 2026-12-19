(function (global) {
  'use strict';

  var STORE_KEY = 'cube_sound_muted';
  var ctx = null;
  var muted = false;

  try {
    muted = localStorage.getItem(STORE_KEY) === '1';
  } catch (e) {
    muted = false;
  }

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    try {
      localStorage.setItem(STORE_KEY, muted ? '1' : '0');
    } catch (e) {}
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  // 轻脆魔方转动“咔嗒”声
  function playTurn() {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime;

    // 短促噪声点击
    var len = Math.floor(ac.sampleRate * 0.045);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.22));
    }
    var noise = ac.createBufferSource();
    noise.buffer = buf;

    var filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1450, now);
    filter.Q.setValueAtTime(1.6, now);

    var nGain = ac.createGain();
    nGain.gain.setValueAtTime(0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ac.destination);
    noise.start(now);

    // 柔和木质低频共振
    var osc = ac.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
    var oGain = ac.createGain();
    oGain.gain.setValueAtTime(0.12, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(oGain);
    oGain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  // 界面轻点音
  function playTap() {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime;
    var osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.05);
    var g = ac.createGain();
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  function tone(ac, freq, start, dur, vol, type) {
    var osc = ac.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    var g = ac.createGain();
    g.gain.setValueAtTime(0.001, start);
    g.gain.linearRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  // 单卡演示完成两音提示
  function playCaseDone() {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime;
    tone(ac, 587.33, now, 0.16, 0.11, 'triangle');        // D5
    tone(ac, 880.00, now + 0.11, 0.28, 0.12, 'triangle'); // A5
  }

  // 通关欢快旋律
  function playCelebrate() {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime;
    tone(ac, 523.25, now, 0.14, 0.12, 'triangle');        // C5
    tone(ac, 659.25, now + 0.10, 0.14, 0.12, 'triangle'); // E5
    tone(ac, 783.99, now + 0.20, 0.16, 0.12, 'triangle'); // G5
    tone(ac, 1046.5, now + 0.31, 0.42, 0.14, 'triangle'); // C6
  }

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Sound = {
    isMuted: isMuted,
    setMuted: setMuted,
    toggleMute: toggleMute,
    playTurn: playTurn,
    playTap: playTap,
    playCaseDone: playCaseDone,
    playCelebrate: playCelebrate
  };
})(window);
