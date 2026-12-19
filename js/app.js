(function () {
  'use strict';

  var Engine = window.CubeApp.Engine;
  var Lessons = window.CubeApp.Lessons;
  var Cards = window.CubeApp.Cards;
  var Sound = window.CubeApp.Sound;
  var Renderer3D = window.CubeApp.Renderer3D;

  var PROGRESS_KEY = 'cube_done_lessons';
  var SPEED_MS = {
    slow: 880,
    normal: 520,
    fast: 280
  };
  var PAUSE_BETWEEN_MS = {
    slow: 280,
    normal: 160,
    fast: 80
  };

  var appState = {
    lessonId: 1,
    caseIndex: 0,
    stepIndex: 0,       // 已完成的步数 (0 .. moveList.length)
    playing: false,
    animating: false,
    speed: 'slow',
    focusEnabled: true,
    doneLessons: loadDoneLessons(),
    cubeState: null,
    runToken: 0,        // 用于安全取消旧动画
    pauseTimer: null
  };

  var dom = {
    stepNav: document.getElementById('stepNav'),
    soundBtn: document.getElementById('soundBtn'),
    soundIcon: document.getElementById('soundIcon'),
    goalBadge: document.getElementById('goalBadge'),
    goalText: document.getElementById('goalText'),
    cubeCanvas: document.getElementById('cubeCanvas'),
    focusBtn: document.getElementById('focusBtn'),
    focusIcon: document.getElementById('focusIcon'),
    focusLabel: document.getElementById('focusLabel'),
    resetViewBtn: document.getElementById('resetViewBtn'),
    moveBanner: document.getElementById('moveBanner'),
    moveArrow: document.getElementById('moveArrow'),
    moveLabel: document.getElementById('moveLabel'),
    moveTip: document.getElementById('moveTip'),
    doneToast: document.getElementById('doneToast'),
    stepBlocks: document.getElementById('stepBlocks'),
    stepCounter: document.getElementById('stepCounter'),
    replayBtn: document.getElementById('replayBtn'),
    prevBtn: document.getElementById('prevBtn'),
    playBtn: document.getElementById('playBtn'),
    playIcon: document.getElementById('playIcon'),
    playTxt: document.getElementById('playTxt'),
    nextBtn: document.getElementById('nextBtn'),
    speedBtns: document.querySelectorAll('.speed-btn'),
    mnemonicPill: document.getElementById('mnemonicPill'),
    cardsGrid: document.getElementById('cardsGrid'),
    hintJumpBtn: document.getElementById('hintJumpBtn'),
    hintJumpText: document.getElementById('hintJumpText'),
    nextStageBtn: document.getElementById('nextStageBtn'),
    nextStageText: document.getElementById('nextStageText')
  };

  var renderer = new Renderer3D(dom.cubeCanvas);
  var toastTimer = null;

  function loadDoneLessons() {
    try {
      var raw = localStorage.getItem(PROGRESS_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveDoneLessons() {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(appState.doneLessons));
    } catch (e) {}
  }

  function currentLesson() {
    return Lessons.getLessonById(appState.lessonId);
  }

  function currentCase() {
    var l = currentLesson();
    return l.cases[appState.caseIndex] || l.cases[0];
  }

  function setAccent(hex) {
    document.documentElement.style.setProperty('--accent', hex);
  }

  function showToast(text, ms) {
    if (toastTimer) clearTimeout(toastTimer);
    dom.doneToast.textContent = text;
    dom.doneToast.hidden = false;
    toastTimer = setTimeout(function () {
      dom.doneToast.hidden = true;
    }, ms || 1900);
  }

  function cancelPlayback() {
    appState.runToken++;
    appState.playing = false;
    appState.animating = false;
    if (appState.pauseTimer) {
      clearTimeout(appState.pauseTimer);
      appState.pauseTimer = null;
    }
    renderer.setActiveTurn(null);
    updateControlsUI();
  }

  function buildStateAtStep(caseObj, stepIdx) {
    var st = Lessons.getCaseInitialState(caseObj);
    var list = caseObj.moveList;
    for (var i = 0; i < stepIdx && i < list.length; i++) {
      Engine.applyMove(st, list[i]);
    }
    return st;
  }

  function renderStepNav() {
    var html = '';
    for (var i = 0; i < Lessons.LESSONS.length; i++) {
      var l = Lessons.LESSONS[i];
      var active = l.id === appState.lessonId;
      var done = appState.doneLessons.indexOf(l.id) !== -1;
      html +=
        '<button type="button" class="step-chip' +
        (active ? ' active' : '') +
        (done ? ' done' : '') +
        '" data-lesson="' + l.id + '">' +
        '<span class="chip-num">' + (done && !active ? '★' : l.id) + '</span>' +
        '<span>' + l.shortTitle + '</span>' +
        '</button>';
    }
    dom.stepNav.innerHTML = html;

    var activeEl = dom.stepNav.querySelector('.step-chip.active');
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  function renderCards() {
    var lesson = currentLesson();
    var html = '';
    for (var i = 0; i < lesson.cases.length; i++) {
      var c = lesson.cases[i];
      var active = i === appState.caseIndex;
      html +=
        '<button type="button" role="option" aria-selected="' + active +
        '" class="case-card' + (active ? ' active' : '') + '" data-case-idx="' + i + '">' +
        '<span class="card-tag">' + c.cardTag + '</span>' +
        Cards.renderCardSVG(lesson, c) +
        '<span class="card-title">' + c.title + '</span>' +
        '<span class="card-sub">' + c.cardBadge + '</span>' +
        '</button>';
    }
    dom.cardsGrid.innerHTML = html;
  }

  function renderStepBlocks() {
    var c = currentCase();
    var list = c.moveList;
    var groups = c.groups || [{ label: '', count: list.length, color: currentLesson().accent }];
    var idx = 0;
    var html = '';
    for (var g = 0; g < groups.length; g++) {
      var grp = groups[g];
      var borderCol = grp.color || '#CBD5E1';
      html += '<div class="block-group" style="border-color:' + borderCol + '66">';
      for (var k = 0; k < grp.count && idx < list.length; k++) {
        var mv = list[idx];
        var info = Engine.MOVE_INFO[mv] || { label: mv };
        var cls = 'move-chip';
        if (idx < appState.stepIndex) cls += ' done';
        else if (idx === appState.stepIndex) cls += ' current';
        html += '<button type="button" class="' + cls + '" data-step-to="' + (idx + 1) + '" title="' + info.label + '">' + info.label + '</button>';
        idx++;
      }
      html += '</div>';
    }
    dom.stepBlocks.innerHTML = html;
    dom.stepCounter.textContent = appState.stepIndex + ' / ' + list.length;
  }

  function updateMoveBanner(previewMove) {
    var c = currentCase();
    var list = c.moveList;
    if (previewMove) {
      var info = Engine.MOVE_INFO[previewMove] || { arrow: '↻', label: previewMove, tip: '', color: '#F59E0B' };
      dom.moveArrow.textContent = info.arrow;
      dom.moveArrow.style.background = info.color;
      dom.moveLabel.textContent = info.label;
      dom.moveTip.textContent = info.tip;
      dom.moveTip.style.display = info.tip ? 'inline-block' : 'none';
      dom.moveBanner.style.borderColor = info.color;
      renderer.setGuideMove(previewMove);
      return;
    }

    if (appState.stepIndex >= list.length) {
      dom.moveArrow.textContent = '✓';
      dom.moveArrow.style.background = '#16A34A';
      dom.moveLabel.textContent = '完成啦！';
      dom.moveTip.textContent = c.nextCaseId ? '看下方提示' : '真棒';
      dom.moveTip.style.display = 'inline-block';
      dom.moveBanner.style.borderColor = '#16A34A';
      renderer.setGuideMove(null);
    } else {
      var nextMv = list[appState.stepIndex];
      var nextInfo = Engine.MOVE_INFO[nextMv] || { arrow: '↻', label: nextMv, tip: '', color: '#F59E0B' };
      dom.moveArrow.textContent = nextInfo.arrow;
      dom.moveArrow.style.background = nextInfo.color;
      dom.moveLabel.textContent = nextInfo.label;
      dom.moveTip.textContent = nextInfo.tip;
      dom.moveTip.style.display = nextInfo.tip ? 'inline-block' : 'none';
      dom.moveBanner.style.borderColor = nextInfo.color;
      renderer.setGuideMove(nextMv);
    }
  }

  function updateControlsUI() {
    var c = currentCase();
    var total = c.moveList.length;
    dom.playIcon.textContent = appState.playing ? '⏸' : '▶';
    dom.playTxt.textContent = appState.playing ? '暂停' : (appState.stepIndex >= total ? '重看' : '播放');
    dom.prevBtn.disabled = appState.stepIndex <= 0;
    dom.nextBtn.disabled = appState.stepIndex >= total;
  }

  function updateHintAndNextButton() {
    var lesson = currentLesson();
    var c = currentCase();
    if (c.nextCaseId && c.nextHint) {
      dom.hintJumpText.textContent = c.nextHint;
      dom.hintJumpBtn.hidden = false;
    } else {
      dom.hintJumpBtn.hidden = true;
    }

    if (lesson.id < Lessons.LESSONS.length) {
      dom.nextStageText.textContent = '✓ 拼好了，去第 ' + (lesson.id + 1) + ' 步 →';
    } else {
      dom.nextStageText.textContent = '🎉 全部完成！再来庆祝一次';
    }
  }

  function updateSoundUI() {
    var m = Sound.isMuted();
    dom.soundIcon.textContent = m ? '🔇' : '🔊';
    dom.soundBtn.classList.toggle('muted', m);
  }

  function updateFocusUI() {
    dom.focusBtn.setAttribute('aria-pressed', appState.focusEnabled ? 'true' : 'false');
    dom.focusLabel.textContent = appState.focusEnabled ? '聚焦' : '全彩';
    renderer.setFocus(currentLesson().isHighlighted, appState.focusEnabled);
  }

  function loadLesson(id, keepCaseIndex) {
    cancelPlayback();
    appState.lessonId = id;
    appState.caseIndex = keepCaseIndex || 0;
    var lesson = currentLesson();
    setAccent(lesson.accent);
    dom.goalBadge.textContent = '第 ' + lesson.id + ' 步 · ' + lesson.shortTitle;
    dom.goalText.textContent = lesson.goal;
    renderStepNav();
    renderCards();
    loadCase(appState.caseIndex, true);
  }

  function loadCase(caseIdx, resetCamera) {
    cancelPlayback();
    appState.caseIndex = caseIdx;
    appState.stepIndex = 0;
    var lesson = currentLesson();
    var c = currentCase();
    appState.cubeState = buildStateAtStep(c, 0);
    renderer.setState(appState.cubeState);
    renderer.setFocus(lesson.isHighlighted, appState.focusEnabled);
    if (resetCamera || c.hintView) {
      renderer.resetView(c.hintView || lesson.defaultView);
    }
    dom.mnemonicPill.textContent = c.mnemonic;
    dom.doneToast.hidden = true;
    renderCards();
    renderStepBlocks();
    updateMoveBanner();
    updateControlsUI();
    updateHintAndNextButton();
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // 执行一步平滑转动动画（reverse=true 用于“上一步”倒转）
  function animateSingleMove(moveStr, token, onDone) {
    var spec = Engine.getMoveSpec(moveStr);
    var dur = SPEED_MS[appState.speed] || 800;
    if (spec.reps === 2) dur = Math.round(dur * 1.28);

    appState.animating = true;
    Sound.playTurn();
    updateMoveBanner(moveStr);

    var start = performance.now();
    function frame(now) {
      if (token !== appState.runToken) return;
      var t = Math.min((now - start) / dur, 1);
      var eased = easeInOutCubic(t);
      renderer.setActiveTurn({
        axis: spec.axis,
        layer: spec.layer,
        angle: spec.angle * eased
      });
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        renderer.setActiveTurn(null);
        Engine.applyMove(appState.cubeState, moveStr);
        appState.animating = false;
        onDone();
      }
    }
    requestAnimationFrame(frame);
  }

  function stepForward(isAuto) {
    var c = currentCase();
    if (appState.stepIndex >= c.moveList.length) {
      appState.playing = false;
      updateControlsUI();
      return;
    }
    var mv = c.moveList[appState.stepIndex];
    var token = appState.runToken;
    animateSingleMove(mv, token, function () {
      if (token !== appState.runToken) return;
      appState.stepIndex++;
      renderStepBlocks();
      updateMoveBanner();
      updateControlsUI();

      if (appState.stepIndex >= c.moveList.length) {
        appState.playing = false;
        updateControlsUI();
        if (currentLesson().id === 8 && Engine.isSolved(appState.cubeState)) {
          Sound.playCelebrate();
          renderer.burstConfetti();
          showToast('🏆 魔方全部还原啦！', 2800);
        } else {
          Sound.playCaseDone();
          showToast(c.nextCaseId ? '✨ 变好啦！点下方继续' : '🎉 这步拼好啦！', 1900);
        }
        return;
      }

      if (isAuto && appState.playing) {
        var pauseMs = PAUSE_BETWEEN_MS[appState.speed] || 220;
        appState.pauseTimer = setTimeout(function () {
          if (token === appState.runToken && appState.playing) {
            stepForward(true);
          }
        }, pauseMs);
      }
    });
  }

  function stepBackward() {
    cancelPlayback();
    if (appState.stepIndex <= 0) return;
    var c = currentCase();
    var targetIdx = appState.stepIndex - 1;
    var invMove = Engine.invertMove(c.moveList[targetIdx]);
    var token = appState.runToken;
    animateSingleMove(invMove, token, function () {
      if (token !== appState.runToken) return;
      appState.stepIndex = targetIdx;
      renderStepBlocks();
      updateMoveBanner();
      updateControlsUI();
    });
  }

  function jumpToStep(targetStep) {
    cancelPlayback();
    var c = currentCase();
    appState.stepIndex = Math.max(0, Math.min(targetStep, c.moveList.length));
    appState.cubeState = buildStateAtStep(c, appState.stepIndex);
    renderer.setState(appState.cubeState);
    renderStepBlocks();
    updateMoveBanner();
    updateControlsUI();
  }

  // 事件绑定
  dom.stepNav.addEventListener('click', function (e) {
    var btn = e.target.closest('.step-chip');
    if (!btn) return;
    Sound.playTap();
    loadLesson(parseInt(btn.getAttribute('data-lesson'), 10), 0);
  });

  dom.cardsGrid.addEventListener('click', function (e) {
    var card = e.target.closest('.case-card');
    if (!card) return;
    Sound.playTap();
    loadCase(parseInt(card.getAttribute('data-case-idx'), 10), false);
  });

  dom.stepBlocks.addEventListener('click', function (e) {
    var chip = e.target.closest('.move-chip');
    if (!chip) return;
    Sound.playTap();
    jumpToStep(parseInt(chip.getAttribute('data-step-to'), 10));
  });

  dom.playBtn.addEventListener('click', function () {
    Sound.playTap();
    var c = currentCase();
    if (appState.playing) {
      cancelPlayback();
      updateMoveBanner();
      return;
    }
    if (appState.stepIndex >= c.moveList.length) {
      jumpToStep(0);
    }
    appState.playing = true;
    updateControlsUI();
    stepForward(true);
  });

  dom.replayBtn.addEventListener('click', function () {
    Sound.playTap();
    jumpToStep(0);
    appState.playing = true;
    updateControlsUI();
    stepForward(true);
  });

  dom.nextBtn.addEventListener('click', function () {
    Sound.playTap();
    if (appState.animating) return;
    cancelPlayback();
    stepForward(false);
  });

  dom.prevBtn.addEventListener('click', function () {
    Sound.playTap();
    if (appState.animating) return;
    stepBackward();
  });

  for (var si = 0; si < dom.speedBtns.length; si++) {
    dom.speedBtns[si].addEventListener('click', function () {
      Sound.playTap();
      var sp = this.getAttribute('data-speed');
      appState.speed = sp;
      for (var k = 0; k < dom.speedBtns.length; k++) {
        dom.speedBtns[k].classList.toggle('active', dom.speedBtns[k] === this);
      }
    });
  }

  dom.focusBtn.addEventListener('click', function () {
    Sound.playTap();
    appState.focusEnabled = !appState.focusEnabled;
    updateFocusUI();
  });

  dom.resetViewBtn.addEventListener('click', function () {
    Sound.playTap();
    var c = currentCase();
    renderer.resetView(c.hintView || currentLesson().defaultView);
  });

  dom.soundBtn.addEventListener('click', function () {
    Sound.toggleMute();
    updateSoundUI();
    if (!Sound.isMuted()) Sound.playTap();
  });

  dom.hintJumpBtn.addEventListener('click', function () {
    Sound.playTap();
    var lesson = currentLesson();
    var nextId = currentCase().nextCaseId;
    if (!nextId) return;
    for (var i = 0; i < lesson.cases.length; i++) {
      if (lesson.cases[i].id === nextId) {
        loadCase(i, false);
        break;
      }
    }
  });

  dom.nextStageBtn.addEventListener('click', function () {
    var lesson = currentLesson();
    if (appState.doneLessons.indexOf(lesson.id) === -1) {
      appState.doneLessons.push(lesson.id);
      saveDoneLessons();
    }
    Sound.playCelebrate();
    renderer.burstConfetti();
    if (lesson.id < Lessons.LESSONS.length) {
      showToast('⭐ 第 ' + lesson.id + ' 步过关！', 1100);
      setTimeout(function () {
        loadLesson(lesson.id + 1, 0);
      }, 650);
    } else {
      renderStepNav();
      showToast('🏆 你已经学会还原魔方啦！', 2800);
    }
  });

  // 初始化
  updateSoundUI();
  updateFocusUI();
  loadLesson(1, 0);
})();
