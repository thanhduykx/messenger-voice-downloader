// Copyright (c) Thanh Duy-Steve Author (@thanhduykx) - original contributions. https://github.com/thanhduykx
(() => {
  "use strict";

  const INTERCEPTOR_TAG = "__MVD_INTERCEPTOR__";
  const CONTENT_TAG = "__MVD_CONTENT__";
  const BUTTON_CLASS = "mvd-download-btn";
  const PROCESSED_ATTR = "data-mvd-processed";

  const detectedAudios = []; // ordered newest first
  const seenUrls = new Set();

  function formatDuration(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return null;
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function guessExt(url) {
    if (!url) return "m4a";
    const clean = url.split("?")[0].toLowerCase();
    for (const ext of ["mp4", "m4a", "mp3", "aac", "ogg", "wav", "webm"]) {
      if (clean.endsWith("." + ext)) return ext === "mp4" ? "m4a" : ext;
    }
    return "m4a";
  }

  function registerAudio(item) {
    if (!item || !item.url || seenUrls.has(item.url)) return;
    seenUrls.add(item.url);

    const entry = {
      url: item.url,
      ext: item.ext || guessExt(item.url),
      duration: item.duration || null,
      timestamp: item.timestamp || Date.now(),
      label: item.label || null
    };
    detectedAudios.unshift(entry);
    if (detectedAudios.length > 50) detectedAudios.pop();

    chrome.runtime.sendMessage({
      type: "REGISTER_AUDIO",
      payload: entry
    });
  }

  function triggerDownload(url, ext, timestamp) {
    if (!url) return;
    if (url.startsWith("blob:")) {
      const filename = `messenger-voice-${Date.now()}.${ext || "m4a"}`;
      window.postMessage(
        {
          source: CONTENT_TAG,
          type: "DOWNLOAD_BLOB",
          url,
          filename
        },
        "*"
      );
      return;
    }

    chrome.runtime.sendMessage(
      {
        type: "DOWNLOAD_AUDIO",
        url,
        ext: ext || guessExt(url),
        timestamp: timestamp || Date.now()
      },
      (res) => {
        if (res && !res.ok) {
          console.warn("[Messenger Voice Downloader]", res.error);
        }
      }
    );
  }

  function createDownloadIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");

    const path1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path1.setAttribute("d", "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4");
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    poly.setAttribute("points", "7 10 12 15 17 10");
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", "12");
    line.setAttribute("y1", "15");
    line.setAttribute("x2", "12");
    line.setAttribute("y2", "3");

    svg.appendChild(path1);
    svg.appendChild(poly);
    svg.appendChild(line);
    return svg;
  }

  function showToast(text) {
    const existing = document.querySelector(".mvd-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = "mvd-toast";
    toast.textContent = text;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add("mvd-toast-visible"), 10);
    setTimeout(() => {
      toast.classList.remove("mvd-toast-visible");
      setTimeout(() => toast.remove(), 250);
    }, 2400);
  }

  function findAudioInSubtree(root) {
    if (!root) return null;
    const audio = root.querySelector("audio");
    if (audio && (audio.currentSrc || audio.src)) {
      return audio.currentSrc || audio.src;
    }
    return null;
  }

  function attachButtonToPlayer(container, audioEl) {
    if (!container || container.getAttribute(PROCESSED_ATTR) === "1") return;
    if (container.querySelector(`.${BUTTON_CLASS}`)) return;

    container.setAttribute(PROCESSED_ATTR, "1");

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = BUTTON_CLASS;
    btn.title = "Tải ghi âm";
    btn.setAttribute("aria-label", "Tải ghi âm");
    btn.appendChild(createDownloadIcon());

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();

      let url = audioEl ? audioEl.currentSrc || audioEl.src : null;
      if (!url) {
        url = findAudioInSubtree(container);
      }

      if (url) {
        const ext = guessExt(url);
        triggerDownload(url, ext, Date.now());
        showToast("Đang tải file ghi âm...");
        return;
      }

      // If audio hasn't loaded yet, click play briefly or prompt user
      const playBtn = container.querySelector(
        '[aria-label*="Play" i], [aria-label*="Phát" i], [role="button"]'
      );
      if (playBtn) {
        const prevCount = detectedAudios.length;
        playBtn.click();
        showToast("Đang lấy link ghi âm...");

        let attempts = 0;
        const timer = setInterval(() => {
          attempts++;
          const foundUrl =
            (audioEl && (audioEl.currentSrc || audioEl.src)) ||
            findAudioInSubtree(container) ||
            (detectedAudios.length > prevCount ? detectedAudios[0].url : null);

          if (foundUrl) {
            clearInterval(timer);
            // Pause if we auto-played
            if (audioEl && !audioEl.paused) {
              audioEl.pause();
            }
            triggerDownload(foundUrl, guessExt(foundUrl), Date.now());
            showToast("Đang tải file ghi âm...");
          } else if (attempts >= 15) {
            clearInterval(timer);
            showToast("Hãy bấm Phát ghi âm rồi thử tải lại (hoặc mở Popup).");
          }
        }, 200);
      } else {
        showToast("Hãy bấm Phát ghi âm trước khi tải.");
      }
    });

    container.appendChild(btn);
  }

  function scanDom() {
    // Strategy 1: Direct <audio> elements
    document.querySelectorAll("audio").forEach((audio) => {
      const src = audio.currentSrc || audio.src;
      if (src) {
        registerAudio({
          url: src,
          ext: guessExt(src),
          duration: Number.isFinite(audio.duration) ? audio.duration : null,
          timestamp: Date.now()
        });
      }

      // Find nearest player container
      const container =
        audio.closest('[role="region"]') ||
        audio.closest('[role="group"]') ||
        audio.parentElement;
      if (container && container !== document.body) {
        attachButtonToPlayer(container, audio);
      }
    });

    // Strategy 2: Messenger voice clip play buttons (even before <audio> is mounted)
    const playSelectors = [
      'div[aria-label="Play"] ',
      '[role="button"][aria-label*="Play" i]',
      '[role="button"][aria-label*="Phát" i]',
      '[role="button"][aria-label*="voice" i]',
      '[role="button"][aria-label*="ghi âm" i]',
      '[role="button"][aria-label*="tin nhắn thoại" i]'
    ];

    document.querySelectorAll(playSelectors.join(",")).forEach((playBtn) => {
      const label = (playBtn.getAttribute("aria-label") || "").toLowerCase();
      // Avoid matching video play buttons or unrelated buttons
      const row = playBtn.closest('[role="row"]') || playBtn.closest('[role="gridcell"]');
      if (!row) return;

      // Check if it looks like a voice message (has duration text like 0:05 or waveform/slider)
      const hasSlider = row.querySelector('[role="slider"], [aria-valuemax]');
      const hasDurationText = /\b\d{1,2}:\d{2}\b/.test(row.textContent || "");
      const isExplicitVoice =
        label.includes("voice") ||
        label.includes("ghi âm") ||
        label.includes("tin nhắn thoại") ||
        label.includes("audio");

      if (!hasSlider && !hasDurationText && !isExplicitVoice) return;

      const playerBox =
        playBtn.closest('[role="group"]') ||
        playBtn.parentElement?.parentElement ||
        playBtn.parentElement;

      if (playerBox && !playerBox.querySelector(`.${BUTTON_CLASS}`)) {
        const audioEl = row.querySelector("audio");
        attachButtonToPlayer(playerBox, audioEl);
      }
    });
  }

  // Listen to interceptor messages
  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source === INTERCEPTOR_TAG && event.data.type === "AUDIO_DETECTED") {
      registerAudio(event.data);
    }
  });

  // Listen to popup messages (e.g. blob download)
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === "DOWNLOAD_BLOB_FROM_POPUP" && msg.url) {
      triggerDownload(msg.url, msg.ext, Date.now());
    }
  });

  // Initial scan + MutationObserver
  scanDom();
  const observer = new MutationObserver(() => {
    scanDom();
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true
  });
})();
