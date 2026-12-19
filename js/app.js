(function () {
  'use strict';

  var Engine = window.CubeApp.Engine;
  var Lessons = window.CubeApp.Lessons;
  var Cards = window.CubeApp.Cards;
  var Sound = window.CubeApp.Sound;
  var Renderer3D = window.CubeApp.Renderer3D;

  var PROGRESS_KEY = 'cube_done_lessons';
  var SPEED_MS = { slow: 880, normal: 520, fast: 280 };
  var PAUSE_BETWEEN_MS = { slow: 280, normal: 160, fast: 80 };

  var appState = {
    lessonId: 0,        // 默认进入第 0 步「认字母」
    caseIndex: 0,
    stepIndex: 0,
    playing: false,
    animating: false,
    speed: 'slow',
    focusEnabled: true,
    doneLessons: loadDoneLessons(),
    cubeState: null,
    activeLetter: null,
    runToken: 0,
    pauseTimer: null
  };

  var dom = {
    stepNav: document.getElementById('stepNav'),
    soundBtn: document.getElementById('soundBtn'),
    soundIcon: document.getElementById('soundIcon'),
    introSection: document.getElementById('introSection'),
    lessonSection: document.getElementById('lessonSection'),
    rulesStrip: document.getElementById('rulesStrip'),
    letterGrid: document.getElementById('letterGrid'),
    introStageSlot: document.getElementById('introStageSlot'),
    lessonStageSlot: document.getElementById('lessonStageSlot'),
    stageBox: document.getElementById('stageBox'),
    introResetBtn: document.getElementById('introResetBtn'),
    startStep1Btn: document.getElementById('startStep1Btn'),
    goIntroBtn: document.getElementById('goIntroBtn'),
    goIntroBtnRail: document.getElementById('goIntroBtnRail'),
    railTitle: document.getElementById('railTitle'),
    overviewStrip: document.getElementById('overviewStrip'),
    goalBadge: document.getElementById('goalBadge'),
    goalText: document.getElementById('goalText'),
    detailPanel: document.getElementById('detailPanel'),
    caseBadge: document.getElementById('caseBadge'),
    caseHeading: document.getElementById('caseHeading'),
    mnemonicPill: document.getElementById('mnemonicPill'),
    prevCaseBtn: document.getElementById('prevCaseBtn'),
    nextCaseBtn: document.getElementById('nextCaseBtn'),
    stepBlocks: document.getElementById('stepBlocks'),
    stepCounter: document.getElementById('stepCounter'),
    cubeCanvas: document.getElementById('cubeCanvas'),
    focusBtn: document.getElementById('focusBtn'),
    focusLabel: document.getElementById('focusLabel'),
    resetViewBtn: document.getElementById('resetViewBtn'),
    moveBanner: document.getElementById('moveBanner'),
    moveArrow: document.getElementById('moveArrow'),
    moveCode: document.getElementById('moveCode'),
    moveLabel: document.getElementById('moveLabel'),
    moveTip: document.getElementById('moveTip'),
    doneToast: document.getElementById('doneToast'),
    replayBtn: document.getElementById('replayBtn'),
    prevBtn: document.getElementById('prevBtn'),
    playBtn: document.getElementById('playBtn'),
    playIcon: document.getElementById('playIcon'),
    playTxt: document.getElementById('playTxt'),
    nextBtn: document.getElementById('nextBtn'),
    speedBtns: document.querySelectorAll('.speed-btn'),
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

  function markLessonDone(id) {
    if (appState.doneLessons.indexOf(id) === -1) {
      appState.doneLessons.push(id);
      saveDoneLessons();
    }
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
    var introActive = appState.lessonId === 0;
    var introDone = appState.doneLessons.indexOf(0) !== -1;
    var html =
      '<button type="button" class="step-chip' +
      (introActive ? ' active' : '') +
      (introDone ? ' done' : '') +
      '" data-lesson="0">' +
      '<span class="chip-num">' + (introDone && !introActive ? '★' : '0') + '</span>' +
      '<span>认字母</span>' +
      '</button>';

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

  function renderIntroContent() {
    var rHtml = '';
    for (var i = 0; i < Lessons.LETTER_RULES.length; i++) {
      var r = Lessons.LETTER_RULES[i];
      rHtml +=
        '<div class="rule-card">' +
        '<span class="rule-sym" style="background:' + r.color + '">' + r.symbol + '</span>' +
        '<div class="rule-info">' +
        '<span class="rule-title">' + r.title + '</span>' +
        '<span class="rule-desc">' + r.desc + '</span>' +
        '</div>' +
        '</div>';
    }
    dom.rulesStrip.innerHTML = rHtml;

    var gHtml = '';
    for (var gi = 0; gi < Lessons.LETTER_GROUPS.length; gi++) {
      var grp = Lessons.LETTER_GROUPS[gi];
      gHtml +=
        '<div class="letter-row">' +
        '<div class="letter-face">' +
        '<span class="face-dot" style="background:' + grp.color + '">' + grp.face + '</span>' +
        '<span class="face-name">' + grp.name + '</span>' +
        '</div>' +
        '<div class="letter-btns">';
      for (var mi = 0; mi < grp.moves.length; mi++) {
        var mv = grp.moves[mi];
        var info = Engine.MOVE_INFO[mv] || { arrow: '', tip: '' };
        var isAct = appState.activeLetter === mv;
        gHtml +=
          '<button type="button" class="letter-btn' + (isAct ? ' active' : '') +
          '" data-demo-move="' + mv + '" data-group-idx="' + gi + '"' +
          (isAct ? ' style="background:' + grp.color + '"' : '') + '>' +
          '<span>' + mv + '</span>' +
          '<small>' + info.arrow + '</small>' +
          '</button>';
      }
      gHtml += '</div></div>';
    }
    dom.letterGrid.innerHTML = gHtml;
  }

  function updateMoveBannerForIntro(moveStr) {
    if (!moveStr) {
      dom.moveArrow.textContent = '★';
      dom.moveArrow.style.background = '#2563EB';
      dom.moveCode.textContent = '点左侧字母';
      dom.moveLabel.textContent = '看魔方怎么转';
      dom.moveTip.style.display = 'none';
      dom.moveBanner.style.borderColor = '#2563EB';
      renderer.setGuideMove(null);
      return;
    }
    var info = Engine.MOVE_INFO[moveStr] || { arrow: '↻', label: moveStr, tip: '', color: '#2563EB' };
    dom.moveArrow.textContent = info.arrow;
    dom.moveArrow.style.background = info.color;
    dom.moveCode.textContent = moveStr;
    dom.moveLabel.textContent = info.label;
    dom.moveTip.textContent = info.tip;
    dom.moveTip.style.display = info.tip ? 'inline-block' : 'none';
    dom.moveBanner.style.borderColor = info.color;
    renderer.setGuideMove(moveStr);
  }

  function loadIntro() {
    cancelPlayback();
    appState.lessonId = 0;
    appState.activeLetter = null;
    setAccent('#2563EB');

    dom.lessonSection.hidden = true;
    dom.introSection.hidden = false;
    dom.introStageSlot.appendChild(dom.stageBox);
    dom.focusBtn.hidden = true;

    appState.cubeState = Engine.createSolved();
    renderer.setState(appState.cubeState);
    renderer.setFocus(null, false);
    renderer.setFaceLabelMode('all');
    renderer.setHeroHighlight(null);
    renderer.setPeekSide(null);
    renderer.resetView({ yaw: 0.54, pitch: 0.44 });
    dom.doneToast.hidden = true;

    renderStepNav();
    renderIntroContent();
    updateMoveBannerForIntro(null);
    requestAnimationFrame(function () { renderer.resize(); });
  }

  function playIntroLetter(moveStr, groupIdx) {
    cancelPlayback();
    var grp = Lessons.LETTER_GROUPS[groupIdx];
    appState.activeLetter = moveStr;
    renderIntroContent();

    appState.cubeState = Engine.createSolved();
    renderer.setState(appState.cubeState);
    renderer.setFaceLabelMode('all');
    renderer.setFocus(null, false);
    renderer.setHeroHighlight(null);
    if (grp && grp.demoView) renderer.resetView(grp.demoView);

    updateMoveBannerForIntro(moveStr);
    var token = appState.runToken;
    animateSingleMove(moveStr, token, function () {
      if (token !== appState.runToken) return;
      updateMoveBannerForIntro(moveStr);
    }, true);
  }

  // 渲染统一三维的「目标 + 全部情况」卡片栏（横屏严格单列 / 竖屏严格单行）
  function renderOverviewStrip() {
    var lesson = currentLesson();
    dom.goalBadge.textContent = '第 ' + lesson.id + ' 步 · ' + lesson.shortTitle;
    dom.goalText.textContent = lesson.goal;
    dom.railTitle.textContent = '目标与 ' + lesson.cases.length + ' 种情况';

    var html =
      '<div class="goal-card" aria-label="完成目标">' +
      '<span class="card-num-tag goal-num-tag">🎯 目标</span>' +
      Cards.renderGoalMedia(lesson) +
      '<span class="card-title">' + (lesson.goalShort || '完成目标') + '</span>' +
      '</div>';

    for (var i = 0; i < lesson.cases.length; i++) {
      var c = lesson.cases[i];
      var active = i === appState.caseIndex;
      html +=
        '<button type="button" role="option" aria-selected="' + active +
        '" class="case-card' + (active ? ' active' : '') + '" data-case-idx="' + i + '">' +
        '<span class="card-num-tag">情况 ' + (i + 1) + '</span>' +
        '<span class="card-tag">' + c.cardTag + '</span>' +
        Cards.renderCaseMedia(lesson, c) +
        '<span class="card-title">' + c.title + '</span>' +
        '<span class="card-formula-pill">' + c.moves + '</span>' +
        '</button>';
    }
    dom.overviewStrip.innerHTML = html;

    var activeCard = dom.overviewStrip.querySelector('.case-card.active');
    if (activeCard && activeCard.scrollIntoView) {
      activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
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
      if (grp.label) {
        html += '<div class="group-caption">' + grp.label + '</div>';
      }
      html += '<div class="group-moves">';
      for (var k = 0; k < grp.count && idx < list.length; k++) {
        var mv = list[idx];
        var info = Engine.MOVE_INFO[mv] || { label: mv };
        var cls = 'move-chip';
        if (idx < appState.stepIndex) cls += ' done';
        else if (idx === appState.stepIndex) cls += ' current';
        html +=
          '<button type="button" class="' + cls + '" data-step-to="' + (idx + 1) + '" title="' + mv + ' ' + info.label + '">' +
          '<span class="mc-code">' + mv + '</span>' +
          '<span class="mc-dir">' + info.label + '</span>' +
          '</button>';
        idx++;
      }
      html += '</div></div>';
    }
    dom.stepBlocks.innerHTML = html;
    dom.stepCounter.textContent = appState.stepIndex + ' / ' + list.length;
  }

  function updateMoveBanner(previewMove) {
    if (appState.lessonId === 0) {
      updateMoveBannerForIntro(previewMove || appState.activeLetter);
      return;
    }
    var c = currentCase();
    var list = c.moveList;
    if (previewMove) {
      var info = Engine.MOVE_INFO[previewMove] || { arrow: '↻', label: previewMove, tip: '', color: '#F59E0B' };
      dom.moveArrow.textContent = info.arrow;
      dom.moveArrow.style.background = info.color;
      dom.moveCode.textContent = previewMove;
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
      dom.moveCode.textContent = '完成';
      dom.moveLabel.textContent = c.nextCaseId ? '看下方提示' : '太棒啦';
      dom.moveTip.style.display = 'none';
      dom.moveBanner.style.borderColor = '#16A34A';
      renderer.setGuideMove(null);
    } else {
      var nextMv = list[appState.stepIndex];
      var nextInfo = Engine.MOVE_INFO[nextMv] || { arrow: '↻', label: nextMv, tip: '', color: '#F59E0B' };
      dom.moveArrow.textContent = nextInfo.arrow;
      dom.moveArrow.style.background = nextInfo.color;
      dom.moveCode.textContent = nextMv;
      dom.moveLabel.textContent = nextInfo.label;
      dom.moveTip.textContent = nextInfo.tip;
      dom.moveTip.style.display = nextInfo.tip ? 'inline-block' : 'none';
      dom.moveBanner.style.borderColor = nextInfo.color;
      renderer.setGuideMove(nextMv);
    }
  }

  function updateControlsUI() {
    if (appState.lessonId === 0) return;
    var lesson = currentLesson();
    var c = currentCase();
    var total = c.moveList.length;
    dom.playIcon.textContent = appState.playing ? '⏸' : '▶';
    dom.playTxt.textContent = appState.playing ? '暂停' : (appState.stepIndex >= total ? '重看' : '播放');
    dom.prevBtn.disabled = appState.stepIndex <= 0;
    dom.nextBtn.disabled = appState.stepIndex >= total;
    dom.prevCaseBtn.disabled = appState.caseIndex <= 0;
    dom.nextCaseBtn.disabled = appState.caseIndex >= lesson.cases.length - 1;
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
      dom.nextStageText.textContent = '✓ 这一步拼好了，去第 ' + (lesson.id + 1) + ' 步 →';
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
    if (appState.lessonId >= 1) {
      renderer.setFocus(currentLesson().isHighlighted, appState.focusEnabled);
    }
  }

  function loadLesson(id, keepCaseIndex) {
    if (id === 0) {
      loadIntro();
      return;
    }
    cancelPlayback();
    appState.lessonId = id;
    appState.caseIndex = keepCaseIndex || 0;
    var lesson = currentLesson();
    setAccent(lesson.accent);

    dom.introSection.hidden = true;
    dom.lessonSection.hidden = false;
    dom.lessonStageSlot.appendChild(dom.stageBox);
    dom.focusBtn.hidden = false;

    renderer.setFaceLabelMode('ufr');
    renderStepNav();
    loadCase(appState.caseIndex, true);
    requestAnimationFrame(function () { renderer.resize(); });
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
    renderer.setFaceLabelMode('ufr');
    renderer.setHeroHighlight(Lessons.getCaseFocusKeys(lesson, c), lesson.accent);
    renderer.setPeekSide(c.peekSide || lesson.peekSide || null);
    if (resetCamera || c.hintView) {
      renderer.resetView(c.hintView || lesson.defaultView);
    }

    dom.caseBadge.textContent = '情况 ' + (caseIdx + 1) + ' / ' + lesson.cases.length;
    dom.caseHeading.textContent = c.title;
    dom.mnemonicPill.textContent = c.mnemonic;
    dom.doneToast.hidden = true;

    renderOverviewStrip();
    renderStepBlocks();
    updateMoveBanner();
    updateControlsUI();
    updateHintAndNextButton();
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function animateSingleMove(moveStr, token, onDone, isIntroDemo) {
    var spec = Engine.getMoveSpec(moveStr);
    var dur = isIntroDemo ? 760 : (SPEED_MS[appState.speed] || 800);
    if (spec.reps === 2) dur = Math.round(dur * 1.28);

    appState.animating = true;
    Sound.playTurn();
    if (!isIntroDemo) updateMoveBanner(moveStr);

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
    }, false);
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
    }, false);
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

  dom.letterGrid.addEventListener('click', function (e) {
    var btn = e.target.closest('.letter-btn');
    if (!btn) return;
    Sound.playTap();
    playIntroLetter(btn.getAttribute('data-demo-move'), parseInt(btn.getAttribute('data-group-idx'), 10));
  });

  dom.introResetBtn.addEventListener('click', function () {
    Sound.playTap();
    cancelPlayback();
    appState.activeLetter = null;
    appState.cubeState = Engine.createSolved();
    renderer.setState(appState.cubeState);
    renderer.resetView({ yaw: 0.54, pitch: 0.44 });
    renderIntroContent();
    updateMoveBannerForIntro(null);
  });

  dom.startStep1Btn.addEventListener('click', function () {
    markLessonDone(0);
    Sound.playCaseDone();
    loadLesson(1, 0);
  });

  dom.goIntroBtn.addEventListener('click', function () {
    Sound.playTap();
    loadIntro();
  });

  dom.goIntroBtnRail.addEventListener('click', function () {
    Sound.playTap();
    loadIntro();
  });

  dom.overviewStrip.addEventListener('click', function (e) {
    var card = e.target.closest('.case-card');
    if (!card) return;
    Sound.playTap();
    loadCase(parseInt(card.getAttribute('data-case-idx'), 10), false);
  });

  dom.prevCaseBtn.addEventListener('click', function () {
    if (appState.caseIndex <= 0) return;
    Sound.playTap();
    loadCase(appState.caseIndex - 1, false);
  });

  dom.nextCaseBtn.addEventListener('click', function () {
    var l = currentLesson();
    if (appState.caseIndex >= l.cases.length - 1) return;
    Sound.playTap();
    loadCase(appState.caseIndex + 1, false);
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
      appState.speed = this.getAttribute('data-speed');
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
    if (appState.lessonId === 0) {
      renderer.resetView({ yaw: 0.54, pitch: 0.44 });
      return;
    }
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
    markLessonDone(lesson.id);
    Sound.playCelebrate();
    renderer.burstConfetti();
    if (lesson.id < Lessons.LESSONS.length) {
      showToast('⭐ 第 ' + lesson.id + ' 步过关！', 1100);
      setTimeout(function () {
        loadLesson(lesson.id + 1, 0);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 650);
    } else {
      renderStepNav();
      showToast('🏆 你已经学会还原魔方啦！', 2800);
    }
  });

  // 初始化：默认进入第 0 步「认字母」
  updateSoundUI();
  loadIntro();
})();
