// Copyright (c) Thanh Duy-Steve Author (@thanhduykx) - original contributions. https://github.com/thanhduykx
(() => {
  "use strict";

  const listEl = document.getElementById("list");
  const emptyEl = document.getElementById("empty");
  const clearBtn = document.getElementById("clearBtn");

  let activeTabId = null;

  function formatTime(ts) {
    const d = new Date(ts || Date.now());
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });
  }

  function formatDuration(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return null;
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function render(audios) {
    listEl.innerHTML = "";
    if (!audios || audios.length === 0) {
      emptyEl.style.display = "block";
      return;
    }
    emptyEl.style.display = "none";

    audios.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "item";

      const info = document.createElement("div");
      info.className = "item-info";

      const title = document.createElement("div");
      title.className = "item-title";
      title.textContent = `Ghi âm #${audios.length - idx} (.${item.ext || "m4a"})`;

      const meta = document.createElement("div");
      meta.className = "item-meta";
      const dur = formatDuration(item.duration);
      meta.textContent = dur
        ? `${formatTime(item.timestamp)} • ${dur}`
        : `${formatTime(item.timestamp)}`;

      info.appendChild(title);
      info.appendChild(meta);

      const btn = document.createElement("button");
      btn.className = "dl-btn";
      btn.textContent = "Tải về";
      btn.addEventListener("click", () => {
        if (item.url.startsWith("blob:")) {
          chrome.tabs.sendMessage(activeTabId, {
            type: "DOWNLOAD_BLOB_FROM_POPUP",
            url: item.url,
            ext: item.ext
          });
        } else {
          chrome.runtime.sendMessage({
            type: "DOWNLOAD_AUDIO",
            url: item.url,
            ext: item.ext,
            timestamp: item.timestamp
          });
        }
      });

      row.appendChild(info);
      row.appendChild(btn);
      listEl.appendChild(row);
    });
  }

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab) return;
    activeTabId = tab.id;

    chrome.runtime.sendMessage({ type: "GET_AUDIOS", tabId: activeTabId }, (res) => {
      render(res?.audios || []);
    });
  });

  clearBtn.addEventListener("click", () => {
    if (activeTabId == null) return;
    chrome.runtime.sendMessage({ type: "CLEAR_AUDIOS", tabId: activeTabId }, () => {
      render([]);
    });
  });
})();
