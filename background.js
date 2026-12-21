// Copyright (c) Thanh Duy-Steve Author (@thanhduykx) - original contributions. https://github.com/thanhduykx
(() => {
  "use strict";

  const tabAudios = new Map(); // tabId -> Array<{ id, url, ext, duration, timestamp, label }>

  function sanitizeFilename(name) {
    return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
  }

  function formatTimestamp(ts) {
    const d = new Date(ts || Date.now());
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(
      d.getHours()
    )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  }

  function addAudio(tabId, item) {
    if (tabId == null) return;
    const list = tabAudios.get(tabId) || [];
    if (list.some((x) => x.url === item.url)) return;
    const entry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      url: item.url,
      ext: item.ext || "m4a",
      duration: item.duration || null,
      timestamp: item.timestamp || Date.now(),
      label: item.label || null
    };
    list.unshift(entry);
    if (list.length > 50) list.pop();
    tabAudios.set(tabId, list);
  }

  chrome.tabs.onRemoved.addListener((tabId) => {
    tabAudios.delete(tabId);
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === "loading" && changeInfo.url) {
      // Keep or reset only if navigating away from messenger/facebook
      const u = changeInfo.url.toLowerCase();
      if (!u.includes("messenger.com") && !u.includes("facebook.com")) {
        tabAudios.delete(tabId);
      }
    }
  });

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || !msg.type) return;

    if (msg.type === "REGISTER_AUDIO") {
      const tabId = sender.tab?.id;
      addAudio(tabId, msg.payload);
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === "GET_AUDIOS") {
      const tabId = msg.tabId;
      sendResponse({ audios: tabAudios.get(tabId) || [] });
      return;
    }

    if (msg.type === "CLEAR_AUDIOS") {
      if (msg.tabId != null) tabAudios.delete(msg.tabId);
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === "DOWNLOAD_AUDIO") {
      const { url, ext, timestamp } = msg;
      if (!url) {
        sendResponse({ ok: false, error: "Missing URL" });
        return;
      }

      const filename = sanitizeFilename(
        `messenger-voice-${formatTimestamp(timestamp)}.${ext || "m4a"}`
      );

      chrome.downloads.download(
        {
          url,
          filename,
          saveAs: false
        },
        (downloadId) => {
          if (chrome.runtime.lastError) {
            sendResponse({
              ok: false,
              error: chrome.runtime.lastError.message
            });
          } else {
            sendResponse({ ok: true, downloadId, filename });
          }
        }
      );
      return true; // async response
    }
  });
})();
