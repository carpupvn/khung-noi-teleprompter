(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var ui = {
    camera: $("camera"), placeholder: $("cameraPlaceholder"), enableCamera: $("enableCamera"),
    cameraStatus: $("cameraStatus"), viewfinder: $("viewfinder"), stageWrap: $("stageWrap"),
    stageFoot: document.querySelector(".stage-foot"), stageBottomline: document.querySelector(".stage-bottomline"),
    format: $("format"), promptPosition: $("promptPosition"),
    ratioPill: $("ratioPill"), promptWindow: $("promptWindow"), promptScroll: $("promptScroll"),
    promptLive: $("promptLive"), scriptInput: $("scriptInput"), wordCount: $("wordCount"), readEstimate: $("readEstimate"),
    speed: $("speed"), speedOutput: $("speedOutput"), leadSpace: $("leadSpace"), leadSpaceOutput: $("leadSpaceOutput"),
    textSize: $("textSize"),
    textSizeOutput: $("textSizeOutput"), textWidth: $("textWidth"), textWidthOutput: $("textWidthOutput"),
    calibrationSample: $("calibrationSample"), calibrationLanguage: $("calibrationLanguage"),
    calibrationButton: $("calibrationButton"),
    calibrationTimer: $("calibrationTimer"), calibrationStatus: $("calibrationStatus"),
    textColor: $("textColor"), textOpacity: $("textOpacity"), textOpacityOutput: $("textOpacityOutput"),
    cameraZoom: $("cameraZoom"), cameraZoomOutput: $("cameraZoomOutput"), cameraZoomHint: $("cameraZoomHint"),
    cropMode: $("cropMode"), cameraCropMeta: $("cameraCropMeta"), cameraCropInfo: $("cameraCropInfo"),
    matchCameraFormat: $("matchCameraFormat"), resetCrop: $("resetCrop"),
    cropPanGroup: $("cropPanGroup"), cropPanXRow: $("cropPanXRow"), cropPanYRow: $("cropPanYRow"),
    cropPanX: $("cropPanX"), cropPanY: $("cropPanY"),
    cropPanXOutput: $("cropPanXOutput"), cropPanYOutput: $("cropPanYOutput"),
    ghostOpacity: $("ghostOpacity"), ghostOpacityOutput: $("ghostOpacityOutput"),
    ghostBlur: $("ghostBlur"), ghostBlurOutput: $("ghostBlurOutput"),
    ghostSwitch: $("ghostSwitch"), ghostToggleStage: $("ghostToggleStage"),
    ghostPeekButton: $("ghostPeekButton"), ghostFromVideo: $("ghostFromVideo"),
    ghostUploadButton: $("ghostUploadButton"), ghostImageInput: $("ghostImageInput"),
    ghostKeepRecording: $("ghostKeepRecording"), ghostFlipRow: $("ghostFlipRow"),
    ghostFlipImage: $("ghostFlipImage"), ghostSourceStatus: $("ghostSourceStatus"),
    ghostLabelText: $("ghostLabelText"),
    panelOpacity: $("panelOpacity"), panelOpacityControl: $("panelOpacityControl"),
    opacityOutput: $("opacityOutput"), themeSelect: $("themeSelect"),
    scrollPlay: $("scrollPlay"), scrollPlayText: $("scrollPlayText"),
    scrollFromCursor: $("scrollFromCursor"), scrollReset: $("scrollReset"), flipCamera: $("flipCamera"),
    stopCameraButton: $("stopCameraButton"), videoQuality: $("videoQuality"),
    themeColorMeta: $("themeColorMeta"), deleteLastClip: $("deleteLastClip"),
    cursorPosition: $("cursorPosition"),
    recordButton: $("recordButton"), recordText: $("recordText"), combinedButton: $("combinedButton"), combinedText: $("combinedText"), recordClock: $("recordClock"),
    recordCaption: $("recordCaption"), exportButton: $("exportButton"), clipCount: $("clipCount"),
    timelineCard: $("timelineCard"), timelineSlider: $("timelineSlider"), timelineTime: $("timelineTime"),
    timelineEnd: $("timelineEnd"), goToEnd: $("goToEnd"), ghostFrame: $("ghostFrame"),
    ghostLabel: $("ghostLabel"), replayVideo: $("replayVideo"), replayVideoAlt: $("replayVideoAlt"),
    replayLabel: $("replayLabel"), transitionStyle: $("transitionStyle"),
    replayButton: $("replayButton"), replayText: $("replayText"), replayBack: $("replayBack"),
    replayFromStart: $("replayFromStart"), stageHint: $("stageHint"), toast: $("toast")
  };

  var cameraStream = null;
  var facingMode = "user";
  var recorder = null;
  var combinedMode = false;
  var recordingChunks = [];
  var recordingStartedAt = 0;
  var recordingCut = null;
  var recordTimer = null;
  var calibrationStartedAt = null;
  var calibrationInterval = null;
  var clips = [];
  var selectedTime = null;
  var ghostRequest = 0;
  var ghostManualOff = false;
  var ghostCacheUrl = "";
  var ghostSourceMode = "video";
  var ghostLastTime = 0;
  var ghostCustomImage = null;
  var ghostPeekActive = false;
  var ghostScrubTimer = null;
  var scrollRunning = false;
  var scrollFrame = null;
  var lastScrollTick = 0;
  var scrollPosition = 0;
  var lastAppliedScrollTop = 0;
  var CALIBRATION_PACE_FACTOR = 0.72;
  var PREFS_VERSION = 3;
  var THEME_COLORS = { sage: "#f3f3ee", night: "#151a20", peach: "#fbf2ec" };
  var QUALITY_PRESETS = {
    cool: { maxLong: 960, fps: 24, recBps: 2200000, expBps: 3000000, outLong: 960 },
    balanced: { maxLong: 1280, fps: 30, recBps: 3500000, expBps: 4500000, outLong: 1280 },
    high: { maxLong: 1920, fps: 30, recBps: 5500000, expBps: 6500000, outLong: 1920 },
    max: { maxLong: 0, fps: 30, recBps: 6500000, expBps: 7500000, outLong: 1920 }
  };
  var cameraSensorInfo = null;
  var lastViewportW = 0;
  var lastViewportH = 0;
  var stablePhoneMaxHeight = 0;
  var prefsSaveTimer = null;
  var cachedMaxScroll = 0;
  var lastRecordClockText = "";
  var lastReplayClockText = "";
  var lastReplaySliderUpdate = 0;
  var wakeLockSentinel = null;
  var toastTimer = null;
  var exportRunning = false;
  var exportDrawFrame = null;
  var lastExportDrawAt = 0;
  var exportOutgoing = null;
  var exportIncoming = null;
  var exportTransitionStart = 0;
  var exportTransitionDuration = 0;
  var replayRunning = false;
  var replayFrame = null;
  var replaySessionId = 0;
  var replayClipIndex = -1;
  var replayClipOffset = 0;
  var replayUrls = [];
  var replayActiveEl = null;
  var replayStandbyEl = null;
  var replayPreloadedIndex = -1;
  var replayTransition = null;
  var TRANSITIONS = {
    smooth: { video: 0.35, audio: 0.35 },
    gentle: { video: 0.55, audio: 0.55 },
    quick: { video: 0.08, audio: 0.18 },
    cut: { video: 0.0, audio: 0.03 }
  };

  function getQualityPreset() {
    var key = ui.videoQuality ? ui.videoQuality.value : "balanced";
    return QUALITY_PRESETS[key] || QUALITY_PRESETS.balanced;
  }

  function applyThemeColor(theme) {
    if (ui.themeColorMeta && THEME_COLORS[theme]) {
      ui.themeColorMeta.setAttribute("content", THEME_COLORS[theme]);
    }
  }

  function shouldKeepScreenAwake() {
    return !!recorder || scrollRunning || replayRunning || exportRunning;
  }

  async function syncWakeLock() {
    if (!navigator.wakeLock || !navigator.wakeLock.request) return;
    if (shouldKeepScreenAwake() && !document.hidden) {
      if (wakeLockSentinel) return;
      try {
        wakeLockSentinel = await navigator.wakeLock.request("screen");
        wakeLockSentinel.addEventListener("release", function () {
          wakeLockSentinel = null;
        });
      } catch (error) {
        wakeLockSentinel = null;
      }
    } else if (wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch (error) {}
      wakeLockSentinel = null;
    }
  }

  function writePreferencesNow() {
    window.clearTimeout(prefsSaveTimer);
    prefsSaveTimer = null;
    try {
      window.localStorage.setItem("runnyscript-script", ui.scriptInput.value || "");
      window.localStorage.setItem("runnyscript-prefs", JSON.stringify({
        prefsVersion: PREFS_VERSION,
        speed: ui.speed.value, leadSpace: ui.leadSpace.value, textSize: ui.textSize.value, textWidth: ui.textWidth.value,
        textColor: ui.textColor.value, textOpacity: ui.textOpacity.value,
        cameraZoom: ui.cameraZoom.value, cropMode: currentCropMode(),
        cropPanX: ui.cropPanX ? ui.cropPanX.value : "0",
        cropPanY: ui.cropPanY ? ui.cropPanY.value : "0",
        panelOpacity: ui.panelOpacity.value, ghostOpacity: ui.ghostOpacity.value,
        ghostBlur: ui.ghostBlur ? ui.ghostBlur.value : "3",
        ghostKeepRecording: !ui.ghostKeepRecording || ui.ghostKeepRecording.checked,
        format: ui.format.value, lastFixedFormat: lastFixedFormat,
        videoQuality: ui.videoQuality ? ui.videoQuality.value : "balanced",
        theme: ui.themeSelect.value, promptPosition: ui.promptPosition.value,
        calibrationLanguage: ui.calibrationLanguage.value,
        transitionStyle: ui.transitionStyle ? ui.transitionStyle.value : "smooth"
      }));
    } catch (error) {}
  }

  function scheduleSavePreferences() {
    window.clearTimeout(prefsSaveTimer);
    prefsSaveTimer = window.setTimeout(writePreferencesNow, 250);
  }

  function scheduleGainCurve(gainParam, curve, startTime, duration, fallbackTarget) {
    var safeDur = Math.max(0.02, duration);
    try {
      gainParam.cancelScheduledValues(startTime);
      gainParam.setValueCurveAtTime(curve, startTime, safeDur);
    } catch (error) {
      try {
        gainParam.cancelScheduledValues(startTime);
        gainParam.setValueAtTime(fallbackTarget === 1 ? 0 : 1, startTime);
        gainParam.linearRampToValueAtTime(fallbackTarget, startTime + safeDur);
      } catch (err) {}
    }
  }

  function getTransitionPreset() {
    var key = ui.transitionStyle ? ui.transitionStyle.value : "smooth";
    return TRANSITIONS[key] || TRANSITIONS.smooth;
  }

  function makeFadeCurve(direction, samples) {
    var count = samples || 32;
    var curve = new Float32Array(count);
    for (var i = 0; i < count; i += 1) {
      var phase = i / (count - 1);
      curve[i] = direction === "in"
        ? Math.sin(phase * Math.PI * 0.5)
        : Math.cos(phase * Math.PI * 0.5);
    }
    return curve;
  }

  function safeSetVolume(video, value) {
    if (!video) return;
    try { video.volume = Math.max(0, Math.min(1, value)); } catch (error) {}
  }

  function smoothstep(t) {
    var x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }
  var DEFAULT_TEXT = ui.scriptInput.value;
  var CALIBRATION_SAMPLES = {
    vi: ui.calibrationSample.textContent.trim(),
    en: "Before recording a video, I take a moment to breathe and relax my shoulders. Then I look close to the camera lens, speak one idea at a time, and pause briefly between sentences. If I stumble, I can stop, keep my posture, and restart from the point I just finished. Viewers can follow more easily when the words have a natural rhythm. I do not need to rush or memorize every line; I only need to share the idea clearly. When I feel comfortable, I continue at a steady pace until the passage is complete."
  };
  var RATIO = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "16:9": 16 / 9 };
  var lastFixedFormat = "9:16";
  var KNOWN_RATIOS = [
    { label: "9:16", value: 9 / 16 },
    { label: "3:4", value: 3 / 4 },
    { label: "4:5", value: 4 / 5 },
    { label: "1:1", value: 1 },
    { label: "4:3", value: 4 / 3 },
    { label: "16:9", value: 16 / 9 },
    { label: "21:9", value: 21 / 9 }
  ];

  function renderCalibrationSample() {
    var language = ui.calibrationLanguage.value;
    ui.calibrationSample.textContent = CALIBRATION_SAMPLES[language] || CALIBRATION_SAMPLES.vi;
  }

  function showToast(message, duration) {
    ui.toast.textContent = message;
    ui.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { ui.toast.classList.remove("is-visible"); }, duration || 3200);
  }

  function formatTime(seconds) {
    var value = Math.max(0, Math.floor(Number(seconds) || 0));
    var mins = Math.floor(value / 60);
    var secs = value % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  function formatCalibrationTime(milliseconds) {
    var tenths = Math.floor(Math.max(0, milliseconds) / 100);
    var seconds = Math.floor(tenths / 10);
    var mins = Math.floor(seconds / 60);
    var secs = seconds % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0") + "." + String(tenths % 10);
  }

  function updateCalibrationTimer() {
    if (calibrationStartedAt === null) return;
    ui.calibrationTimer.textContent = formatCalibrationTime(performance.now() - calibrationStartedAt);
  }

  function resetCalibrationControls() {
    calibrationStartedAt = null;
    window.clearInterval(calibrationInterval);
    calibrationInterval = null;
    ui.calibrationButton.textContent = "Bắt đầu đo";
    ui.calibrationButton.classList.remove("is-measuring");
    ui.calibrationButton.setAttribute("aria-pressed", "false");
    ui.calibrationLanguage.disabled = false;
  }

  function measureSampleHeight() {
    var previousText = ui.promptLive.textContent;
    var previousScroll = ui.promptScroll.scrollTop;
    ui.promptLive.textContent = ui.calibrationSample.textContent.trim();
    var sampleHeight = ui.promptLive.getBoundingClientRect().height;
    ui.promptLive.textContent = previousText;
    var maxScroll = Math.max(0, ui.promptScroll.scrollHeight - ui.promptScroll.clientHeight);
    ui.promptScroll.scrollTop = Math.min(previousScroll, maxScroll);
    return sampleHeight;
  }

  function stopCalibration() {
    if (calibrationStartedAt === null) return;
    var elapsed = performance.now() - calibrationStartedAt;
    updateCalibrationTimer();
    resetCalibrationControls();
    if (elapsed < 5000) {
      ui.calibrationStatus.textContent = "Đoạn đọc hơi ngắn. Hãy bắt đầu lại và đọc hết đoạn mẫu.";
      showToast("Hãy đọc hết đoạn mẫu rồi bấm dừng để đo chính xác hơn.");
      return;
    }
    var sampleHeight = measureSampleHeight();
    if (!sampleHeight || !isFinite(sampleHeight)) {
      ui.calibrationStatus.textContent = "Chưa đo được khung chữ. Hãy thử lại sau khi trang hiển thị đầy đủ.";
      showToast("Chưa đo được khung chữ. Hãy thử lại.");
      return;
    }
    var rawSpeed = sampleHeight / (elapsed / 1000);
    var relaxedSpeed = rawSpeed * CALIBRATION_PACE_FACTOR;
    var minimum = Number(ui.speed.min) || 4;
    var maximum = Number(ui.speed.max) || 100;
    var appliedSpeed = Math.max(minimum, Math.min(maximum, Math.round(relaxedSpeed)));
    var rawRounded = Math.round(rawSpeed);
    var reductionPercent = Math.round((1 - CALIBRATION_PACE_FACTOR) * 100);
    ui.speed.value = String(appliedSpeed);
    renderPrompt();
    var limited = relaxedSpeed < minimum || relaxedSpeed > maximum;
    ui.calibrationStatus.textContent = "Đã căn " + appliedSpeed + " px/giây (giảm " + reductionPercent + "% từ " + rawRounded + " px/giây đo được để đọc thong thả hơn) · cỡ chữ " + ui.textSize.value + " px, khung " + ui.textWidth.value + "%" + (limited ? " (đã giới hạn trong khoảng điều chỉnh)." : ".");
    showToast("Đã đo và áp dụng " + appliedSpeed + " px/giây.");
  }

  function toggleCalibration() {
    if (calibrationStartedAt !== null) {
      stopCalibration();
      return;
    }
    if (scrollRunning) toggleScroll();
    calibrationStartedAt = performance.now();
    ui.calibrationTimer.textContent = "00:00.0";
    ui.calibrationButton.textContent = "Dừng & áp dụng";
    ui.calibrationButton.classList.add("is-measuring");
    ui.calibrationButton.setAttribute("aria-pressed", "true");
    ui.calibrationLanguage.disabled = true;
    ui.calibrationStatus.textContent = "Đang đo · đọc đoạn mẫu thành tiếng với nhịp tự nhiên.";
    updateCalibrationTimer();
    calibrationInterval = window.setInterval(updateCalibrationTimer, 100);
  }

  function totalDuration() {
    return clips.reduce(function (sum, clip) { return sum + Math.max(0, clip.end - clip.start); }, 0);
  }

  function ratioParts(value) {
    var parts = value.split(":").map(Number);
    return parts[0] / parts[1];
  }

  function setPromptPosition(position) {
    if (["above", "middle", "below"].indexOf(position) === -1) position = "above";
    ui.promptPosition.value = position;
    ui.stageWrap.dataset.promptPosition = position;
    ui.viewfinder.classList.toggle("prompt-middle", position === "middle");
    if (position === "middle") {
      ui.viewfinder.insertBefore(ui.promptWindow, ui.stageBottomline);
    } else if (position === "above") {
      ui.stageWrap.insertBefore(ui.promptWindow, ui.viewfinder);
    } else {
      ui.stageWrap.insertBefore(ui.promptWindow, ui.stageFoot);
    }
    var useMiddleFrame = position === "middle";
    ui.panelOpacity.disabled = !useMiddleFrame;
    ui.panelOpacityControl.classList.toggle("is-disabled", !useMiddleFrame);
    updatePromptSpacing();
  }

  function updatePromptSpacing() {
    var baseHeight = 0;
    if (ui.promptPosition.value === "middle") {
      var stageHeight = ui.viewfinder.clientHeight || 360;
      baseHeight = Math.max(88, Math.min(Math.round(stageHeight * 0.44), 220));
    } else {
      baseHeight = ui.promptWindow.clientHeight || 160;
    }
    var leadRatio = Math.max(0.2, Math.min(0.9, (Number(ui.leadSpace.value) || 60) / 100));
    var leadPx = Math.round(baseHeight * leadRatio);
    var tailPx = Math.round(baseHeight * 0.68);
    ui.promptScroll.style.paddingTop = leadPx + "px";
    ui.promptScroll.style.paddingBottom = tailPx + "px";
  }

  function updateReadEstimate() {
    if (!ui.readEstimate) return;
    var hasText = !!ui.scriptInput.value.trim();
    if (!hasText) {
      ui.readEstimate.textContent = "";
      return;
    }
    var textHeight = ui.promptLive.getBoundingClientRect().height;
    var speed = Math.max(1, Number(ui.speed.value) || 20);
    var seconds = Math.max(1, Math.round(textHeight / speed));
    if (seconds < 60) {
      ui.readEstimate.textContent = "~" + seconds + " giây";
    } else {
      var mins = Math.floor(seconds / 60);
      var secs = seconds % 60;
      ui.readEstimate.textContent = "~" + mins + "p" + String(secs).padStart(2, "0") + "s";
    }
  }

  function currentCropMode() {
    var val = ui.cropMode ? ui.cropMode.value : "native";
    if (val === "cover" || val === "contain" || val === "native") return val;
    return "native";
  }

  function currentFitMode() {
    return currentCropMode() === "cover" ? "cover" : "contain";
  }

  function currentPreviewFitMode() {
    // In native mode the viewfinder already matches the camera's exact ratio,
    // so cover keeps all 4 edges & corners flush without sub-pixel dark gaps or distortion
    return currentCropMode() === "contain" ? "contain" : "cover";
  }

  function describeRatio(value) {
    var r = Number(value) || 1;
    for (var i = 0; i < KNOWN_RATIOS.length; i += 1) {
      if (Math.abs(Math.log(r / KNOWN_RATIOS[i].value)) < 0.04) {
        return KNOWN_RATIOS[i].label;
      }
    }
    return (Math.round(r * 100) / 100) + ":1";
  }

  function getCameraNativeRatio() {
    if (ui.camera && ui.camera.videoWidth > 0 && ui.camera.videoHeight > 0) {
      return ui.camera.videoWidth / ui.camera.videoHeight;
    }
    if (cameraSensorInfo && cameraSensorInfo.ratio > 0) {
      return cameraSensorInfo.ratio;
    }
    if (clips.length && clips[0].targetRatio) return clips[0].targetRatio;
    var isPortrait = window.matchMedia && window.matchMedia("(orientation: portrait)").matches && window.innerWidth <= 900;
    return isPortrait ? 3 / 4 : 4 / 3;
  }

  function getEffectiveRatio() {
    if (currentCropMode() === "native" || ui.format.value === "native") {
      return getCameraNativeRatio();
    }
    return RATIO[ui.format.value] || ratioParts(ui.format.value);
  }

  function getPanValues() {
    var px = ui.cropPanX ? (Number(ui.cropPanX.value) || 0) / 100 : 0;
    var py = ui.cropPanY ? (Number(ui.cropPanY.value) || 0) / 100 : 0;
    return {
      x: Math.max(-1, Math.min(1, px)),
      y: Math.max(-1, Math.min(1, py))
    };
  }

  function computeFrameRect(sourceW, sourceH, width, height, zoom, fitMode, panX, panY) {
    var z = Math.max(1, Number(zoom) || 1);
    var mode = fitMode === "cover" ? "cover" : "contain";
    var baseScale = mode === "contain"
      ? Math.min(width / sourceW, height / sourceH)
      : Math.max(width / sourceW, height / sourceH);
    var scale = baseScale * z;
    var drawW = sourceW * scale;
    var drawH = sourceH * scale;
    var overflowX = Math.max(0, drawW - width);
    var overflowY = Math.max(0, drawH - height);
    var px = Math.max(-1, Math.min(1, Number(panX) || 0));
    var py = Math.max(-1, Math.min(1, Number(panY) || 0));
    return {
      x: (width - drawW) / 2 - (px * overflowX) / 2,
      y: (height - drawH) / 2 - (py * overflowY) / 2,
      width: drawW,
      height: drawH,
      overflowX: overflowX,
      overflowY: overflowY,
      cropX: Math.max(0, Math.round((1 - Math.min(1, width / drawW)) * 100)),
      cropY: Math.max(0, Math.round((1 - Math.min(1, height / drawH)) * 100))
    };
  }

  function applyVideoStyle(video, containerW, containerH, sourceW, sourceH, mirrored, zoom, fitMode, panX, panY) {
    if (!video) return;
    var mode = fitMode === "cover" ? "cover" : "contain";
    var px = Math.max(-1, Math.min(1, Number(panX) || 0));
    var py = Math.max(-1, Math.min(1, Number(panY) || 0));
    var z = Math.max(1, Number(zoom) || 1);
    var isSimple = z <= 1.001 && Math.abs(px) < 0.001 && Math.abs(py) < 0.001;
    var key;
    if (isSimple) {
      key = "simple|" + mode + "|" + (mirrored ? 1 : 0);
      if (video._lastLayoutKey === key) return;
      video._lastLayoutKey = key;
      video.style.objectFit = mode;
      video.style.left = "0";
      video.style.top = "0";
      video.style.right = "0";
      video.style.bottom = "0";
      video.style.width = "100%";
      video.style.height = "100%";
      video.style.borderRadius = "inherit";
      video.style.transform = mirrored ? "scaleX(-1)" : "none";
    } else if (sourceW > 0 && sourceH > 0 && containerW > 0 && containerH > 0) {
      var rect = computeFrameRect(sourceW, sourceH, containerW, containerH, z, mode, px, py);
      var lx = rect.x.toFixed(1) + "px";
      var ty = rect.y.toFixed(1) + "px";
      var wpx = rect.width.toFixed(1) + "px";
      var hpx = rect.height.toFixed(1) + "px";
      key = "rect|" + containerW + "x" + containerH + "|" + sourceW + "x" + sourceH + "|" + lx + "|" + ty + "|" + wpx + "|" + hpx + "|" + (mirrored ? 1 : 0);
      if (video._lastLayoutKey === key) return;
      video._lastLayoutKey = key;
      video.style.objectFit = "contain";
      video.style.left = lx;
      video.style.top = ty;
      video.style.right = "auto";
      video.style.bottom = "auto";
      video.style.width = wpx;
      video.style.height = hpx;
      video.style.borderRadius = "0";
      video.style.transform = mirrored ? "scaleX(-1)" : "none";
    } else {
      key = "fb|" + mode + "|" + z.toFixed(2) + "|" + (mirrored ? 1 : 0);
      if (video._lastLayoutKey === key) return;
      video._lastLayoutKey = key;
      video.style.objectFit = mode;
      video.style.left = "0";
      video.style.top = "0";
      video.style.right = "0";
      video.style.bottom = "0";
      video.style.width = "100%";
      video.style.height = "100%";
      video.style.borderRadius = "inherit";
      video.style.transform = (mirrored ? "scaleX(-1) " : "") + "scale(" + z + ")";
    }
  }

  function formatPanLabel(raw, negLabel, posLabel) {
    var val = Math.round(Number(raw) || 0);
    if (val === 0) return "Giữa";
    return (val < 0 ? negLabel : posLabel) + " " + Math.abs(val) + "%";
  }

  function applyLiveCameraLayout() {
    var zoomScale = 1 + (Number(ui.cameraZoom.value) || 0) / 100;
    var fitMode = currentPreviewFitMode();
    var pan = getPanValues();
    var cw = ui.viewfinder.clientWidth || 0;
    var ch = ui.viewfinder.clientHeight || 0;
    var sw = ui.camera.videoWidth || 0;
    var sh = ui.camera.videoHeight || 0;
    applyVideoStyle(ui.camera, cw, ch, sw, sh, facingMode === "user", zoomScale, fitMode, pan.x, pan.y);
  }

  function updateCameraCropMeta() {
    var mode = currentCropMode();
    var fit = currentFitMode();
    var zoom = 1 + (Number(ui.cameraZoom.value) || 0) / 100;
    var pan = getPanValues();
    if (ui.cameraZoomHint) {
      if (mode === "native") {
        ui.cameraZoomHint.textContent = "0% = giữ nguyên 100% khung camera, kéo lên để phóng gần";
      } else if (mode === "contain") {
        ui.cameraZoomHint.textContent = "0% = thấy trọn hình trong khung có viền, kéo lên để phóng gần";
      } else {
        ui.cameraZoomHint.textContent = "0% = crop lấp kín khung, kéo lên để phóng gần";
      }
    }
    if (ui.cropPanXOutput) ui.cropPanXOutput.textContent = formatPanLabel(ui.cropPanX.value, "Trái", "Phải");
    if (ui.cropPanYOutput) ui.cropPanYOutput.textContent = formatPanLabel(ui.cropPanY.value, "Trên", "Dưới");
    if (ui.resetCrop) {
      var modified = (Number(ui.cameraZoom.value) || 0) !== 0 || (ui.cropPanX && Number(ui.cropPanX.value) !== 0) || (ui.cropPanY && Number(ui.cropPanY.value) !== 0);
      ui.resetCrop.hidden = !modified;
    }

    var sourceW = ui.camera.videoWidth;
    var sourceH = ui.camera.videoHeight;
    var targetRatio = getEffectiveRatio();
    var canShowPan = false;
    if (sourceW > 0 && sourceH > 0) {
      var rect = computeFrameRect(sourceW, sourceH, targetRatio, 1, zoom, fit, pan.x, pan.y);
      var hasCropX = rect.cropX > 0;
      var hasCropY = rect.cropY > 0;
      canShowPan = hasCropX || hasCropY;
      if (ui.cropPanXRow) ui.cropPanXRow.hidden = !hasCropX;
      if (ui.cropPanYRow) ui.cropPanYRow.hidden = !hasCropY;
      if (ui.cropPanGroup) ui.cropPanGroup.hidden = !canShowPan;
      if (ui.cameraCropMeta && ui.cameraCropInfo) {
        ui.cameraCropMeta.hidden = !cameraStream;
        var ratioLabel = describeRatio(sourceW / sourceH);
        var parts = [sourceW + "×" + sourceH + " (" + ratioLabel + ")"];
        if (!hasCropX && !hasCropY) {
          parts.push(mode === "native" ? "0% crop" : "trọn hình");
        } else {
          if (hasCropX) parts.push("cắt " + rect.cropX + "% ngang");
          if (hasCropY) parts.push("cắt " + rect.cropY + "% dọc");
        }
        if (cameraSensorInfo && cameraSensorInfo.maxW && cameraSensorInfo.maxH) {
          var maxLong = Math.max(cameraSensorInfo.maxW, cameraSensorInfo.maxH);
          var curLong = Math.max(sourceW, sourceH);
          if (maxLong > curLong + 16) {
            parts.push("max " + cameraSensorInfo.maxW + "×" + cameraSensorInfo.maxH);
          }
        }
        ui.cameraCropInfo.textContent = parts.join(" · ");
      }
      if (ui.matchCameraFormat) {
        ui.matchCameraFormat.hidden = mode === "native";
        ui.matchCameraFormat.textContent = "Giữ tỉ lệ gốc";
      }
    } else {
      if (ui.cropPanGroup) ui.cropPanGroup.hidden = true;
      if (ui.cameraCropMeta) ui.cameraCropMeta.hidden = true;
    }
  }

  function refreshMaxScroll() {
    cachedMaxScroll = Math.max(0, ui.promptScroll.scrollHeight - ui.promptScroll.clientHeight);
    return cachedMaxScroll;
  }

  function resizeStage() {
    var mode = currentCropMode();
    var ratio = getEffectiveRatio();
    var parentWidth = (ui.viewfinder.parentElement && ui.viewfinder.parentElement.clientWidth) || 400;
    var isPhoneLayout = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    var currentW = window.innerWidth || parentWidth;
    var currentH = window.innerHeight || 800;
    // On mobile, keep maxHeight stable during vertical scroll / URL-bar bounce / Control Center
    var orientationChanged = Math.abs(currentW - lastViewportW) > 60;
    if (!isPhoneLayout) {
      stablePhoneMaxHeight = 0;
    } else if (!stablePhoneMaxHeight || orientationChanged || Math.abs(currentH - lastViewportH) > 160) {
      stablePhoneMaxHeight = Math.max(260, Math.min(currentH * 0.52, 540));
    }
    lastViewportW = currentW;
    lastViewportH = currentH;
    var maxHeight = isPhoneLayout
      ? stablePhoneMaxHeight
      : Math.min(currentH * 0.56, 680);
    var maxWidth = Math.min(parentWidth, ratio >= 1 ? 680 : 460);
    var width = Math.max(120, Math.floor(Math.min(maxWidth, maxHeight * ratio)));
    var height = Math.max(120, Math.round(width / ratio));
    ui.viewfinder.style.width = width + "px";
    ui.viewfinder.style.height = height + "px";
    ui.viewfinder.style.aspectRatio = "auto";
    ui.viewfinder.style.setProperty("--stage-ratio", ratio);
    ui.ratioPill.textContent = mode === "native" ? ("Gốc " + describeRatio(ratio)) : ui.format.value;
    applyLiveCameraLayout();
    if (replayRunning && replayActiveEl && clips[replayClipIndex]) {
      applyClipTransform(replayActiveEl, clips[replayClipIndex]);
    }
    if (replayRunning && replayStandbyEl && clips[replayPreloadedIndex]) {
      applyClipTransform(replayStandbyEl, clips[replayPreloadedIndex]);
    }
    updateCameraCropMeta();
    updatePromptSpacing();
    refreshMaxScroll();
    updateReadEstimate();
  }

  function recoverCameraLayer() {
    if (!cameraStream) return;
    var tracks = cameraStream.getVideoTracks ? cameraStream.getVideoTracks() : [];
    var liveTrack = null;
    for (var i = 0; i < tracks.length; i += 1) {
      if (tracks[i].readyState === "live") {
        liveTrack = tracks[i];
        break;
      }
    }
    if (!liveTrack) {
      cameraStream = null;
      cameraSensorInfo = null;
      ui.camera.srcObject = null;
      ui.camera._lastLayoutKey = "";
      setCameraPreview(false);
      updateCameraCropMeta();
      showToast("Camera tạm dừng khi thoát app. Bấm Bật camera để tiếp tục.", 4200);
      return;
    }
    // Kick iOS WebKit compositor cleanly while keeping all 4 edges & corners flush
    ui.camera._lastLayoutKey = "";
    ui.camera.style.transform = "none";
    ui.camera.style.left = "0";
    ui.camera.style.top = "0";
    ui.camera.style.right = "0";
    ui.camera.style.bottom = "0";
    ui.camera.style.width = "100%";
    ui.camera.style.height = "100%";
    ui.camera.style.borderRadius = "inherit";
    ui.camera.style.objectFit = currentPreviewFitMode();
    if (ui.camera.paused && !exportRunning) {
      try {
        var playPromise = ui.camera.play();
        if (playPromise && typeof playPromise.catch === "function") playPromise.catch(function () {});
      } catch (error) {}
    }
    requestAnimationFrame(function () {
      ui.camera._lastLayoutKey = "";
      resizeStage();
      applyLiveCameraLayout();
    });
  }

  function renderPrompt(options) {
    var skipMeasure = options && options.skipMeasure;
    var script = ui.scriptInput.value || "";
    if (!skipMeasure) {
      ui.promptLive.textContent = script.trim() ? script : "Dán lời thoại vào khung bên dưới để bắt đầu.";
      var words = script.trim() ? script.trim().split(/\s+/).length : 0;
      ui.wordCount.textContent = words + " từ";
    }
    if (!skipMeasure) {
      updateCursorPosition();
      ui.promptLive.style.fontSize = Number(ui.textSize.value) + "px";
      ui.promptWindow.style.width = ui.textWidth.value + "%";
    }
    ui.promptLive.style.color = ui.textColor.value;
    ui.promptLive.style.opacity = String(Number(ui.textOpacity.value) / 100);
    applyGhostAppearance();
    applyLiveCameraLayout();
    ui.textOpacityOutput.textContent = ui.textOpacity.value + "%";
    ui.cameraZoomOutput.textContent = ui.cameraZoom.value + "%";
    updateCameraCropMeta();
    var alpha = Math.min(0.9, Number(ui.panelOpacity.value) / 100);
    ui.promptWindow.style.backgroundColor = ui.promptPosition.value === "middle"
      ? "rgba(13, 16, 22, " + alpha + ")"
      : "rgba(13, 16, 22, .88)";
    ui.speedOutput.textContent = ui.speed.value + " px/giây";
    ui.leadSpaceOutput.textContent = ui.leadSpace.value + "%";
    ui.textSizeOutput.textContent = ui.textSize.value + " px";
    ui.textWidthOutput.textContent = ui.textWidth.value + "%";
    ui.opacityOutput.textContent = ui.panelOpacity.value + "%";
    if (!skipMeasure) {
      updatePromptSpacing();
      refreshMaxScroll();
      updateReadEstimate();
    }
    scheduleSavePreferences();
  }

  function setCameraPreview(isLive) {
    ui.placeholder.hidden = isLive;
    ui.viewfinder.classList.toggle("camera-off", !isLive);
    ui.cameraStatus.classList.toggle("is-live", isLive);
    ui.cameraStatus.innerHTML = isLive ? "<i></i> CAMERA SẴN SÀNG" : "<i></i> CAMERA TẮT";
    ui.recordButton.disabled = !isLive || exportRunning;
    ui.combinedButton.disabled = !isLive || exportRunning;
    if (ui.stopCameraButton) ui.stopCameraButton.hidden = !isLive;
    syncGhostOverlay();
  }

  function stopCamera() {
    if (recorder) {
      showToast("Hãy dừng lượt quay trước khi tắt camera.");
      return;
    }
    if (cameraStream) {
      cameraStream.getTracks().forEach(function (track) { track.stop(); });
      cameraStream = null;
    }
    cameraSensorInfo = null;
    ui.camera.srcObject = null;
    setCameraPreview(false);
    updateCameraCropMeta();
    showToast("Đã tắt camera để tiết kiệm pin và giảm nóng máy.", 2600);
  }

  function extractSensorMetrics(track) {
    var settings = (track && typeof track.getSettings === "function") ? track.getSettings() : {};
    var cap = (track && typeof track.getCapabilities === "function") ? (track.getCapabilities() || {}) : {};
    var setW = Number(settings.width) || 0;
    var setH = Number(settings.height) || 0;
    var capMaxW = (cap.width && isFinite(Number(cap.width.max))) ? Math.floor(Number(cap.width.max)) : 0;
    var capMaxH = (cap.height && isFinite(Number(cap.height.max))) ? Math.floor(Number(cap.height.max)) : 0;
    // Ignore bogus/placeholder capability bounds from some drivers
    var validCap = capMaxW >= 320 && capMaxH >= 240 && capMaxW <= 12000 && capMaxH <= 12000;

    var isPortraitStream = false;
    if (setW > 0 && setH > 0) {
      isPortraitStream = setH > setW;
    } else if (window.matchMedia && window.matchMedia("(orientation: portrait)").matches && window.innerWidth <= 900) {
      isPortraitStream = true;
    }

    var rawMaxLong = 0;
    var rawMaxShort = 0;
    if (validCap) {
      rawMaxLong = Math.max(capMaxW, capMaxH);
      rawMaxShort = Math.min(capMaxW, capMaxH);
    } else if (setW > 0 && setH > 0) {
      rawMaxLong = Math.max(setW, setH);
      rawMaxShort = Math.min(setW, setH);
    }

    var maxW = isPortraitStream ? rawMaxShort : rawMaxLong;
    var maxH = isPortraitStream ? rawMaxLong : rawMaxShort;
    var ratio = (maxW > 0 && maxH > 0)
      ? (maxW / maxH)
      : (setW > 0 && setH > 0 ? setW / setH : (isPortraitStream ? 3 / 4 : 4 / 3));

    return {
      maxW: maxW,
      maxH: maxH,
      rawMaxLong: rawMaxLong,
      rawMaxShort: rawMaxShort,
      ratio: ratio,
      isPortrait: isPortraitStream,
      hasCapSize: validCap,
      cap: cap,
      settings: settings
    };
  }

  function computeTargetCameraSize(info, preset) {
    if (!info || !info.rawMaxLong || !info.rawMaxShort) return null;
    var useMax = !preset.maxLong || preset.maxLong <= 0;
    var targetLong = useMax ? info.rawMaxLong : Math.min(info.rawMaxLong, preset.maxLong);
    // Keep exact native sensor aspect ratio (e.g. 4:3 or 3:4), never force 16:9
    var scale = targetLong / info.rawMaxLong;
    var targetShort = Math.max(2, Math.round((info.rawMaxShort * scale) / 2) * 2);
    targetLong = Math.max(2, Math.round(targetLong / 2) * 2);
    var width = info.isPortrait ? targetShort : targetLong;
    var height = info.isPortrait ? targetLong : targetShort;
    return {
      width: width,
      height: height,
      aspectRatio: width / height
    };
  }

  async function applyNativeSensorConstraints(track, preset) {
    if (!track) return null;
    var info = extractSensorMetrics(track);
    cameraSensorInfo = info;

    // Reset hardware zoom to widest non-distorted view if the camera exposes zoom capability
    if (info.cap && info.cap.zoom && typeof info.cap.zoom.min === "number" && typeof track.applyConstraints === "function") {
      var zMin = info.cap.zoom.min;
      var zMax = typeof info.cap.zoom.max === "number" ? info.cap.zoom.max : zMin;
      var curZ = typeof info.settings.zoom === "number" ? info.settings.zoom : null;
      var targetZ = (zMin <= 1 && zMax >= 1) ? 1 : zMin;
      if (curZ !== null && curZ > targetZ + 0.01) {
        try {
          await track.applyConstraints({ advanced: [{ zoom: targetZ }] });
        } catch (error) {}
      }
    }

    var target = computeTargetCameraSize(info, preset);
    if (target && info.hasCapSize && typeof track.applyConstraints === "function") {
      var fpsConstraint = { ideal: preset.fps, max: preset.fps };
      var applied = false;
      try {
        await track.applyConstraints({
          width: { ideal: target.width },
          height: { ideal: target.height },
          aspectRatio: { ideal: target.aspectRatio },
          frameRate: fpsConstraint
        });
        applied = true;
      } catch (error) {}
      if (!applied) {
        try {
          await track.applyConstraints({
            width: { ideal: target.width },
            height: { ideal: target.height },
            frameRate: { ideal: preset.fps }
          });
        } catch (error) {}
      }
      // Refresh sensor metrics after constraint negotiation
      var updated = extractSensorMetrics(track);
      updated.maxW = info.maxW;
      updated.maxH = info.maxH;
      updated.rawMaxLong = info.rawMaxLong;
      updated.rawMaxShort = info.rawMaxShort;
      if (updated.settings.width > 0 && updated.settings.height > 0) {
        updated.ratio = updated.settings.width / updated.settings.height;
      }
      cameraSensorInfo = updated;
    }
    return cameraSensorInfo;
  }

  async function enableCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Trình duyệt này chưa hỗ trợ camera. Hãy mở bằng Chrome, Edge hoặc Safari mới.");
      return;
    }
    try {
      if (cameraStream) cameraStream.getTracks().forEach(function (track) { track.stop(); });
      cameraSensorInfo = null;
      var q = getQualityPreset();
      // Step 1: Request camera WITHOUT forcing 16:9 width/height/aspectRatio so the sensor opens natively
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          frameRate: { ideal: q.fps, max: q.fps }
        },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      var activeStream = cameraStream;
      var videoTracks = activeStream.getVideoTracks();
      videoTracks.forEach(function (track) {
        track.addEventListener("ended", function () {
          if (cameraStream !== activeStream) return;
          cameraStream = null;
          cameraSensorInfo = null;
          ui.camera.srcObject = null;
          setCameraPreview(false);
          updateCameraCropMeta();
          showToast("Camera đã bị ngắt kết nối. Bấm Bật camera để tiếp tục.", 4000);
        });
      });

      // Step 2: Inspect real sensor capabilities and negotiate largest uncropped size at native ratio
      if (videoTracks.length) {
        await applyNativeSensorConstraints(videoTracks[0], q);
      }

      if (cameraStream !== activeStream) return;
      ui.camera._lastLayoutKey = "";
      ui.camera.srcObject = activeStream;
      await ui.camera.play();
      setCameraPreview(true);
      resizeStage();
      // Re-sync once mobile drivers finish reporting post-constraint videoWidth/videoHeight
      window.setTimeout(function () {
        if (cameraStream === activeStream) resizeStage();
      }, 260);
      var dimText = (ui.camera.videoWidth > 0 && ui.camera.videoHeight > 0)
        ? (" · " + ui.camera.videoWidth + "×" + ui.camera.videoHeight + " (" + describeRatio(ui.camera.videoWidth / ui.camera.videoHeight) + ")")
        : "";
      showToast((facingMode === "user" ? "Camera trước sẵn sàng" : "Camera sau sẵn sàng") + dimText + ".");
    } catch (error) {
      setCameraPreview(false);
      var message = error && error.name === "NotAllowedError"
        ? "Bạn hãy cho phép trang web dùng camera và micro trong cài đặt trình duyệt."
        : "Không thể bật camera. Hãy kiểm tra quyền truy cập hoặc đóng ứng dụng khác đang dùng camera.";
      showToast(message, 4600);
    }
  }

  function getRecordingMime() {
    if (!window.MediaRecorder) return "";
    var candidates = [
      "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4",
      "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"
    ];
    for (var i = 0; i < candidates.length; i += 1) {
      if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
    }
    return "";
  }

  function updateTimeline() {
    var duration = totalDuration();
    ui.timelineCard.hidden = clips.length === 0 || !!recorder;
    ui.exportButton.disabled = clips.length === 0 || !!recorder || exportRunning;
    if (ui.replayButton) ui.replayButton.disabled = clips.length === 0 || !!recorder || exportRunning;
    if (ui.replayBack) ui.replayBack.disabled = clips.length === 0 || !!recorder || exportRunning;
    if (ui.replayFromStart) ui.replayFromStart.disabled = clips.length === 0 || !!recorder || exportRunning;
    if (ui.deleteLastClip) ui.deleteLastClip.disabled = clips.length === 0 || !!recorder || exportRunning;
    if (clips.length > 0) {
      ui.clipCount.textContent = clips.length + (clips.length === 1 ? " lượt quay" : " lượt quay") + " · " + formatTime(duration);
      ui.timelineSlider.max = String(Math.max(duration, 0.05));
      ui.timelineSlider.step = "0.05";
      ui.timelineEnd.textContent = formatTime(duration);
      if (selectedTime === null) selectedTime = duration;
      selectedTime = Math.min(duration, Math.max(0, selectedTime));
      ui.timelineSlider.value = String(selectedTime);
      ui.timelineTime.textContent = formatTime(selectedTime);
    } else {
      ui.clipCount.textContent = "Chưa có lượt quay";
      selectedTime = null;
      ui.recordClock.textContent = "00:00";
    }
    syncGhostOverlay();
  }

  function drawCover(ctx, video, width, height, mirrored, zoom, fitMode, skipBackground, panX, panY) {
    var sourceW = video.videoWidth || width;
    var sourceH = video.videoHeight || height;
    if (!sourceW || !sourceH) return;
    var mode = fitMode === "cover" ? "cover" : "contain";
    var rect = computeFrameRect(sourceW, sourceH, width, height, zoom || 1, mode, panX || 0, panY || 0);
    ctx.save();
    if (!skipBackground && (mode === "contain" || (zoom || 1) < 1)) {
      ctx.fillStyle = "#12161f";
      ctx.fillRect(0, 0, width, height);
    }
    if (mirrored) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      var mirroredX = width - rect.x - rect.width;
      ctx.drawImage(video, mirroredX, rect.y, rect.width, rect.height);
    } else {
      ctx.drawImage(video, rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();
  }

  function waitForVideo(video) {
    if (video.readyState >= 1) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var timer = window.setTimeout(function () { cleanup(); reject(new Error("Không đọc được video.")); }, 12000);
      function done() { cleanup(); resolve(); }
      function failed() { cleanup(); reject(new Error("Không đọc được video.")); }
      function cleanup() {
        window.clearTimeout(timer);
        video.removeEventListener("loadedmetadata", done);
        video.removeEventListener("error", failed);
      }
      video.addEventListener("loadedmetadata", done, { once: true });
      video.addEventListener("error", failed, { once: true });
      video.load();
    });
  }

  function seekVideo(video, time) {
    var hasFiniteDuration = Number.isFinite(video.duration) && video.duration > 0;
    var destination = hasFiniteDuration
      ? Math.max(0, Math.min(time, Math.max(0, video.duration - 0.04)))
      : Math.max(0, time);
    if (Math.abs(video.currentTime - destination) < 0.025) return Promise.resolve();
    return new Promise(function (resolve) {
      var timer = window.setTimeout(finish, 2400);
      function finish() {
        window.clearTimeout(timer);
        video.removeEventListener("seeked", finish);
        resolve();
      }
      video.addEventListener("seeked", finish, { once: true });
      video.currentTime = destination;
    });
  }

  function locateClip(time) {
    var cursor = 0;
    for (var i = 0; i < clips.length; i += 1) {
      var length = clips[i].end - clips[i].start;
      if (time < cursor + length || i === clips.length - 1) {
        return { clip: clips[i], clipIndex: i, sourceTime: clips[i].start + Math.max(0, Math.min(length, time - cursor)) };
      }
      cursor += length;
    }
    return null;
  }

  async function makeGhost(time, requestId) {
    var location = locateClip(time);
    if (!location) return "";
    var video = document.createElement("video");
    var url = URL.createObjectURL(location.clip.blob);
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    try {
      await waitForVideo(video);
      if (requestId !== ghostRequest) return "";
      var maxSource = Number.isFinite(video.duration) && video.duration > 0
        ? Math.max(0, video.duration - 0.06)
        : Math.max(0, location.clip.end - 0.05);
      var sourceTime = Math.max(0, Math.min(location.sourceTime, maxSource));
      await seekVideo(video, sourceTime);
      if (requestId !== ghostRequest) return "";
      var ratio = getEffectiveRatio();
      var width = ratio >= 1 ? 640 : 480;
      var height = Math.max(2, Math.round(width / ratio));
      var canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      var context = canvas.getContext("2d");
      drawCover(
        context, video, width, height,
        !!location.clip.mirrored,
        location.clip.zoom || 1,
        location.clip.fitMode || currentFitMode(),
        false,
        location.clip.panX || 0,
        location.clip.panY || 0
      );
      return canvas.toDataURL("image/jpeg", 0.8);
    } finally {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    }
  }

  function ghostKeepOnRecord() {
    return !ui.ghostKeepRecording || ui.ghostKeepRecording.checked;
  }

  function applyGhostAppearance() {
    var blur = ui.ghostBlur ? (Number(ui.ghostBlur.value) || 0) : 0;
    blur = Math.max(0, Math.min(20, blur));
    ui.ghostFrame.style.opacity = String(Number(ui.ghostOpacity.value) / 100);
    ui.ghostFrame.style.filter = blur > 0 ? "blur(" + blur + "px)" : "none";
    // Slight overscale so blurred edges stay flush instead of showing a faint halo border
    ui.ghostFrame.style.transform = blur > 0 ? "scale(" + (1 + blur * 0.006).toFixed(4) + ")" : "none";
    ui.ghostOpacityOutput.textContent = ui.ghostOpacity.value + "%";
    if (ui.ghostBlurOutput) ui.ghostBlurOutput.textContent = blur + " px";
  }

  function canDisplayGhost() {
    if (!cameraStream) return false;
    if (!ui.ghostFrame.getAttribute("src")) return false;
    if (ghostManualOff) return false;
    if (recorder && !ghostKeepOnRecord()) return false;
    return true;
  }

  function syncGhostOverlay(options) {
    var opts = options || {};
    var show = canDisplayGhost();
    ui.ghostFrame.hidden = !show;
    ui.ghostLabel.hidden = !show;
    ui.viewfinder.classList.toggle("is-ghost-peeking", !!(ghostPeekActive && show));
    var switchOn = !ghostManualOff;
    if (ui.ghostSwitch) {
      ui.ghostSwitch.setAttribute("aria-checked", switchOn ? "true" : "false");
      ui.ghostSwitch.classList.toggle("is-on", switchOn);
    }
    if (ui.ghostToggleStage) {
      ui.ghostToggleStage.classList.toggle("is-active", show);
      ui.ghostToggleStage.setAttribute("aria-pressed", show ? "true" : "false");
    }
    if (ui.ghostPeekButton) ui.ghostPeekButton.hidden = !show;
    if (ui.ghostFlipRow) ui.ghostFlipRow.hidden = !(ghostSourceMode === "image" && ghostCustomImage);
    if (ui.ghostFromVideo) ui.ghostFromVideo.disabled = clips.length === 0;
    if (ui.ghostLabelText) {
      if (ghostSourceMode === "image") ui.ghostLabelText.textContent = "BÓNG MỜ · ẢNH MẪU";
      else if (recorder) ui.ghostLabelText.textContent = "BÓNG MỜ · MÀN HÌNH";
      else ui.ghostLabelText.textContent = "BÓNG MỜ CĂN HÌNH";
    }
    if (ui.ghostSourceStatus) {
      var hasImage = !!(ui.ghostFrame.getAttribute("src") || ghostCacheUrl);
      if (ghostSourceMode === "image" && ghostCustomImage) {
        ui.ghostSourceStatus.textContent = "Nguồn: ảnh mẫu tải lên" + (ghostManualOff ? " (đang tắt)" : "");
      } else if (hasImage) {
        ui.ghostSourceStatus.textContent = "Nguồn: video đã quay tại " + formatTime(ghostLastTime) + (ghostManualOff ? " (đang tắt)" : "");
      } else {
        ui.ghostSourceStatus.textContent = "Chưa có bóng mờ — lấy khung từ video đã quay hoặc chọn ảnh mẫu.";
      }
    }
    if (opts.updateHint && !recorder) {
      if (show) ui.stageHint.textContent = "Căn tư thế theo bóng mờ";
      else if (!replayRunning) ui.stageHint.textContent = "Đặt điện thoại ngang tầm mắt";
    }
  }

  function currentGhostVideoTime() {
    if (recorder && recordingCut !== null) return Math.max(0, recordingCut - 0.06);
    if (selectedTime !== null) return Math.max(0, selectedTime - 0.06);
    return Math.max(0, totalDuration() - 0.06);
  }

  async function updateGhost(time, options) {
    var opts = options || {};
    ghostLastTime = Math.max(0, Number(time) || 0);
    if (!clips.length) {
      syncGhostOverlay(opts);
      return;
    }
    if (ghostSourceMode === "image" && ghostCustomImage && !opts.force) {
      syncGhostOverlay(opts);
      return;
    }
    if (ghostManualOff && !opts.forceCache) {
      syncGhostOverlay(opts);
      return;
    }
    var request = ++ghostRequest;
    if (!opts.silent) ui.stageHint.textContent = "Đang lấy bóng mờ từ video…";
    try {
      var dataUrl = await makeGhost(ghostLastTime, request);
      if (request !== ghostRequest) return;
      if (dataUrl) {
        ghostCacheUrl = dataUrl;
        ghostSourceMode = "video";
        ghostCustomImage = null;
        ui.ghostFrame.src = dataUrl;
        applyGhostAppearance();
        syncGhostOverlay({ updateHint: !opts.silent });
      } else {
        syncGhostOverlay({ updateHint: !opts.silent });
      }
    } catch (error) {
      if (request === ghostRequest) {
        syncGhostOverlay({ updateHint: true });
        if (!opts.silent) showToast("Không tạo được bóng mờ ở thời điểm này. Hãy thử điểm khác hoặc chọn ảnh mẫu.");
      }
    }
  }

  function renderCustomGhostImage() {
    if (!ghostCustomImage) return;
    var ratio = getEffectiveRatio();
    var width = ratio >= 1 ? 640 : 480;
    var height = Math.max(2, Math.round(width / ratio));
    var canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext("2d");
    var sourceW = ghostCustomImage.naturalWidth || width;
    var sourceH = ghostCustomImage.naturalHeight || height;
    var rect = computeFrameRect(sourceW, sourceH, width, height, 1, "contain", 0, 0);
    var flip = !!(ui.ghostFlipImage && ui.ghostFlipImage.checked);
    ctx.fillStyle = "#12161f";
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    if (flip) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(ghostCustomImage, width - rect.x - rect.width, rect.y, rect.width, rect.height);
    } else {
      ctx.drawImage(ghostCustomImage, rect.x, rect.y, rect.width, rect.height);
    }
    ctx.restore();
    ghostCacheUrl = canvas.toDataURL("image/jpeg", 0.86);
    ghostSourceMode = "image";
    ui.ghostFrame.src = ghostCacheUrl;
    applyGhostAppearance();
  }

  function loadCustomGhostImage(file) {
    if (!file) return;
    if (file.type && file.type.indexOf("image/") !== 0) {
      showToast("Vui lòng chọn tệp hình ảnh (JPG, PNG…).");
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { showToast("Không đọc được ảnh mẫu này."); };
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        ghostCustomImage = img;
        ghostSourceMode = "image";
        ghostManualOff = false;
        ghostPeekActive = false;
        ghostRequest += 1;
        renderCustomGhostImage();
        syncGhostOverlay({ updateHint: true });
        if (cameraStream) showToast("Đã phủ ảnh mẫu lên camera để bạn căn bóng mờ.", 2600);
        else showToast("Đã lưu ảnh mẫu. Hãy bấm 'Bật camera' để căn bóng mờ.", 3200);
      };
      img.onerror = function () { showToast("Định dạng ảnh này trình duyệt chưa đọc được."); };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  }

  function setGhostEnabled(on) {
    if (on) {
      ghostManualOff = false;
      ghostPeekActive = false;
      if (!cameraStream) {
        syncGhostOverlay({ updateHint: true });
        showToast("Hãy bật camera để căn bóng mờ trực tiếp với hình thật.", 3200);
      } else if (ghostSourceMode === "image" && ghostCustomImage) {
        renderCustomGhostImage();
        syncGhostOverlay({ updateHint: true });
      } else if (ghostCacheUrl) {
        if (ui.ghostFrame.getAttribute("src") !== ghostCacheUrl) ui.ghostFrame.src = ghostCacheUrl;
        syncGhostOverlay({ updateHint: true });
        if (clips.length) updateGhost(currentGhostVideoTime(), { silent: true });
      } else if (clips.length) {
        updateGhost(currentGhostVideoTime(), { updateHint: true });
      } else {
        syncGhostOverlay({ updateHint: true });
        showToast("Quay một đoạn rồi kéo timeline chọn điểm nối, hoặc bấm 'Chọn ảnh mẫu từ máy'.", 3600);
      }
    } else {
      ghostManualOff = true;
      ghostPeekActive = false;
      window.clearTimeout(ghostScrubTimer);
      ghostRequest += 1;
      syncGhostOverlay({ updateHint: true });
    }
    scheduleSavePreferences();
  }

  function toggleGhostFromUi() {
    if (ui.ghostFrame.hidden) setGhostEnabled(true);
    else setGhostEnabled(false);
  }

  function refreshGhostForLayoutChange() {
    if (ghostSourceMode === "image" && ghostCustomImage) {
      renderCustomGhostImage();
      syncGhostOverlay();
    } else if (!ghostManualOff && clips.length) {
      updateGhost(currentGhostVideoTime(), { silent: true });
    } else {
      syncGhostOverlay();
    }
  }

  function clearVideoGhostCache() {
    if (ghostSourceMode !== "video") return;
    ghostCacheUrl = "";
    ui.ghostFrame.removeAttribute("src");
    ui.ghostFrame.hidden = true;
    ui.ghostLabel.hidden = true;
    syncGhostOverlay();
  }

  function hideGhost() {
    ghostRequest += 1;
    window.clearTimeout(ghostScrubTimer);
    ui.ghostFrame.hidden = true;
    ui.ghostLabel.hidden = true;
    ui.viewfinder.classList.remove("is-ghost-peeking");
    if (!replayRunning) ui.stageHint.textContent = "Đặt điện thoại ngang tầm mắt";
  }

  function syncReplayButton() {
    if (!ui.replayButton) return;
    ui.replayButton.classList.toggle("is-playing", replayRunning);
    ui.replayButton.setAttribute("aria-pressed", replayRunning ? "true" : "false");
    ui.replayText.textContent = replayRunning ? "Tạm dừng" : "Phát lại";
  }

  function revokeReplayUrls() {
    replayUrls.forEach(function (url) {
      if (url) URL.revokeObjectURL(url);
    });
    replayUrls = [];
  }

  function clipStartOffset(index) {
    var offset = 0;
    for (var i = 0; i < index; i += 1) {
      offset += Math.max(0, clips[i].end - clips[i].start);
    }
    return offset;
  }

  function resetVideoElement(video) {
    if (!video) return;
    try { video.pause(); } catch (error) {}
    video.onended = null;
    video._lastLayoutKey = "";
    video.hidden = true;
    video.style.opacity = "0";
    video.style.zIndex = "2";
    video.removeAttribute("src");
    try { video.load(); } catch (error) {}
  }

  function stopReplay(options) {
    var opts = options || {};
    var wasRunning = replayRunning;
    replaySessionId += 1;
    replayRunning = false;
    replayClipIndex = -1;
    replayPreloadedIndex = -1;
    replayTransition = null;
    if (replayFrame) {
      cancelAnimationFrame(replayFrame);
      replayFrame = null;
    }
    resetVideoElement(ui.replayVideo);
    resetVideoElement(ui.replayVideoAlt);
    replayActiveEl = null;
    replayStandbyEl = null;
    revokeReplayUrls();
    ui.viewfinder.classList.remove("is-replaying");
    if (ui.replayLabel) ui.replayLabel.hidden = true;
    syncReplayButton();
    syncWakeLock();
    if (wasRunning && opts.showGhost !== false && clips.length && selectedTime !== null && !ghostManualOff) {
      updateGhost(Math.max(0, selectedTime - 0.05), { silent: true });
    } else if (!clips.length) {
      clearVideoGhostCache();
      if (opts.hideHint || ghostSourceMode !== "image") ui.stageHint.textContent = "Đặt điện thoại ngang tầm mắt";
    } else {
      syncGhostOverlay();
      if (opts.hideHint) ui.stageHint.textContent = ui.ghostFrame.hidden ? "Đặt điện thoại ngang tầm mắt" : "Căn tư thế theo bóng mờ";
    }
  }

  function getReplayUrl(clipIndex) {
    if (!clips[clipIndex]) return "";
    if (!replayUrls[clipIndex]) replayUrls[clipIndex] = URL.createObjectURL(clips[clipIndex].blob);
    return replayUrls[clipIndex];
  }

  function applyClipTransform(video, clip) {
    if (!video || !clip) return;
    var cw = ui.viewfinder.clientWidth || 0;
    var ch = ui.viewfinder.clientHeight || 0;
    var sw = video.videoWidth || 0;
    var sh = video.videoHeight || 0;
    var mode = (clip.fitMode || currentFitMode()) === "cover" ? "cover" : "contain";
    applyVideoStyle(video, cw, ch, sw, sh, !!clip.mirrored, clip.zoom || 1, mode, clip.panX || 0, clip.panY || 0);
  }

  async function preloadNextReplayClip(nextIndex, sessionId) {
    if (sessionId !== replaySessionId || !clips[nextIndex] || !replayStandbyEl) return;
    if (replayPreloadedIndex === nextIndex) return;
    replayPreloadedIndex = nextIndex;
    var nextClip = clips[nextIndex];
    var video = replayStandbyEl;
    video.onended = null;
    video.hidden = false;
    video.style.opacity = "0";
    video.style.zIndex = "2";
    video.muted = false;
    safeSetVolume(video, 0);
    applyClipTransform(video, nextClip);
    video.src = getReplayUrl(nextIndex);
    try {
      await waitForVideo(video);
      if (sessionId !== replaySessionId || replayPreloadedIndex !== nextIndex) return;
      applyClipTransform(video, nextClip);
      if (nextClip.start > 0.02) await seekVideo(video, nextClip.start);
    } catch (error) {
      if (sessionId === replaySessionId && replayPreloadedIndex === nextIndex) replayPreloadedIndex = -1;
    }
  }

  function finishReplayTransition(sessionId) {
    if (!replayTransition || sessionId !== replaySessionId) return;
    var done = replayTransition;
    replayTransition = null;
    try { done.fromEl.pause(); } catch (error) {}
    done.fromEl.onended = null;
    done.fromEl.style.opacity = "0";
    done.fromEl.style.zIndex = "2";
    done.toEl.style.opacity = "1";
    done.toEl.style.zIndex = "3";
    safeSetVolume(done.toEl, 1);
    safeSetVolume(done.fromEl, 0);
    replayActiveEl = done.toEl;
    replayStandbyEl = done.fromEl;
    replayClipIndex = done.nextIndex;
    replayClipOffset = clipStartOffset(done.nextIndex);
    replayPreloadedIndex = -1;
    bindReplayEnded(replayActiveEl, done.nextIndex, sessionId);
    if (done.nextIndex + 1 < clips.length) preloadNextReplayClip(done.nextIndex + 1, sessionId);
  }

  function bindReplayEnded(video, clipIndex, sessionId) {
    video.onended = function () {
      if (sessionId !== replaySessionId || !replayRunning) return;
      if (replayTransition && replayTransition.fromEl === video) {
        finishReplayTransition(sessionId);
        return;
      }
      if (clipIndex + 1 < clips.length && !replayTransition) {
        beginReplayTransition(clipIndex, sessionId);
      } else if (clipIndex + 1 >= clips.length) {
        selectedTime = totalDuration();
        ui.timelineSlider.value = String(selectedTime);
        ui.timelineTime.textContent = formatTime(selectedTime);
        stopReplay({ showGhost: true });
      }
    };
  }

  async function beginReplayTransition(fromIndex, sessionId) {
    var nextIndex = fromIndex + 1;
    if (sessionId !== replaySessionId || !replayRunning || replayTransition || !clips[nextIndex]) return;
    var fromEl = replayActiveEl;
    var toEl = replayStandbyEl;
    var fromClip = clips[fromIndex];
    var nextClip = clips[nextIndex];
    var preset = getTransitionPreset();
    var fromLen = Math.max(0.1, fromClip.end - fromClip.start);
    var nextLen = Math.max(0.1, nextClip.end - nextClip.start);
    var videoFade = Math.min(preset.video, fromLen * 0.35, nextLen * 0.35);
    var audioFade = Math.min(preset.audio, fromLen * 0.35, nextLen * 0.35);
    var totalFade = Math.max(videoFade, audioFade);

    replayTransition = {
      fromEl: fromEl,
      toEl: toEl,
      nextIndex: nextIndex,
      startAt: 0,
      videoFadeMs: videoFade * 1000,
      audioFadeMs: audioFade * 1000,
      totalFadeMs: totalFade * 1000
    };

    if (replayPreloadedIndex !== nextIndex) {
      await preloadNextReplayClip(nextIndex, sessionId);
      if (sessionId !== replaySessionId || !replayTransition) return;
    }

    toEl.hidden = false;
    toEl.style.zIndex = "3";
    fromEl.style.zIndex = "2";
    safeSetVolume(toEl, 0);
    toEl.style.opacity = videoFade > 0.01 ? "0" : "1";

    try {
      await toEl.play();
    } catch (error) {
      if (sessionId !== replaySessionId) return;
      replayTransition = null;
      stopReplay({ showGhost: true });
      showToast("Không thể chuyển sang lượt quay tiếp theo.", 3600);
      return;
    }
    if (sessionId !== replaySessionId || !replayTransition) return;
    replayTransition.startAt = performance.now();
    if (totalFade <= 0.015) finishReplayTransition(sessionId);
  }

  async function playClipAt(clipIndex, sourceTime, sessionId) {
    if (sessionId !== replaySessionId || !clips[clipIndex]) return;
    var clip = clips[clipIndex];
    replayActiveEl = ui.replayVideo;
    replayStandbyEl = ui.replayVideoAlt || ui.replayVideo;
    replayClipIndex = clipIndex;
    replayClipOffset = clipStartOffset(clipIndex);
    replayPreloadedIndex = -1;
    applyClipTransform(replayActiveEl, clip);
    replayActiveEl.muted = false;
    safeSetVolume(replayActiveEl, 1);
    replayActiveEl.hidden = false;
    replayActiveEl.style.opacity = "1";
    replayActiveEl.style.zIndex = "3";
    replayActiveEl.src = getReplayUrl(clipIndex);
    try {
      await waitForVideo(replayActiveEl);
      if (sessionId !== replaySessionId) return;
      applyClipTransform(replayActiveEl, clip);
      if (sourceTime > 0.02) await seekVideo(replayActiveEl, sourceTime);
      if (sessionId !== replaySessionId) return;
      bindReplayEnded(replayActiveEl, clipIndex, sessionId);
      await replayActiveEl.play();
      if (sessionId !== replaySessionId) return;
      if (clipIndex + 1 < clips.length) preloadNextReplayClip(clipIndex + 1, sessionId);
      tickReplay(sessionId);
    } catch (error) {
      if (sessionId !== replaySessionId) return;
      stopReplay({ showGhost: true });
      showToast("Không thể phát lại lượt quay này. Hãy thử lại.", 3800);
    }
  }

  function tickReplay(sessionId) {
    if (!replayRunning || sessionId !== replaySessionId) return;
    if (replayTransition && replayTransition.startAt > 0) {
      var elapsed = performance.now() - replayTransition.startAt;
      var audioPhase = replayTransition.audioFadeMs > 0
        ? Math.max(0, Math.min(1, elapsed / replayTransition.audioFadeMs))
        : 1;
      var videoPhase = replayTransition.videoFadeMs > 0
        ? smoothstep(elapsed / replayTransition.videoFadeMs)
        : 1;
      safeSetVolume(replayTransition.fromEl, Math.cos(audioPhase * Math.PI * 0.5));
      safeSetVolume(replayTransition.toEl, Math.sin(audioPhase * Math.PI * 0.5));
      replayTransition.toEl.style.opacity = String(videoPhase);
      if (elapsed >= replayTransition.totalFadeMs) finishReplayTransition(sessionId);
    }
    var activeClip = clips[replayClipIndex];
    var activeEl = replayActiveEl;
    if (!activeClip || !activeEl) {
      stopReplay({ showGhost: true });
      return;
    }
    applyClipTransform(activeEl, activeClip);
    var nowMs = performance.now();
    var duration = totalDuration();
    var current = Math.max(activeClip.start, activeEl.currentTime || activeClip.start);
    var timelinePos = Math.min(duration, replayClipOffset + (current - activeClip.start));
    selectedTime = timelinePos;
    if (nowMs - lastReplaySliderUpdate >= 70 || replayTransition) {
      lastReplaySliderUpdate = nowMs;
      ui.timelineSlider.value = String(timelinePos);
    }
    var formatted = formatTime(timelinePos);
    if (formatted !== lastReplayClockText) {
      lastReplayClockText = formatted;
      ui.timelineTime.textContent = formatted;
    }
    if (!replayTransition && replayClipIndex + 1 < clips.length) {
      var preset = getTransitionPreset();
      var nextClip = clips[replayClipIndex + 1];
      var fromLen = Math.max(0.1, activeClip.end - activeClip.start);
      var nextLen = Math.max(0.1, nextClip.end - nextClip.start);
      var lead = Math.max(
        Math.min(preset.video, fromLen * 0.35, nextLen * 0.35),
        Math.min(preset.audio, fromLen * 0.35, nextLen * 0.35)
      );
      if (current >= activeClip.end - Math.max(0.05, lead)) {
        beginReplayTransition(replayClipIndex, sessionId);
      }
    } else if (!replayTransition && current >= activeClip.end - 0.03) {
      selectedTime = duration;
      ui.timelineSlider.value = String(duration);
      ui.timelineTime.textContent = formatTime(duration);
      stopReplay({ showGhost: true });
      return;
    }
    replayFrame = requestAnimationFrame(function () { tickReplay(sessionId); });
  }

  async function startReplayFrom(startTime) {
    if (exportRunning || recorder) return;
    if (!clips.length) {
      showToast("Chưa có lượt quay nào để phát lại.");
      return;
    }
    var duration = totalDuration();
    var target = Math.max(0, Math.min(duration, Number(startTime) || 0));
    var location = locateClip(target);
    if (!location) return;
    stopReplay({ showGhost: false, hideHint: true });
    replayRunning = true;
    var sessionId = replaySessionId;
    selectedTime = target;
    ui.timelineSlider.value = String(target);
    ui.timelineTime.textContent = formatTime(target);
    hideGhost();
    ui.viewfinder.classList.add("is-replaying");
    ui.replayVideo.hidden = false;
    if (ui.replayLabel) ui.replayLabel.hidden = false;
    ui.stageHint.textContent = "Đang phát lại · tạm dừng tại chỗ muốn quay lại";
    syncReplayButton();
    syncWakeLock();
    lastReplayClockText = "";
    lastReplaySliderUpdate = 0;
    await playClipAt(location.clipIndex, location.sourceTime, sessionId);
  }

  function toggleReplay() {
    if (replayRunning) {
      stopReplay({ showGhost: true });
      return;
    }
    if (!clips.length) {
      showToast("Chưa có lượt quay nào để phát lại.");
      return;
    }
    var duration = totalDuration();
    var current = selectedTime === null ? 0 : selectedTime;
    var startAt = current >= duration - 0.15 ? 0 : current;
    startReplayFrom(startAt);
  }

  function trimClipsAt(time) {
    var retained = [];
    var cursor = 0;
    for (var i = 0; i < clips.length; i += 1) {
      var clip = clips[i];
      var length = clip.end - clip.start;
      var remaining = time - cursor;
      if (remaining <= 0) break;
      if (remaining >= length) {
        retained.push({ blob: clip.blob, start: clip.start, end: clip.end, mime: clip.mime, mirrored: clip.mirrored, zoom: clip.zoom, fitMode: clip.fitMode, panX: clip.panX, panY: clip.panY, targetRatio: clip.targetRatio });
      } else {
        retained.push({ blob: clip.blob, start: clip.start, end: clip.start + remaining, mime: clip.mime, mirrored: clip.mirrored, zoom: clip.zoom, fitMode: clip.fitMode, panX: clip.panX, panY: clip.panY, targetRatio: clip.targetRatio });
        break;
      }
      cursor += length;
    }
    clips = retained;
  }

  function startTimer() {
    recordingStartedAt = performance.now();
    lastRecordClockText = "00:00";
    ui.recordClock.textContent = "00:00";
    recordTimer = window.setInterval(function () {
      var text = formatTime((performance.now() - recordingStartedAt) / 1000);
      if (text !== lastRecordClockText) {
        lastRecordClockText = text;
        ui.recordClock.textContent = text;
      }
    }, 250);
  }

  function stopTimer() {
    window.clearInterval(recordTimer);
    recordTimer = null;
  }

  function startRecording() {
    if (!cameraStream) {
      showToast("Bật camera trước khi bắt đầu quay.");
      return false;
    }
    if (!window.MediaRecorder) {
      showToast("Trình duyệt này chưa hỗ trợ quay video. Hãy dùng Chrome, Edge hoặc Safari mới.");
      return false;
    }
    var mime = getRecordingMime();
    if (!mime) {
      showToast("Trình duyệt chưa hỗ trợ định dạng video ghi hình.");
      return false;
    }
    stopReplay({ showGhost: false, hideHint: true });
    recordingCut = selectedTime !== null && clips.length ? selectedTime : null;
    selectedTime = null;
    if (!ghostManualOff && cameraStream) {
      if (ghostSourceMode === "image" && ghostCustomImage) {
        renderCustomGhostImage();
      } else if (recordingCut !== null && clips.length) {
        // Keep the frame right before the cut on screen so posture stays aligned while re-shooting
        updateGhost(Math.max(0, recordingCut - 0.06), { silent: true, force: true });
      } else if (!ui.ghostFrame.getAttribute("src") && clips.length) {
        updateGhost(currentGhostVideoTime(), { silent: true });
      }
    } else {
      hideGhost();
    }
    recordingChunks = [];
    try {
      var recQuality = getQualityPreset();
      recorder = new MediaRecorder(cameraStream, { mimeType: mime, videoBitsPerSecond: recQuality.recBps, audioBitsPerSecond: 128000 });
    } catch (error) {
      recorder = new MediaRecorder(cameraStream);
      mime = recorder.mimeType || mime;
    }
    var thisRecorder = recorder;
    var recordingMirrored = facingMode === "user";
    var recordingZoom = 1 + (Number(ui.cameraZoom.value) || 0) / 100;
    var recordingFitMode = currentFitMode();
    var recordingPan = getPanValues();
    var recordingRatio = getEffectiveRatio();
    thisRecorder.ondataavailable = function (event) {
      if (event.data && event.data.size > 0) recordingChunks.push(event.data);
    };
    thisRecorder.onstop = function () {
      var elapsed = Math.max(0, (performance.now() - recordingStartedAt) / 1000);
      var cutTime = recordingCut;
      var blob = new Blob(recordingChunks, { type: thisRecorder.mimeType || mime });
      var savedClip = blob.size > 0 && elapsed > 0.12;
      if (savedClip) {
        if (cutTime !== null && clips.length) trimClipsAt(cutTime);
        clips.push({
          blob: blob, start: 0, end: elapsed, mime: blob.type,
          mirrored: recordingMirrored, zoom: recordingZoom, fitMode: recordingFitMode,
          panX: recordingPan.x, panY: recordingPan.y, targetRatio: recordingRatio
        });
      }
      recordingCut = null;
      recordingChunks = [];
      recorder = null;
      stopTimer();
      combinedMode = false;
      syncCombinedButton();
      ui.recordButton.classList.remove("is-recording");
      ui.recordText.textContent = "Ghi hình";
      ui.recordCaption.textContent = scrollRunning ? "Chữ vẫn đang chạy" : "Không tự chạy chữ";
      updateTimeline();
      syncWakeLock();
      if (clips.length) {
        var end = totalDuration();
        selectedTime = savedClip || cutTime === null ? end : Math.min(cutTime, end);
        ui.timelineSlider.value = String(selectedTime);
        ui.timelineTime.textContent = formatTime(selectedTime);
        if (ghostSourceMode === "image" && ghostCustomImage) syncGhostOverlay();
        else updateGhost(Math.max(0, selectedTime - 0.06), { silent: true });
      } else {
        clearVideoGhostCache();
      }
      if (!savedClip) showToast("Lượt quay quá ngắn nên chưa được lưu.");
    };
    thisRecorder.start(350);
    ui.recordButton.classList.add("is-recording");
    ui.recordText.textContent = "Dừng quay";
    ui.recordCaption.textContent = combinedMode ? "Đang quay & chạy chữ" : "Đang quay";
    ui.timelineCard.hidden = true;
    startTimer();
    updateTimeline();
    syncWakeLock();
    return true;
  }

  function stopRecording() {
    return new Promise(function (resolve) {
      if (!recorder || recorder.state === "inactive") { resolve(); return; }
      var thisRecorder = recorder;
      var previous = thisRecorder.onstop;
      thisRecorder.onstop = function (event) {
        previous.call(thisRecorder, event);
        resolve();
      };
      try { thisRecorder.requestData(); } catch (error) {}
      thisRecorder.stop();
    });
  }

  async function toggleRecording() {
    if (exportRunning) return;
    if (recorder) {
      combinedMode = false;
      syncCombinedButton();
      await stopRecording();
      return;
    }
    combinedMode = false;
    syncCombinedButton();
    startRecording();
  }

  function outputSize() {
    var ratio = getEffectiveRatio();
    var q = getQualityPreset();
    var maxEdge = q.outLong || 1280;
    var width;
    var height;
    if (ratio >= 1) {
      width = maxEdge;
      height = width / ratio;
    } else {
      height = maxEdge;
      width = height * ratio;
    }
    return {
      width: Math.max(2, Math.round(width / 2) * 2),
      height: Math.max(2, Math.round(height / 2) * 2)
    };
  }

  function getExportMime() {
    if (!window.MediaRecorder) return "";
    var choices = ["video/mp4", "video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
    for (var i = 0; i < choices.length; i += 1) {
      if (MediaRecorder.isTypeSupported(choices[i])) return choices[i];
    }
    return "";
  }

  function waitForClipEnd(video, endTime, clipLength) {
    return new Promise(function (resolve, reject) {
      var finished = false;
      var waitFrame = null;
      var startAt = performance.now();
      function finish() {
        if (finished) return;
        finished = true;
        if (waitFrame) cancelAnimationFrame(waitFrame);
        video.removeEventListener("ended", finish);
        resolve();
      }
      function tick() {
        if (finished) return;
        if (video.currentTime >= endTime - 0.025 || video.ended) { finish(); return; }
        if (performance.now() - startAt > (clipLength + 4) * 1000) {
          finished = true;
          if (waitFrame) cancelAnimationFrame(waitFrame);
          video.removeEventListener("ended", finish);
          video.pause();
          reject(new Error("Một đoạn video bị dừng trước khi phát hết."));
          return;
        }
        waitFrame = requestAnimationFrame(tick);
      }
      video.addEventListener("ended", finish, { once: true });
      tick();
    });
  }

  async function exportTimeline() {
    if (exportRunning || recorder) return;
    if (!clips.length) {
      showToast("Quay ít nhất một lượt trước khi lưu video.");
      return;
    }
    var mime = getExportMime();
    if (!mime) {
      showToast("Trình duyệt không hỗ trợ xuất video. Hãy thử Chrome, Edge hoặc Safari mới.", 4500);
      return;
    }
    var AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("Thiết bị chưa hỗ trợ ghép âm thanh video. Hãy thử trình duyệt mới hơn.", 4500);
      return;
    }

    stopReplay({ showGhost: false, hideHint: true });
    exportRunning = true;
    syncWakeLock();
    if (cameraStream && ui.camera) {
      try { ui.camera.pause(); } catch (error) {}
    }
    document.body.classList.add("is-exporting");
    ui.exportButton.disabled = true;
    ui.exportButton.querySelector("span").textContent = "Đang ghép…";
    ui.recordButton.disabled = true;
    ui.recordCaption.textContent = "Đang ghép video";
    ui.stageHint.textContent = "Đang ghép các lượt quay…";
    ui.combinedButton.disabled = true;
    var renderClips = clips.map(function (clip) {
      return {
        blob: clip.blob, start: clip.start, end: clip.end, mime: clip.mime,
        mirrored: clip.mirrored, zoom: clip.zoom, fitMode: clip.fitMode || currentFitMode(),
        panX: clip.panX || 0, panY: clip.panY || 0
      };
    });
    var size = outputSize();
    var canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    var context = canvas.getContext("2d", { alpha: false });
    var q = getQualityPreset();
    var canvasStream = canvas.captureStream(q.fps);
    var frameIntervalMs = Math.max(28, Math.floor(1000 / q.fps) - 2);
    var audioContext = new AudioContextClass();
    var destination = audioContext.createMediaStreamDestination();
    var media = new MediaStream(canvasStream.getVideoTracks().concat(destination.stream.getAudioTracks()));
    var outputRecorder;
    var outputChunks = [];
    var videos = [];
    var gainNodes = [];
    var urls = [];
    var fadeInCurve = makeFadeCurve("in", 32);
    var fadeOutCurve = makeFadeCurve("out", 32);
    var preset = getTransitionPreset();

    function drawExport(now) {
      if (!exportRunning) return;
      if (!lastExportDrawAt || now - lastExportDrawAt >= frameIntervalMs) {
        lastExportDrawAt = now;
        context.fillStyle = "#12161f";
        context.fillRect(0, 0, canvas.width, canvas.height);
        if (exportOutgoing && exportOutgoing.video.readyState >= 2) {
          drawCover(context, exportOutgoing.video, canvas.width, canvas.height, exportOutgoing.mirrored, exportOutgoing.zoom, exportOutgoing.fitMode, true, exportOutgoing.panX, exportOutgoing.panY);
        }
        if (exportIncoming && exportIncoming.video.readyState >= 2) {
          var alpha = exportTransitionDuration > 0
            ? smoothstep((performance.now() - exportTransitionStart) / exportTransitionDuration)
            : 1;
          context.save();
          context.globalAlpha = alpha;
          drawCover(context, exportIncoming.video, canvas.width, canvas.height, exportIncoming.mirrored, exportIncoming.zoom, exportIncoming.fitMode, true, exportIncoming.panX, exportIncoming.panY);
          context.restore();
        }
      }
      exportDrawFrame = requestAnimationFrame(drawExport);
    }

    try {
      await audioContext.resume();
      for (var i = 0; i < renderClips.length; i += 1) {
        var video = document.createElement("video");
        video.preload = "auto";
        video.playsInline = true;
        video.muted = false;
        video.src = URL.createObjectURL(renderClips[i].blob);
        urls.push(video.src);
        videos.push(video);
        await waitForVideo(video);
        if (renderClips[i].start > 0.02) await seekVideo(video, renderClips[i].start);
        var source = audioContext.createMediaElementSource(video);
        var gainNode = audioContext.createGain();
        gainNode.gain.value = 0;
        source.connect(gainNode);
        gainNode.connect(destination);
        gainNodes.push(gainNode);
      }
      var exportMime = mime;
      outputRecorder = new MediaRecorder(media, { mimeType: exportMime, videoBitsPerSecond: q.expBps, audioBitsPerSecond: 128000 });
      outputRecorder.ondataavailable = function (event) { if (event.data && event.data.size) outputChunks.push(event.data); };
      var stopped = new Promise(function (resolve, reject) {
        outputRecorder.onstop = resolve;
        outputRecorder.onerror = function () { reject(new Error("Không thể tạo tệp video.")); };
      });
      outputRecorder.start(400);
      exportRunning = true;
      lastExportDrawAt = 0;
      exportOutgoing = null;
      exportIncoming = null;
      exportDrawFrame = requestAnimationFrame(drawExport);

      var activePlayerStarted = false;
      for (var j = 0; j < renderClips.length; j += 1) {
        var item = renderClips[j];
        var player = videos[j];
        var gain = gainNodes[j];
        var end = Math.min(item.end, Number.isFinite(player.duration) ? player.duration : item.end);
        var clipLen = Math.max(0.1, end - item.start);
        var currentLayer = { video: player, mirrored: !!item.mirrored, zoom: item.zoom || 1, fitMode: item.fitMode || "cover", panX: item.panX || 0, panY: item.panY || 0 };
        exportOutgoing = currentLayer;
        exportIncoming = null;
        if (!activePlayerStarted) {
          scheduleGainCurve(gain.gain, fadeInCurve, audioContext.currentTime, Math.min(0.05, clipLen * 0.25), 1);
          try { await player.play(); } catch (error) { throw new Error("Trình duyệt không phát được một lượt quay để ghép."); }
          activePlayerStarted = true;
        }

        if (j + 1 < renderClips.length) {
          var nextItem = renderClips[j + 1];
          var nextPlayer = videos[j + 1];
          var nextGain = gainNodes[j + 1];
          var nextEnd = Math.min(nextItem.end, Number.isFinite(nextPlayer.duration) ? nextPlayer.duration : nextItem.end);
          var nextLen = Math.max(0.1, nextEnd - nextItem.start);
          var videoFade = Math.min(preset.video, clipLen * 0.35, nextLen * 0.35);
          var audioFade = Math.min(preset.audio, clipLen * 0.35, nextLen * 0.35);
          var overlap = Math.max(videoFade, audioFade);
          var triggerAt = Math.max(item.start + 0.05, end - Math.max(0.05, overlap));

          await waitForClipEnd(player, triggerAt, clipLen);

          try {
            nextGain.gain.cancelScheduledValues(audioContext.currentTime);
            nextGain.gain.setValueAtTime(0, audioContext.currentTime);
          } catch (error) {}
          try { await nextPlayer.play(); } catch (error) { throw new Error("Trình duyệt không phát được lượt quay tiếp theo để ghép."); }

          var crossT = audioContext.currentTime;
          var safeAudioFade = Math.max(0.02, audioFade);
          scheduleGainCurve(gain.gain, fadeOutCurve, crossT, safeAudioFade, 0);
          scheduleGainCurve(nextGain.gain, fadeInCurve, crossT, safeAudioFade, 1);

          exportIncoming = { video: nextPlayer, mirrored: !!nextItem.mirrored, zoom: nextItem.zoom || 1, fitMode: nextItem.fitMode || "cover", panX: nextItem.panX || 0, panY: nextItem.panY || 0 };
          exportTransitionStart = performance.now();
          exportTransitionDuration = videoFade * 1000;

          await new Promise(function (resolve) { window.setTimeout(resolve, Math.max(25, overlap * 1000)); });
          player.pause();
          exportOutgoing = exportIncoming;
          exportIncoming = null;
          activePlayerStarted = true;
        } else {
          var outroFade = Math.min(0.06, clipLen * 0.25);
          var outroStart = Math.max(item.start + 0.04, end - outroFade);
          await waitForClipEnd(player, outroStart, clipLen);
          scheduleGainCurve(gain.gain, fadeOutCurve, audioContext.currentTime, outroFade, 0);
          await waitForClipEnd(player, end, outroFade + 0.15);
          player.pause();
        }
      }
      exportIncoming = null;
      await new Promise(function (resolve) { window.setTimeout(resolve, 200); });
      outputRecorder.stop();
      await stopped;
      var blob = new Blob(outputChunks, { type: outputRecorder.mimeType || mime });
      if (!blob.size) throw new Error("Tệp xuất bị rỗng.");
      var extension = blob.type.indexOf("mp4") >= 0 ? "mp4" : "webm";
      var link = document.createElement("a");
      var downloadUrl = URL.createObjectURL(blob);
      link.href = downloadUrl;
      link.download = "runnyscript-video-" + new Date().toISOString().slice(0, 10) + "." + extension;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 60000);
      showToast("Video đã ghép xong và đang được lưu về thiết bị.", 4000);
    } catch (error) {
      showToast((error && error.message) || "Có lỗi khi ghép video. Hãy thử lại.", 5000);
    } finally {
      exportRunning = false;
      exportOutgoing = null;
      exportIncoming = null;
      if (exportDrawFrame) {
        cancelAnimationFrame(exportDrawFrame);
        exportDrawFrame = null;
      }
      gainNodes.forEach(function (node) { try { node.disconnect(); } catch (error) {} });
      videos.forEach(function (video) { video.pause(); video.removeAttribute("src"); video.load(); });
      urls.forEach(function (url) { URL.revokeObjectURL(url); });
      canvasStream.getTracks().forEach(function (track) { track.stop(); });
      media.getTracks().forEach(function (track) { track.stop(); });
      try { await audioContext.close(); } catch (error) {}
      if (cameraStream && ui.camera) {
        try { ui.camera.play(); } catch (error) {}
      }
      document.body.classList.remove("is-exporting");
      ui.exportButton.querySelector("span").textContent = "Lưu video";
      ui.recordCaption.textContent = scrollRunning ? "Chữ vẫn đang chạy" : "Không tự chạy chữ";
      syncGhostOverlay({ updateHint: true });
      ui.recordButton.disabled = !cameraStream;
      ui.combinedButton.disabled = !cameraStream;
      updateTimeline();
      syncWakeLock();
    }
  }

  function updateCursorPosition() {
    if (!ui.cursorPosition) return;
    var before = ui.scriptInput.value.slice(0, ui.scriptInput.selectionStart || 0);
    var line = before.split("\n").length;
    ui.cursorPosition.textContent = "Vị trí: dòng " + line;
  }

  function movePromptToCursor() {
    var text = ui.promptLive.textContent || "";
    var node = ui.promptLive.firstChild;
    if (!node || !text.trim()) return;
    var position = Math.max(0, Math.min(ui.scriptInput.selectionStart || 0, text.length));
    var start = Math.min(position, Math.max(0, text.length - 1));
    while (start < text.length - 1 && (text.charAt(start) === "\n" || text.charAt(start) === "\r")) start += 1;
    var range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, Math.min(start + 1, node.length));
    var rect = range.getBoundingClientRect();
    var viewport = ui.promptScroll.getBoundingClientRect();
    var max = Math.max(0, ui.promptScroll.scrollHeight - ui.promptScroll.clientHeight);
    var destination;
    var readingOffset = Math.round(viewport.height * 0.34);
    if (rect.height > 0) {
      destination = ui.promptScroll.scrollTop + rect.top - viewport.top - readingOffset;
    } else {
      destination = max * position / Math.max(1, text.length);
    }
    ui.promptScroll.scrollTop = Math.max(0, Math.min(max, destination));
    scrollPosition = ui.promptScroll.scrollTop;
    lastAppliedScrollTop = scrollPosition;
  }

  function syncScrollButton() {
    ui.scrollPlay.classList.toggle("is-active", scrollRunning);
    ui.promptScroll.classList.toggle("is-scrolling", scrollRunning);
    ui.scrollPlayText.textContent = scrollRunning ? "Tạm dừng" : "Chạy chữ";
    ui.scrollPlay.setAttribute("aria-label", scrollRunning ? "Tạm dừng chữ chạy" : "Chạy chữ");
    ui.scrollPlay.setAttribute("aria-pressed", scrollRunning ? "true" : "false");
    syncWakeLock();
  }

  function startScroll(fromCursor) {
    if (scrollRunning) return true;
    if (!ui.scriptInput.value.trim()) {
      showToast("Thêm lời thoại trước khi chạy chữ.");
      return false;
    }
    var max = refreshMaxScroll();
    if (max <= 1) {
      showToast("Đoạn này đang vừa khung. Thêm lời thoại hoặc tăng cỡ chữ để chạy chữ.");
      return false;
    }
    if (ui.promptScroll.scrollTop >= max - 1) {
      if (fromCursor) {
        showToast("Con trỏ đang ở cuối lời thoại. Hãy đặt con trỏ lên đoạn muốn đọc.");
        return false;
      }
      ui.promptScroll.scrollTop = 0;
    }
    scrollPosition = ui.promptScroll.scrollTop;
    lastAppliedScrollTop = scrollPosition;
    scrollRunning = true;
    syncScrollButton();
    lastScrollTick = 0;
    scrollFrame = requestAnimationFrame(stepScroll);
    return true;
  }

  function toggleScroll(fromCursor) {
    if (scrollRunning) {
      scrollRunning = false;
      syncScrollButton();
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      return false;
    }
    return startScroll(fromCursor);
  }

  function syncCombinedButton() {
    ui.combinedButton.classList.toggle("is-active", combinedMode);
    ui.combinedText.textContent = combinedMode ? "Dừng quay & chạy chữ" : "Ghi hình & chạy chữ";
    ui.combinedButton.setAttribute("aria-label", combinedMode ? "Dừng ghi hình và chạy chữ" : "Ghi hình và chạy chữ");
    ui.combinedButton.setAttribute("aria-pressed", combinedMode ? "true" : "false");
  }

  async function toggleCombined() {
    if (exportRunning) return;
    if (recorder && combinedMode) {
      combinedMode = false;
      syncCombinedButton();
      if (scrollRunning) toggleScroll();
      await stopRecording();
      return;
    }
    if (recorder) {
      if (!scrollRunning && !startScroll()) return;
      combinedMode = true;
      syncCombinedButton();
      ui.recordCaption.textContent = "Đang quay & chạy chữ";
      return;
    }
    var scrollStartedHere = false;
    if (!scrollRunning) {
      if (!startScroll()) return;
      scrollStartedHere = true;
    }
    combinedMode = true;
    syncCombinedButton();
    if (!startRecording()) {
      combinedMode = false;
      syncCombinedButton();
      if (scrollStartedHere && scrollRunning) toggleScroll();
      return;
    }
  }

  function startScrollFromCursor() {
    if (!ui.scriptInput.value.trim()) {
      showToast("Thêm lời thoại trước khi chạy chữ.");
      return;
    }
    movePromptToCursor();
    if (!scrollRunning) toggleScroll(true);
  }

  function stepScroll(now) {
    if (!scrollRunning) return;
    if (lastScrollTick) scrollPosition += (now - lastScrollTick) * (Number(ui.speed.value) / 1000);
    lastScrollTick = now;
    var max = cachedMaxScroll;
    if (max <= 1) {
      scrollRunning = false;
      syncScrollButton();
      return;
    }
    if (max > 0 && scrollPosition >= max) {
      scrollPosition = max;
      ui.promptScroll.scrollTop = max;
      lastAppliedScrollTop = ui.promptScroll.scrollTop;
      scrollRunning = false;
      syncScrollButton();
      return;
    }
    ui.promptScroll.scrollTop = scrollPosition;
    lastAppliedScrollTop = ui.promptScroll.scrollTop;
    scrollFrame = requestAnimationFrame(stepScroll);
  }

  function restorePreferences() {
    try {
      var savedScript = window.localStorage.getItem("runnyscript-script");
      if (savedScript === null) savedScript = window.localStorage.getItem("khungnoi-script");
      if (savedScript !== null) ui.scriptInput.value = savedScript;
      var rawPrefs = window.localStorage.getItem("runnyscript-prefs");
      if (!rawPrefs) rawPrefs = window.localStorage.getItem("khungnoi-prefs");
      var saved = JSON.parse(rawPrefs || "{}");
      if (saved.speed !== undefined && saved.speed !== null) {
        var savedSpeed = Number(saved.speed);
        if (isFinite(savedSpeed)) {
          ui.speed.value = String(Math.max(Number(ui.speed.min) || 4, Math.min(Number(ui.speed.max) || 100, Math.round(savedSpeed))));
        }
      }
      if (saved.leadSpace !== undefined && saved.leadSpace !== null) {
        var savedLead = Number(saved.leadSpace);
        if (isFinite(savedLead)) {
          ui.leadSpace.value = String(Math.max(20, Math.min(90, savedLead)));
        }
      }
      if (saved.textSize) ui.textSize.value = saved.textSize;
      if (saved.textWidth) ui.textWidth.value = saved.textWidth;
      if (saved.textColor) ui.textColor.value = saved.textColor;
      if (saved.textOpacity) ui.textOpacity.value = saved.textOpacity;
      if (saved.cameraZoom !== undefined && saved.cameraZoom !== null) {
        var savedZoom = Number(saved.cameraZoom);
        if (savedZoom >= 100) savedZoom -= 100;
        if (isFinite(savedZoom)) ui.cameraZoom.value = String(Math.max(0, Math.min(100, savedZoom)));
      }
      if (ui.cropPanX && saved.cropPanX !== undefined && isFinite(Number(saved.cropPanX))) {
        ui.cropPanX.value = String(Math.max(-100, Math.min(100, Number(saved.cropPanX))));
      }
      if (ui.cropPanY && saved.cropPanY !== undefined && isFinite(Number(saved.cropPanY))) {
        ui.cropPanY.value = String(Math.max(-100, Math.min(100, Number(saved.cropPanY))));
      }
      var isPortraitDefault = window.matchMedia && window.matchMedia("(orientation: portrait)").matches && window.innerWidth <= 900;
      lastFixedFormat = isPortraitDefault ? "9:16" : "16:9";
      if (saved.lastFixedFormat && RATIO[saved.lastFixedFormat]) {
        lastFixedFormat = saved.lastFixedFormat;
      }
      var hasCurrentVersion = Number(saved.prefsVersion) >= PREFS_VERSION;
      if (hasCurrentVersion) {
        if (saved.format === "native" || (saved.format && RATIO[saved.format])) {
          ui.format.value = saved.format;
          if (saved.format !== "native") lastFixedFormat = saved.format;
        }
        if (ui.cropMode) {
          if (saved.cropMode === "native" || saved.cropMode === "cover" || saved.cropMode === "contain") {
            ui.cropMode.value = saved.cropMode;
          } else {
            ui.cropMode.value = "native";
            ui.format.value = "native";
          }
          if (ui.cropMode.value === "native") ui.format.value = "native";
          else if (ui.format.value === "native") ui.format.value = lastFixedFormat;
        }
      } else {
        ui.format.value = "native";
        if (ui.cropMode) ui.cropMode.value = "native";
      }
      if (ui.videoQuality && QUALITY_PRESETS[saved.videoQuality]) {
        ui.videoQuality.value = saved.videoQuality;
      }
      if (saved.panelOpacity) ui.panelOpacity.value = saved.panelOpacity;
      if (saved.ghostOpacity !== undefined && saved.ghostOpacity !== null) ui.ghostOpacity.value = saved.ghostOpacity;
      if (ui.ghostBlur && saved.ghostBlur !== undefined && saved.ghostBlur !== null && isFinite(Number(saved.ghostBlur))) {
        ui.ghostBlur.value = String(Math.max(0, Math.min(20, Number(saved.ghostBlur))));
      }
      if (ui.ghostKeepRecording && typeof saved.ghostKeepRecording === "boolean") {
        ui.ghostKeepRecording.checked = saved.ghostKeepRecording;
      }
      if (["sage", "night", "peach"].indexOf(saved.theme) !== -1) ui.themeSelect.value = saved.theme;
      if (["above", "middle", "below"].indexOf(saved.promptPosition) !== -1) ui.promptPosition.value = saved.promptPosition;
      if (["vi", "en"].indexOf(saved.calibrationLanguage) !== -1) ui.calibrationLanguage.value = saved.calibrationLanguage;
      if (ui.transitionStyle && TRANSITIONS[saved.transitionStyle]) ui.transitionStyle.value = saved.transitionStyle;
      if (!hasCurrentVersion) scheduleSavePreferences();
    } catch (error) {
      ui.scriptInput.value = DEFAULT_TEXT;
    }
  }

  ui.enableCamera.addEventListener("click", enableCamera);
  if (ui.stopCameraButton) ui.stopCameraButton.addEventListener("click", stopCamera);
  if (ui.videoQuality) {
    ui.videoQuality.addEventListener("change", function () {
      scheduleSavePreferences();
      if (cameraStream && !recorder) {
        enableCamera();
      } else if (recorder) {
        showToast("Mức chất lượng mới sẽ áp dụng cho lượt quay tiếp theo.");
      }
    });
  }
  ui.flipCamera.addEventListener("click", function () {
    if (recorder) { showToast("Hãy dừng lượt quay trước khi đổi camera."); return; }
    facingMode = facingMode === "user" ? "environment" : "user";
    if (cameraStream) enableCamera();
    else showToast(facingMode === "user" ? "Camera trước được chọn." : "Camera sau được chọn.");
  });
  if (ui.cropMode) {
    ui.cropMode.addEventListener("change", function () {
      var mode = currentCropMode();
      if (mode === "native") {
        if (ui.format.value !== "native" && RATIO[ui.format.value]) lastFixedFormat = ui.format.value;
        ui.format.value = "native";
      } else if (ui.format.value === "native") {
        ui.format.value = lastFixedFormat || "9:16";
      }
      resizeStage();
      renderPrompt();
      refreshGhostForLayoutChange();
    });
  }
  if (ui.matchCameraFormat) {
    ui.matchCameraFormat.addEventListener("click", function () {
      if (ui.format.value !== "native" && RATIO[ui.format.value]) lastFixedFormat = ui.format.value;
      if (ui.cropMode) ui.cropMode.value = "native";
      ui.format.value = "native";
      if (ui.cropPanX) ui.cropPanX.value = "0";
      if (ui.cropPanY) ui.cropPanY.value = "0";
      resizeStage();
      renderPrompt();
      refreshGhostForLayoutChange();
      showToast("Đã chuyển về tỉ lệ gốc camera (không crop).");
    });
  }
  if (ui.resetCrop) {
    ui.resetCrop.addEventListener("click", function () {
      ui.cameraZoom.value = "0";
      if (ui.cropPanX) ui.cropPanX.value = "0";
      if (ui.cropPanY) ui.cropPanY.value = "0";
      renderPrompt();
      showToast("Đã đặt lại phóng to & vị trí cắt.", 1600);
    });
  }
  ui.camera.addEventListener("loadedmetadata", resizeStage);
  ui.camera.addEventListener("resize", resizeStage);
  ui.format.addEventListener("change", function () {
    if (ui.format.value === "native") {
      if (ui.cropMode) ui.cropMode.value = "native";
    } else {
      lastFixedFormat = ui.format.value;
      if (ui.cropMode && ui.cropMode.value === "native") ui.cropMode.value = "cover";
    }
    resizeStage();
    renderPrompt();
    refreshGhostForLayoutChange();
  });
  ui.themeSelect.addEventListener("change", function () {
    document.body.dataset.theme = ui.themeSelect.value;
    applyThemeColor(ui.themeSelect.value);
    renderPrompt({ skipMeasure: true });
  });
  ui.promptPosition.addEventListener("change", function () {
    setPromptPosition(ui.promptPosition.value);
    renderPrompt();
  });
  [ui.scriptInput, ui.speed, ui.leadSpace, ui.textSize, ui.textWidth].forEach(function (input) {
    if (input) input.addEventListener("input", function () { renderPrompt(); });
  });
  [ui.textColor, ui.textOpacity, ui.cameraZoom, ui.cropPanX, ui.cropPanY, ui.panelOpacity, ui.ghostOpacity, ui.ghostBlur].forEach(function (input) {
    if (input) input.addEventListener("input", function () { renderPrompt({ skipMeasure: true }); });
  });
  ui.scrollPlay.addEventListener("click", toggleScroll);
  ui.calibrationLanguage.addEventListener("change", function () {
    renderCalibrationSample();
    ui.calibrationStatus.textContent = "Đã chọn đoạn mẫu " + (ui.calibrationLanguage.value === "en" ? "English" : "Tiếng Việt") + ".";
    renderPrompt();
  });
  ui.calibrationButton.addEventListener("click", toggleCalibration);
  ui.scrollFromCursor.addEventListener("click", startScrollFromCursor);
  ["click", "keyup", "select", "input"].forEach(function (eventName) {
    ui.scriptInput.addEventListener(eventName, updateCursorPosition);
  });
  ui.scrollReset.addEventListener("click", function () {
    scrollRunning = false;
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    ui.promptScroll.scrollTop = 0;
    scrollPosition = 0;
    lastAppliedScrollTop = 0;
    syncScrollButton();
  });
  ui.promptScroll.addEventListener("scroll", function () {
    if (!scrollRunning || Math.abs(ui.promptScroll.scrollTop - lastAppliedScrollTop) > 2) {
      scrollPosition = ui.promptScroll.scrollTop;
      lastAppliedScrollTop = scrollPosition;
    }
  });
  window.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.tagName === "BUTTON" || target.isContentEditable)) return;
    if (event.code === "Space") {
      event.preventDefault();
      if (calibrationStartedAt !== null) return;
      toggleScroll();
    } else if (event.key === "r" || event.key === "R") {
      scrollRunning = false;
      if (scrollFrame) cancelAnimationFrame(scrollFrame);
      ui.promptScroll.scrollTop = 0;
      scrollPosition = 0;
      lastAppliedScrollTop = 0;
      syncScrollButton();
      showToast("Đã đưa chữ về đầu đoạn.", 1400);
    } else if (event.key === "g" || event.key === "G") {
      event.preventDefault();
      toggleGhostFromUi();
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      var delta = event.key === "ArrowUp" ? 2 : -2;
      var minSpeed = Number(ui.speed.min) || 4;
      var maxSpeed = Number(ui.speed.max) || 100;
      var nextSpeed = Math.max(minSpeed, Math.min(maxSpeed, Number(ui.speed.value) + delta));
      if (nextSpeed !== Number(ui.speed.value)) {
        ui.speed.value = String(nextSpeed);
        renderPrompt();
      }
    }
  });
  ui.recordButton.addEventListener("click", toggleRecording);
  ui.combinedButton.addEventListener("click", toggleCombined);
  ui.exportButton.addEventListener("click", exportTimeline);
  ui.timelineSlider.addEventListener("input", function () {
    if (replayRunning) stopReplay({ showGhost: false, hideHint: true });
    selectedTime = Number(ui.timelineSlider.value);
    ui.timelineTime.textContent = formatTime(selectedTime);
    window.clearTimeout(ghostScrubTimer);
    if (ghostManualOff) return;
    syncGhostOverlay();
    ghostScrubTimer = window.setTimeout(function () {
      if (recorder || replayRunning || ghostManualOff) return;
      updateGhost(Math.max(0, selectedTime - 0.05), { silent: true, force: true });
    }, 220);
  });
  ui.timelineSlider.addEventListener("change", function () {
    window.clearTimeout(ghostScrubTimer);
    ghostManualOff = false;
    updateGhost(Math.max(0, Number(ui.timelineSlider.value) - 0.05), { silent: true, force: true });
  });
  ui.goToEnd.addEventListener("click", function () {
    if (replayRunning) stopReplay({ showGhost: false, hideHint: true });
    window.clearTimeout(ghostScrubTimer);
    selectedTime = totalDuration();
    ui.timelineSlider.value = String(selectedTime);
    ui.timelineTime.textContent = formatTime(selectedTime);
    ghostManualOff = false;
    updateGhost(Math.max(0, selectedTime - 0.06), { force: true, updateHint: true });
  });
  if (ui.deleteLastClip) {
    ui.deleteLastClip.addEventListener("click", function () {
      if (!clips.length || recorder || exportRunning) return;
      window.clearTimeout(ghostScrubTimer);
      stopReplay({ showGhost: false, hideHint: true });
      clips.pop();
      if (clips.length) {
        selectedTime = totalDuration();
        updateTimeline();
        if (ghostSourceMode !== "image" && !ghostManualOff) updateGhost(Math.max(0, selectedTime - 0.06), { force: true, silent: true });
        else syncGhostOverlay();
        showToast("Đã xóa lượt quay cuối. Còn " + clips.length + " lượt (" + formatTime(selectedTime) + ").", 2800);
      } else {
        selectedTime = null;
        clearVideoGhostCache();
        hideGhost();
        syncGhostOverlay();
        updateTimeline();
        showToast("Đã xóa hết lượt quay.", 2200);
      }
    });
  }
  if (ui.ghostSwitch) {
    ui.ghostSwitch.addEventListener("click", function () {
      setGhostEnabled(ui.ghostSwitch.getAttribute("aria-checked") !== "true");
    });
  }
  if (ui.ghostToggleStage) ui.ghostToggleStage.addEventListener("click", toggleGhostFromUi);
  if (ui.ghostPeekButton) {
    ui.ghostPeekButton.addEventListener("contextmenu", function (event) { event.preventDefault(); });
    ui.ghostPeekButton.addEventListener("pointerdown", function (event) {
      event.preventDefault();
      if (!canDisplayGhost()) return;
      ghostPeekActive = true;
      syncGhostOverlay();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (eventName) {
      ui.ghostPeekButton.addEventListener(eventName, function () {
        if (!ghostPeekActive) return;
        ghostPeekActive = false;
        syncGhostOverlay();
      });
    });
    window.addEventListener("pointerup", function () {
      if (!ghostPeekActive) return;
      ghostPeekActive = false;
      syncGhostOverlay();
    });
    window.addEventListener("blur", function () {
      if (!ghostPeekActive) return;
      ghostPeekActive = false;
      syncGhostOverlay();
    });
  }
  if (ui.ghostFromVideo) {
    ui.ghostFromVideo.addEventListener("click", function () {
      if (!clips.length) {
        showToast("Chưa có lượt quay nào. Hãy quay một đoạn hoặc bấm 'Chọn ảnh mẫu từ máy'.", 3200);
        return;
      }
      window.clearTimeout(ghostScrubTimer);
      ghostSourceMode = "video";
      ghostCustomImage = null;
      ghostManualOff = false;
      if (ui.ghostFlipImage) ui.ghostFlipImage.checked = false;
      var t = selectedTime !== null ? selectedTime : totalDuration();
      updateGhost(Math.max(0, t - 0.05), { force: true, updateHint: true });
    });
  }
  if (ui.ghostUploadButton && ui.ghostImageInput) {
    ui.ghostUploadButton.addEventListener("click", function () { ui.ghostImageInput.click(); });
    ui.ghostImageInput.addEventListener("change", function () {
      var file = ui.ghostImageInput.files && ui.ghostImageInput.files[0];
      ui.ghostImageInput.value = "";
      if (file) loadCustomGhostImage(file);
    });
  }
  if (ui.ghostFlipImage) {
    ui.ghostFlipImage.addEventListener("change", function () {
      if (ghostCustomImage) renderCustomGhostImage();
      syncGhostOverlay();
    });
  }
  if (ui.ghostKeepRecording) {
    ui.ghostKeepRecording.addEventListener("change", function () {
      syncGhostOverlay();
      scheduleSavePreferences();
    });
  }
  ui.replayButton.addEventListener("click", toggleReplay);
  ui.replayBack.addEventListener("click", function () {
    if (!clips.length) return;
    var current = selectedTime === null ? totalDuration() : selectedTime;
    startReplayFrom(Math.max(0, current - 3));
  });
  ui.replayFromStart.addEventListener("click", function () {
    if (!clips.length) return;
    startReplayFrom(0);
  });
  ui.replayVideo.addEventListener("click", function () {
    if (replayRunning) stopReplay({ showGhost: true });
  });
  if (ui.replayVideoAlt) {
    ui.replayVideoAlt.addEventListener("click", function () {
      if (replayRunning) stopReplay({ showGhost: true });
    });
  }
  if (ui.transitionStyle) {
    ui.transitionStyle.addEventListener("change", function () {
      renderPrompt();
    });
  }
  var resizeTimer = null;
  window.addEventListener("resize", function () {
    var isPhoneLayout = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    var curW = window.innerWidth || 0;
    var curH = window.innerHeight || 0;
    // Ignore tiny mobile vertical jitter caused by scrolling / toolbar hide-show
    if (isPhoneLayout && Math.abs(curW - lastViewportW) < 4 && Math.abs(curH - lastViewportH) < 160) {
      return;
    }
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resizeStage, 80);
  });
  window.addEventListener("orientationchange", function () {
    stablePhoneMaxHeight = 0;
    ui.camera._lastLayoutKey = "";
    window.setTimeout(resizeStage, 120);
    window.setTimeout(recoverCameraLayer, 360);
  });
  window.addEventListener("pageshow", function () {
    if (cameraStream) {
      window.setTimeout(recoverCameraLayer, 120);
    }
  });
  ui.camera.addEventListener("playing", function () {
    ui.camera._lastLayoutKey = "";
    resizeStage();
  });
  if (typeof ResizeObserver === "function" && ui.viewfinder) {
    var stageObserver = new ResizeObserver(function () {
      applyLiveCameraLayout();
      if (replayRunning && replayActiveEl && clips[replayClipIndex]) {
        applyClipTransform(replayActiveEl, clips[replayClipIndex]);
      }
      if (replayRunning && replayStandbyEl && clips[replayPreloadedIndex]) {
        applyClipTransform(replayStandbyEl, clips[replayPreloadedIndex]);
      }
    });
    stageObserver.observe(ui.viewfinder);
  }
  ui.replayVideo.addEventListener("loadedmetadata", function () {
    if (replayRunning && replayActiveEl === ui.replayVideo && clips[replayClipIndex]) {
      applyClipTransform(ui.replayVideo, clips[replayClipIndex]);
    }
  });
  if (ui.replayVideoAlt) {
    ui.replayVideoAlt.addEventListener("loadedmetadata", function () {
      if (replayRunning && replayActiveEl === ui.replayVideoAlt && clips[replayClipIndex]) {
        applyClipTransform(ui.replayVideoAlt, clips[replayClipIndex]);
      }
    });
  }
  window.addEventListener("pagehide", writePreferencesNow);
  window.addEventListener("beforeunload", function (event) {
    writePreferencesNow();
    if (clips.length > 0) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      writePreferencesNow();
      if (scrollRunning) toggleScroll();
      if (replayRunning) stopReplay({ showGhost: true });
      syncWakeLock();
    } else {
      if (shouldKeepScreenAwake()) syncWakeLock();
      if (cameraStream) {
        window.setTimeout(recoverCameraLayer, 120);
        window.setTimeout(recoverCameraLayer, 420);
      }
    }
  });

  restorePreferences();
  renderCalibrationSample();
  setPromptPosition(ui.promptPosition.value);
  document.body.dataset.theme = ui.themeSelect.value;
  applyThemeColor(ui.themeSelect.value);
  renderPrompt();
  syncScrollButton();
  syncCombinedButton();
  resizeStage();
  updateTimeline();
  applyGhostAppearance();
  syncGhostOverlay();
  if (!window.MediaRecorder) ui.recordButton.title = "Mở bằng trình duyệt hỗ trợ MediaRecorder";
})();
