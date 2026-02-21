/**
 * PostFocus Popup Script
 */
(function () {
  'use strict';

  const toggleBtn = document.getElementById('toggle-btn');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  const postCount = document.getElementById('post-count');
  const optArrows = document.getElementById('opt-arrows');
  const optDim = document.getElementById('opt-dim');
  const optSmooth = document.getElementById('opt-smooth');
  const btnScan = document.getElementById('btn-scan');
  const btnHelp = document.getElementById('btn-help');

  let isEnabled = true;
  let settings = {
    useArrowKeys: true,
    dimBackground: true,
    scrollBehavior: 'smooth',
  };

  // ─── Load saved settings ──────────────────────────────────────────────
  chrome.storage.sync.get(['postfocusSettings', 'postfocusEnabled'], (data) => {
    if (data.postfocusSettings) {
      settings = { ...settings, ...data.postfocusSettings };
    }
    if (typeof data.postfocusEnabled === 'boolean') {
      isEnabled = data.postfocusEnabled;
    }
    renderState();
  });

  function renderState() {
    toggleBtn.classList.toggle('active', isEnabled);
    statusDot.classList.toggle('active', isEnabled);
    statusText.textContent = isEnabled ? 'Active on this page' : 'Paused';
    optArrows.checked = settings.useArrowKeys;
    optDim.checked = settings.dimBackground;
    optSmooth.checked = settings.scrollBehavior === 'smooth';
  }

  // ─── Refresh post count from active tab ──────────────────────────────
  function refreshPostCount() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      chrome.scripting.executeScript(
        {
          target: { tabId: tabs[0].id },
          func: () => {
            // Count visible post elements using the same selectors
            const selectors = [
              '[data-testid="tweet"]',
              '.Post',
              'shreddit-post',
              '.feed-shared-update-v2',
              '[role="article"]',
              '.athing',
              'article',
            ];
            for (const sel of selectors) {
              try {
                const els = document.querySelectorAll(sel);
                const visible = Array.from(els).filter(el => {
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 50;
                });
                const deduped = visible.filter(el => !visible.some(o => o !== el && o.contains(el)));
                if (deduped.length >= 2) return deduped.length;
              } catch (e) {}
            }
            return 0;
          },
        },
        (results) => {
          if (results && results[0]) {
            const count = results[0].result || 0;
            postCount.textContent = `${count} post${count !== 1 ? 's' : ''}`;
          }
        }
      );
    });
  }

  // ─── Send message to content script ──────────────────────────────────
  function sendToContent(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {});
    });
  }

  function saveSettings() {
    chrome.storage.sync.set({ postfocusSettings: settings });
    sendToContent({ action: 'updateSettings', settings });
  }

  // ─── Event Listeners ─────────────────────────────────────────────────
  toggleBtn.addEventListener('click', () => {
    isEnabled = !isEnabled;
    chrome.storage.sync.set({ postfocusEnabled: isEnabled });
    sendToContent({ action: 'toggle' });
    renderState();
  });

  optArrows.addEventListener('change', () => {
    settings.useArrowKeys = optArrows.checked;
    saveSettings();
  });

  optDim.addEventListener('change', () => {
    settings.dimBackground = optDim.checked;
    saveSettings();
  });

  optSmooth.addEventListener('change', () => {
    settings.scrollBehavior = optSmooth.checked ? 'smooth' : 'instant';
    saveSettings();
  });

  btnScan.addEventListener('click', () => {
    sendToContent({ action: 'redetect' });
    btnScan.textContent = '⏳ Scanning…';
    setTimeout(() => {
      refreshPostCount();
      btnScan.textContent = '🔍 Scan Posts';
    }, 1200);
  });

  btnHelp.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://github.com/your-repo/postfocus#readme' });
  });

  // ─── Init ─────────────────────────────────────────────────────────────
  refreshPostCount();
})();
