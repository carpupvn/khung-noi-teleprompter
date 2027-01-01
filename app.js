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
    cameraZoom: $("cameraZoom"), cameraZoomOutput: $("cameraZoomOutput"),
    ghostOpacity: $("ghostOpacity"), ghostOpacityOutput: $("ghostOpacityOutput"),
    panelOpacity: $("panelOpacity"), panelOpacityControl: $("panelOpacityControl"),
    opacityOutput: $("opacityOutput"), themeSelect: $("themeSelect"),
    scrollPlay: $("scrollPlay"), scrollPlayText: $("scrollPlayText"),
    scrollFromCursor: $("scrollFromCursor"), scrollReset: $("scrollReset"), flipCamera: $("flipCamera"),
    cursorPosition: $("cursorPosition"),
    recordButton: $("recordButton"), recordText: $("recordText"), combinedButton: $("combinedButton"), combinedText: $("combinedText"), recordClock: $("recordClock"),
    recordCaption: $("recordCaption"), exportButton: $("exportButton"), clipCount: $("clipCount"),
    timelineCard: $("timelineCard"), timelineSlider: $("timelineSlider"), timelineTime: $("timelineTime"),
    timelineEnd: $("timelineEnd"), goToEnd: $("goToEnd"), ghostFrame: $("ghostFrame"),
    ghostLabel: $("ghostLabel"), stageHint: $("stageHint"), toast: $("toast")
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
  var scrollRunning = false;
  var scrollFrame = null;
  var lastScrollTick = 0;
  var scrollPosition = 0;
  var lastAppliedScrollTop = 0;
  var CALIBRATION_PACE_FACTOR = 0.72;
  var toastTimer = null;
  var exportRunning = false;
  var exportFrame = null;
  var currentExportVideo = null;
  var currentExportMirrored = false;
  var currentExportZoom = 1;
  var DEFAULT_TEXT = ui.scriptInput.value;
  var CALIBRATION_SAMPLES = {
    vi: ui.calibrationSample.textContent.trim(),
    en: "Before recording a video, I take a moment to breathe and relax my shoulders. Then I look close to the camera lens, speak one idea at a time, and pause briefly between sentences. If I stumble, I can stop, keep my posture, and restart from the point I just finished. Viewers can follow more easily when the words have a natural rhythm. I do not need to rush or memorize every line; I only need to share the idea clearly. When I feel comfortable, I continue at a steady pace until the passage is complete."
  };
  var RATIO = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "16:9": 16 / 9 };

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

  function resizeStage() {
    var ratio = RATIO[ui.format.value] || ratioParts(ui.format.value);
    var parentWidth = ui.viewfinder.parentElement.clientWidth || 400;
    var isPhoneLayout = window.matchMedia && window.matchMedia("(max-width: 760px)").matches;
    var maxHeight = Math.min(window.innerHeight * (isPhoneLayout ? 0.5 : 0.53), isPhoneLayout ? 520 : 650);
    var maxWidth = Math.min(parentWidth, 460);
    var width = Math.min(maxWidth, maxHeight * ratio);
    ui.viewfinder.style.width = Math.floor(width) + "px";
    ui.viewfinder.style.setProperty("--stage-ratio", ratio);
    ui.ratioPill.textContent = ui.format.value;
    updatePromptSpacing();
    updateReadEstimate();
  }

  function renderPrompt() {
    var script = ui.scriptInput.value || "";
    ui.promptLive.textContent = script.trim() ? script : "Dán lời thoại vào khung bên dưới để bắt đầu.";
    var words = script.trim() ? script.trim().split(/\s+/).length : 0;
    ui.wordCount.textContent = words + " từ";
    updateCursorPosition();
    ui.promptLive.style.fontSize = Number(ui.textSize.value) + "px";
    ui.promptWindow.style.width = ui.textWidth.value + "%";
    ui.promptLive.style.color = ui.textColor.value;
    ui.promptLive.style.opacity = String(Number(ui.textOpacity.value) / 100);
    ui.ghostFrame.style.opacity = String(Number(ui.ghostOpacity.value) / 100);
    var zoomScale = 1 + Number(ui.cameraZoom.value) / 100;
    ui.camera.style.transform = (facingMode === "user" ? "scaleX(-1) " : "") + "scale(" + zoomScale + ")";
    ui.textOpacityOutput.textContent = ui.textOpacity.value + "%";
    ui.cameraZoomOutput.textContent = ui.cameraZoom.value + "%";
    var alpha = Math.min(0.9, Number(ui.panelOpacity.value) / 100);
    ui.promptWindow.style.backgroundColor = ui.promptPosition.value === "middle"
      ? "rgba(13, 16, 22, " + alpha + ")"
      : "rgba(13, 16, 22, .88)";
    ui.speedOutput.textContent = ui.speed.value + " px/giây";
    ui.leadSpaceOutput.textContent = ui.leadSpace.value + "%";
    ui.textSizeOutput.textContent = ui.textSize.value + " px";
    ui.textWidthOutput.textContent = ui.textWidth.value + "%";
    ui.ghostOpacityOutput.textContent = ui.ghostOpacity.value + "%";
    ui.opacityOutput.textContent = ui.panelOpacity.value + "%";
    updatePromptSpacing();
    updateReadEstimate();
    try {
      window.localStorage.setItem("khungnoi-script", script);
      window.localStorage.setItem("khungnoi-prefs", JSON.stringify({
        speed: ui.speed.value, leadSpace: ui.leadSpace.value, textSize: ui.textSize.value, textWidth: ui.textWidth.value,
        textColor: ui.textColor.value, textOpacity: ui.textOpacity.value,
        cameraZoom: ui.cameraZoom.value, panelOpacity: ui.panelOpacity.value, ghostOpacity: ui.ghostOpacity.value, format: ui.format.value,
        theme: ui.themeSelect.value, promptPosition: ui.promptPosition.value,
        calibrationLanguage: ui.calibrationLanguage.value
      }));
    } catch (error) {}
  }

  function setCameraPreview(isLive) {
    ui.placeholder.hidden = isLive;
    ui.viewfinder.classList.toggle("camera-off", !isLive);
    ui.cameraStatus.classList.toggle("is-live", isLive);
    ui.cameraStatus.innerHTML = isLive ? "<i></i> CAMERA SẴN SÀNG" : "<i></i> CAMERA TẮT";
    ui.recordButton.disabled = !isLive || exportRunning;
    ui.combinedButton.disabled = !isLive || exportRunning;
  }

  async function enableCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast("Trình duyệt này chưa hỗ trợ camera. Hãy mở bằng Chrome, Edge hoặc Safari mới.");
      return;
    }
    try {
      if (cameraStream) cameraStream.getTracks().forEach(function (track) { track.stop(); });
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: facingMode === "user" ? 1080 : 1920 },
          height: { ideal: facingMode === "user" ? 1920 : 1080 }
        },
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      });
      ui.camera.srcObject = cameraStream;
      await ui.camera.play();
      setCameraPreview(true);
      showToast(facingMode === "user" ? "Camera trước đã sẵn sàng." : "Camera sau đã sẵn sàng.");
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
  }

  function drawCover(ctx, video, width, height, mirrored, zoom) {
    var sourceW = video.videoWidth || width;
    var sourceH = video.videoHeight || height;
    if (!sourceW || !sourceH) return;
    var scale = Math.max(width / sourceW, height / sourceH) * (zoom || 1);
    var drawW = sourceW * scale;
    var drawH = sourceH * scale;
    var x = (width - drawW) / 2;
    var y = (height - drawH) / 2;
    ctx.save();
    if (mirrored) {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, x, y, drawW, drawH);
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
    var destination = Math.max(0, Math.min(time, Math.max(0, video.duration - 0.04)));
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

  async function makeGhost(time) {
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
      var sourceTime = Math.min(location.sourceTime, Math.max(0, location.clip.end - 0.05));
      await seekVideo(video, sourceTime);
      var ratio = RATIO[ui.format.value];
      var width = 720;
      var height = Math.round(width / ratio);
      var canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      var context = canvas.getContext("2d");
      drawCover(context, video, width, height, !!location.clip.mirrored, location.clip.zoom || 1);
      return canvas.toDataURL("image/jpeg", 0.84);
    } finally {
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    }
  }

  async function updateGhost(time) {
    if (!clips.length) return;
    var request = ++ghostRequest;
    try {
      ui.stageHint.textContent = "Đang chọn khung hình…";
      var dataUrl = await makeGhost(time);
      if (request !== ghostRequest) return;
      if (dataUrl) {
        ui.ghostFrame.src = dataUrl;
        ui.ghostFrame.hidden = false;
        ui.ghostLabel.hidden = false;
        ui.stageHint.textContent = "Căn tư thế theo khung hình mờ";
      }
    } catch (error) {
      if (request === ghostRequest) {
        ui.stageHint.textContent = "Điểm quay đã chọn";
        showToast("Không tạo được ảnh căn tư thế ở thời điểm này.");
      }
    }
  }

  function hideGhost() {
    ghostRequest += 1;
    ui.ghostFrame.hidden = true;
    ui.ghostLabel.hidden = true;
    ui.stageHint.textContent = "Đặt điện thoại ngang tầm mắt";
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
        retained.push({ blob: clip.blob, start: clip.start, end: clip.end, mime: clip.mime, mirrored: clip.mirrored, zoom: clip.zoom });
      } else {
        retained.push({ blob: clip.blob, start: clip.start, end: clip.start + remaining, mime: clip.mime, mirrored: clip.mirrored, zoom: clip.zoom });
        break;
      }
      cursor += length;
    }
    clips = retained;
  }

  function startTimer() {
    recordingStartedAt = performance.now();
    ui.recordClock.textContent = "00:00";
    recordTimer = window.setInterval(function () {
      ui.recordClock.textContent = formatTime((performance.now() - recordingStartedAt) / 1000);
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
    recordingCut = selectedTime !== null && clips.length ? selectedTime : null;
    selectedTime = null;
    hideGhost();
    recordingChunks = [];
    try {
      recorder = new MediaRecorder(cameraStream, { mimeType: mime, videoBitsPerSecond: 5000000, audioBitsPerSecond: 128000 });
    } catch (error) {
      recorder = new MediaRecorder(cameraStream);
      mime = recorder.mimeType || mime;
    }
    var thisRecorder = recorder;
    var recordingMirrored = facingMode === "user";
    var recordingZoom = 1 + Number(ui.cameraZoom.value) / 100;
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
        clips.push({ blob: blob, start: 0, end: elapsed, mime: blob.type, mirrored: recordingMirrored, zoom: recordingZoom });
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
      if (clips.length) {
        var end = totalDuration();
        selectedTime = savedClip || cutTime === null ? end : Math.min(cutTime, end);
        ui.timelineSlider.value = String(selectedTime);
        ui.timelineTime.textContent = formatTime(selectedTime);
        updateGhost(Math.max(0, selectedTime - 0.06));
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
    var ratio = RATIO[ui.format.value];
    var width = 720;
    if (ui.format.value === "16:9") width = 1280;
    if (ui.format.value === "4:5") width = 864;
    if (ui.format.value === "1:1") width = 720;
    return { width: width, height: Math.round(width / ratio) };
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
      var startAt = performance.now();
      function finish() {
        if (finished) return;
        finished = true;
        video.pause();
        video.removeEventListener("ended", finish);
        resolve();
      }
      function tick() {
        if (finished) return;
        if (video.currentTime >= endTime - 0.025 || video.ended) { finish(); return; }
        if (performance.now() - startAt > (clipLength + 4) * 1000) {
          finished = true;
          video.pause();
          reject(new Error("Một đoạn video bị dừng trước khi phát hết."));
          return;
        }
        exportFrame = requestAnimationFrame(tick);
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

    exportRunning = true;
    document.body.classList.add("is-exporting");
    ui.exportButton.disabled = true;
    ui.exportButton.querySelector("span").textContent = "Đang ghép…";
    ui.recordButton.disabled = true;
    ui.recordCaption.textContent = "Đang ghép video";
    ui.stageHint.textContent = "Đang ghép các lượt quay…";
    ui.combinedButton.disabled = true;
    var renderClips = clips.map(function (clip) { return { blob: clip.blob, start: clip.start, end: clip.end, mime: clip.mime, mirrored: clip.mirrored, zoom: clip.zoom }; });
    var size = outputSize();
    var canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    var context = canvas.getContext("2d", { alpha: false });
    var canvasStream = canvas.captureStream(30);
    var audioContext = new AudioContextClass();
    var destination = audioContext.createMediaStreamDestination();
    var media = new MediaStream(canvasStream.getVideoTracks().concat(destination.stream.getAudioTracks()));
    var outputRecorder;
    var outputChunks = [];
    var videos = [];
    var urls = [];

    function drawExport() {
      if (!exportRunning) return;
      if (currentExportVideo && currentExportVideo.readyState >= 2) drawCover(context, currentExportVideo, canvas.width, canvas.height, currentExportMirrored, currentExportZoom);
      exportFrame = requestAnimationFrame(drawExport);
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
        var source = audioContext.createMediaElementSource(video);
        source.connect(destination);
      }
      var exportMime = mime;
      outputRecorder = new MediaRecorder(media, { mimeType: exportMime, videoBitsPerSecond: 6500000, audioBitsPerSecond: 160000 });
      outputRecorder.ondataavailable = function (event) { if (event.data && event.data.size) outputChunks.push(event.data); };
      var stopped = new Promise(function (resolve, reject) {
        outputRecorder.onstop = resolve;
        outputRecorder.onerror = function () { reject(new Error("Không thể tạo tệp video.")); };
      });
      outputRecorder.start(400);
      exportRunning = true;
      drawExport();

      for (var j = 0; j < renderClips.length; j += 1) {
        var item = renderClips[j];
        var player = videos[j];
        currentExportVideo = player;
        currentExportMirrored = !!item.mirrored;
        currentExportZoom = item.zoom || 1;
        if (item.start > 0.02) await seekVideo(player, item.start);
        var end = Math.min(item.end, Number.isFinite(player.duration) ? player.duration : item.end);
        try { await player.play(); } catch (error) { throw new Error("Trình duyệt không phát được một lượt quay để ghép."); }
        await waitForClipEnd(player, end, Math.max(0.1, end - item.start));
        player.pause();
      }
      currentExportVideo = null;
      await new Promise(function (resolve) { window.setTimeout(resolve, 260); });
      outputRecorder.stop();
      await stopped;
      var blob = new Blob(outputChunks, { type: outputRecorder.mimeType || mime });
      if (!blob.size) throw new Error("Tệp xuất bị rỗng.");
      var extension = blob.type.indexOf("mp4") >= 0 ? "mp4" : "webm";
      var link = document.createElement("a");
      var downloadUrl = URL.createObjectURL(blob);
      link.href = downloadUrl;
      link.download = "khung-noi-video-" + new Date().toISOString().slice(0, 10) + "." + extension;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 60000);
      showToast("Video đã ghép xong và đang được lưu về thiết bị.", 4000);
    } catch (error) {
      showToast((error && error.message) || "Có lỗi khi ghép video. Hãy thử lại.", 5000);
    } finally {
      exportRunning = false;
      currentExportVideo = null;
      if (exportFrame) cancelAnimationFrame(exportFrame);
      videos.forEach(function (video) { video.pause(); video.removeAttribute("src"); video.load(); });
      urls.forEach(function (url) { URL.revokeObjectURL(url); });
      canvasStream.getTracks().forEach(function (track) { track.stop(); });
      media.getTracks().forEach(function (track) { track.stop(); });
      try { await audioContext.close(); } catch (error) {}
      document.body.classList.remove("is-exporting");
      ui.exportButton.querySelector("span").textContent = "Lưu video";
      ui.recordCaption.textContent = scrollRunning ? "Chữ vẫn đang chạy" : "Không tự chạy chữ";
      ui.stageHint.textContent = ui.ghostFrame.hidden ? "Đặt điện thoại ngang tầm mắt" : "Căn tư thế theo khung hình mờ";
      ui.recordButton.disabled = !cameraStream;
      ui.combinedButton.disabled = !cameraStream;
      updateTimeline();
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
    ui.scrollPlayText.textContent = scrollRunning ? "Tạm dừng" : "Chạy chữ";
    ui.scrollPlay.setAttribute("aria-label", scrollRunning ? "Tạm dừng chữ chạy" : "Chạy chữ");
    ui.scrollPlay.setAttribute("aria-pressed", scrollRunning ? "true" : "false");
  }

  function startScroll(fromCursor) {
    if (scrollRunning) return true;
    if (!ui.scriptInput.value.trim()) {
      showToast("Thêm lời thoại trước khi chạy chữ.");
      return false;
    }
    var max = ui.promptScroll.scrollHeight - ui.promptScroll.clientHeight;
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
    var max = ui.promptScroll.scrollHeight - ui.promptScroll.clientHeight;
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
      var savedScript = window.localStorage.getItem("khungnoi-script");
      if (savedScript !== null) ui.scriptInput.value = savedScript;
      var saved = JSON.parse(window.localStorage.getItem("khungnoi-prefs") || "{}");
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
        if (isFinite(savedZoom)) ui.cameraZoom.value = String(Math.max(0, Math.min(60, savedZoom)));
      }
      if (saved.panelOpacity) ui.panelOpacity.value = saved.panelOpacity;
      if (saved.ghostOpacity !== undefined && saved.ghostOpacity !== null) ui.ghostOpacity.value = saved.ghostOpacity;
      if (saved.format && RATIO[saved.format]) ui.format.value = saved.format;
      if (["sage", "night", "peach"].indexOf(saved.theme) !== -1) ui.themeSelect.value = saved.theme;
      if (["above", "middle", "below"].indexOf(saved.promptPosition) !== -1) ui.promptPosition.value = saved.promptPosition;
      if (["vi", "en"].indexOf(saved.calibrationLanguage) !== -1) ui.calibrationLanguage.value = saved.calibrationLanguage;
    } catch (error) {
      ui.scriptInput.value = DEFAULT_TEXT;
    }
  }

  ui.enableCamera.addEventListener("click", enableCamera);
  ui.flipCamera.addEventListener("click", function () {
    if (recorder) { showToast("Hãy dừng lượt quay trước khi đổi camera."); return; }
    facingMode = facingMode === "user" ? "environment" : "user";
    if (cameraStream) enableCamera();
    else showToast(facingMode === "user" ? "Camera trước được chọn." : "Camera sau được chọn.");
  });
  ui.format.addEventListener("change", function () {
    resizeStage();
    renderPrompt();
    if (ui.ghostFrame.hidden) return;
    if (selectedTime !== null) updateGhost(Math.max(0, selectedTime - 0.06));
  });
  ui.themeSelect.addEventListener("change", function () {
    document.body.dataset.theme = ui.themeSelect.value;
    renderPrompt();
  });
  ui.promptPosition.addEventListener("change", function () {
    setPromptPosition(ui.promptPosition.value);
    renderPrompt();
  });
  [ui.scriptInput, ui.speed, ui.leadSpace, ui.textSize, ui.textWidth, ui.textColor, ui.textOpacity, ui.cameraZoom, ui.panelOpacity, ui.ghostOpacity].forEach(function (input) {
    input.addEventListener("input", renderPrompt);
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
    selectedTime = Number(ui.timelineSlider.value);
    ui.timelineTime.textContent = formatTime(selectedTime);
  });
  ui.timelineSlider.addEventListener("change", function () { updateGhost(Number(ui.timelineSlider.value)); });
  ui.goToEnd.addEventListener("click", function () {
    selectedTime = totalDuration();
    ui.timelineSlider.value = String(selectedTime);
    ui.timelineTime.textContent = formatTime(selectedTime);
    updateGhost(Math.max(0, selectedTime - 0.06));
  });
  window.addEventListener("resize", resizeStage);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && scrollRunning) toggleScroll();
  });

  restorePreferences();
  renderCalibrationSample();
  setPromptPosition(ui.promptPosition.value);
  document.body.dataset.theme = ui.themeSelect.value;
  renderPrompt();
  syncScrollButton();
  syncCombinedButton();
  resizeStage();
  updateTimeline();
  if (!window.MediaRecorder) ui.recordButton.title = "Mở bằng trình duyệt hỗ trợ MediaRecorder";
})();
