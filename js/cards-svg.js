(function (global) {
  'use strict';

  var Lessons = global.CubeApp.Lessons;
  var Renderer3D = global.CubeApp.Renderer3D;

  // 统一调用 3D 渲染内核生成高清离屏缩略图，确保目标卡、情况卡与主 3D 动画 100% 同风格
  function renderGoalMedia(lesson) {
    var st = Lessons.getLessonGoalState(lesson);
    var view = lesson.thumbView || { yaw: 0.54, pitch: 0.46 };
    var url = Renderer3D.renderThumbDataURL({
      cacheKey: 'goal-v4-' + lesson.id,
      width: 240,
      height: lesson.goalBottomMirror ? 256 : (lesson.peekSide ? 194 : 184),
      state: st,
      yaw: view.yaw,
      pitch: view.pitch,
      focusEnabled: true,
      focusFn: lesson.isHighlighted,
      faceLabelMode: 'ufr',
      bottomMirror: !!lesson.goalBottomMirror,
      peekSide: lesson.peekSide || null,
      goalAllEyes: !!lesson.goalShowEyes,
      goalBadge: true
    });
    return '<img class="cube-thumb goal-thumb" src="' + url + '" alt="' + lesson.shortTitle + '完成目标三维图" draggable="false" />';
  }

  // 所有情况示意图取消箭头，保留 U/F/R 标注与移动块高光色块
  function renderCaseMedia(lesson, caseObj) {
    var st = Lessons.getCaseInitialState(caseObj);
    var view = caseObj.thumbView || lesson.thumbView || { yaw: 0.54, pitch: 0.46 };
    var heroKeys = Lessons.getCaseFocusKeys(lesson, caseObj);
    var peek = caseObj.peekSide || lesson.peekSide || null;
    var url = Renderer3D.renderThumbDataURL({
      cacheKey: 'case-v4-' + lesson.id + '-' + caseObj.id,
      width: 240,
      height: peek ? 194 : 184,
      state: st,
      yaw: view.yaw,
      pitch: view.pitch,
      focusEnabled: true,
      focusFn: lesson.isHighlighted,
      heroKeys: heroKeys,
      heroColor: lesson.accent,
      faceLabelMode: 'ufr',
      peekSide: peek,
      arrows: []
    });
    return '<img class="cube-thumb card-thumb" src="' + url + '" alt="' + caseObj.title + '三维示意图" draggable="false" />';
  }

  global.CubeApp = global.CubeApp || {};
  global.CubeApp.Cards = {
    renderGoalMedia: renderGoalMedia,
    renderCaseMedia: renderCaseMedia,
    renderGoalSVG: renderGoalMedia,
    renderCardSVG: renderCaseMedia
  };
})(window);
