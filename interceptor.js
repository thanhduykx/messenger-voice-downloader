// Copyright (c) Thanh Duy-Steve Author (@thanhduykx) - original contributions. https://github.com/thanhduykx
(() => {
  "use strict";

  const SOURCE_TAG = "__MVD_INTERCEPTOR__";
  const seenUrls = new Set();
  const blobRegistry = new Map();

  function isLikelyAudioUrl(url) {
    if (!url || typeof url !== "string") return false;
    const lower = url.toLowerCase();
    if (lower.startsWith("blob:")) return true;
    const isFbHost =
      lower.includes("fbsbx.com") ||
      lower.includes("fbcdn.net") ||
      lower.includes("facebook.com") ||
      lower.includes("messenger.com");
    if (!isFbHost) return false;

    return (
      lower.includes("audioclip") ||
      lower.includes("audio") ||
      lower.includes(".mp4") ||
      lower.includes(".mp3") ||
      lower.includes(".aac") ||
      lower.includes(".m4a") ||
      lower.includes(".ogg") ||
      lower.includes(".wav") ||
      lower.includes(".webm")
    );
  }

  function guessExtension(url, mimeType) {
    if (mimeType) {
      const m = mimeType.toLowerCase();
      if (m.includes("mp4") || m.includes("m4a")) return "m4a";
      if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
      if (m.includes("aac")) return "aac";
      if (m.includes("ogg")) return "ogg";
      if (m.includes("wav")) return "wav";
      if (m.includes("webm")) return "webm";
    }
    if (url) {
      const clean = url.split("?")[0].toLowerCase();
      for (const ext of ["mp4", "m4a", "mp3", "aac", "ogg", "wav", "webm"]) {
        if (clean.endsWith("." + ext)) return ext === "mp4" ? "m4a" : ext;
      }
    }
    return "m4a";
  }

  function notifyContent(payload) {
    window.postMessage(
      {
        source: SOURCE_TAG,
        ...payload
      },
      "*"
    );
  }

  function recordUrl(url, extra = {}) {
    if (!url || typeof url !== "string") return;
    if (url.startsWith("blob:") && !blobRegistry.has(url)) {
      return;
    }
    if (!isLikelyAudioUrl(url)) return;
    if (seenUrls.has(url)) return;
    seenUrls.add(url);

    const blobInfo = blobRegistry.get(url);
    notifyContent({
      type: "AUDIO_DETECTED",
      url,
      ext: guessExtension(url, extra.mimeType || blobInfo?.type),
      duration: extra.duration || null,
      timestamp: Date.now()
    });
  }

  // 1. Track Blob URLs created for audio
  const origCreateObjectURL = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    const result = origCreateObjectURL.apply(this, arguments);
    try {
      if (obj instanceof Blob && obj.type && obj.type.startsWith("audio/")) {
        blobRegistry.set(result, { type: obj.type, size: obj.size });
        recordUrl(result, { mimeType: obj.type });
      }
    } catch (_) {}
    return result;
  };

  // 2. Hook HTMLMediaElement.prototype.play & src
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    try {
      const src = this.currentSrc || this.src;
      if (src && (this.tagName === "AUDIO" || isLikelyAudioUrl(src))) {
        recordUrl(src, {
          duration: Number.isFinite(this.duration) ? this.duration : null
        });
      }
    } catch (_) {}
    return origPlay.apply(this, arguments);
  };

  const srcDescriptor = Object.getOwnPropertyDescriptor(
    HTMLMediaElement.prototype,
    "src"
  );
  if (srcDescriptor && srcDescriptor.set) {
    Object.defineProperty(HTMLMediaElement.prototype, "src", {
      configurable: true,
      enumerable: srcDescriptor.enumerable,
      get: srcDescriptor.get,
      set: function (val) {
        try {
          if (val && (this.tagName === "AUDIO" || isLikelyAudioUrl(val))) {
            recordUrl(val);
          }
        } catch (_) {}
        return srcDescriptor.set.call(this, val);
      }
    });
  }

  // 3. Hook fetch for audio clips
  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const reqUrl = typeof args[0] === "string" ? args[0] : args[0]?.url;
      const contentType = res.headers?.get("content-type") || "";
      if (
        contentType.startsWith("audio/") ||
        (reqUrl && isLikelyAudioUrl(reqUrl))
      ) {
        recordUrl(res.url || reqUrl, { mimeType: contentType });
      }
    } catch (_) {}
    return res;
  };

  // 4. Handle blob download requests from content script
  window.addEventListener("message", (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.source === "__MVD_CONTENT__" && event.data.type === "DOWNLOAD_BLOB") {
      const { url, filename } = event.data;
      const a = document.createElement("a");
      a.href = url;
      a.download = filename || "messenger-voice.m4a";
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => a.remove(), 1000);
    }
  });
})();
