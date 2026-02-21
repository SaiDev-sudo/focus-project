/**
 * PostFocus - Keyboard Post Navigator
 * Content Script: Detects and navigates posts using keyboard shortcuts
 */

(function () {
  'use strict';

  // ─── State ───────────────────────────────────────────────────────────────
  let posts = [];
  let currentIndex = -1;
  let isEnabled = true;
  let settings = {
    keyNext: 'j',
    keyPrev: 'k',
    keyOpen: 'Enter',
    useArrowKeys: true,
    scrollBehavior: 'smooth',
    highlightColor: '#3b82f6',
    dimBackground: true,
  };

  // ─── Post Selectors (ordered by specificity) ─────────────────────────────
  const POST_SELECTORS = [
    // Twitter / X
    '[data-testid="tweet"]',
    '[data-testid="tweetText"]',
    // Reddit
    '[data-testid="post-container"]',
    '.Post',
    'shreddit-post',
    // LinkedIn
    '.feed-shared-update-v2',
    '.occludable-update',
    // Facebook
    '[data-pagelet*="FeedUnit"]',
    '[role="article"]',
    // Hacker News
    '.athing',
    // Generic article/post patterns
    'article',
    '.post',
    '.card',
    '.feed-item',
    '.story',
    '[data-post-id]',
    '[data-article-id]',
    '.entry',
    '.item',
  ];

  // ─── Utility ──────────────────────────────────────────────────────────────
  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    const style = window.getComputedStyle(el);
    return (
      rect.width > 0 &&
      rect.height > 50 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      style.opacity !== '0'
    );
  }

  function isInViewport(el) {
    const rect = el.getBoundingClientRect();
    return rect.top >= -rect.height && rect.bottom <= window.innerHeight + rect.height;
  }

  function getScrollParent(el) {
    let current = el.parentElement;
    while (current) {
      const overflow = window.getComputedStyle(current).overflowY;
      if (overflow === 'auto' || overflow === 'scroll') return current;
      current = current.parentElement;
    }
    return window;
  }

  // ─── Toast Notification ──────────────────────────────────────────────────
  function showToast(message) {
    const existing = document.getElementById('postfocus-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'postfocus-toast';
    toast.className = 'postfocus-toast';
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.classList.add('postfocus-toast--visible');
    });

    setTimeout(() => {
      toast.classList.remove('postfocus-toast--visible');
      setTimeout(() => toast.remove(), 300);
    }, 1800);
  }

  // ─── HUD Indicator ──────────────────────────────────────────────────────
  let hud = null;
  function createHUD() {
    if (document.getElementById('postfocus-hud')) return;
    hud = document.createElement('div');
    hud.id = 'postfocus-hud';
    hud.className = 'postfocus-hud';
    document.body.appendChild(hud);
  }

  function updateHUD() {
    if (!hud) return;
    if (posts.length === 0 || currentIndex === -1) {
      hud.classList.remove('postfocus-hud--visible');
      return;
    }
    hud.textContent = `${currentIndex + 1} / ${posts.length}`;
    hud.classList.add('postfocus-hud--visible');
  }

  // ─── Post Detection ───────────────────────────────────────────────────────
  function detectPosts() {
    let found = [];

    for (const selector of POST_SELECTORS) {
      try {
        const elements = document.querySelectorAll(selector);
        if (elements.length >= 2) {
          const visible = Array.from(elements).filter(isVisible);
          if (visible.length >= 2) {
            // Deduplicate: remove nested elements
            const deduped = visible.filter(el => {
              return !visible.some(other => other !== el && other.contains(el));
            });
            if (deduped.length >= 2) {
              found = deduped;
              break;
            }
          }
        }
      } catch (e) {
        // Invalid selector, skip
      }
    }

    if (found.length === 0) {
      // Fallback: look for repeating patterns
      found = detectByRepetition();
    }

    posts = found.sort((a, b) => {
      const aRect = a.getBoundingClientRect();
      const bRect = b.getBoundingClientRect();
      return (aRect.top + window.scrollY) - (bRect.top + window.scrollY);
    });

    return posts;
  }

  function detectByRepetition() {
    const allElements = document.querySelectorAll('div, section, li');
    const classCounts = {};

    allElements.forEach(el => {
      const key = el.className;
      if (!key || key.length < 3) return;
      classCounts[key] = (classCounts[key] || []);
      classCounts[key].push(el);
    });

    let bestGroup = [];
    for (const [, elements] of Object.entries(classCounts)) {
      const visible = elements.filter(isVisible);
      const big = visible.filter(el => {
        const rect = el.getBoundingClientRect();
        return rect.height > 80 && rect.width > 200;
      });
      if (big.length > bestGroup.length && big.length >= 3) {
        // Ensure not nested
        const deduped = big.filter(el => !big.some(o => o !== el && o.contains(el)));
        if (deduped.length > bestGroup.length) bestGroup = deduped;
      }
    }

    return bestGroup;
  }

  // ─── Focus Logic ──────────────────────────────────────────────────────────
  function clearFocus() {
    document.querySelectorAll('.postfocus-active').forEach(el => {
      el.classList.remove('postfocus-active');
    });
    document.body.classList.remove('postfocus-dim-active');
  }

  function focusPost(index) {
    if (posts.length === 0) {
      detectPosts();
      if (posts.length === 0) {
        showToast('⚠️ No posts detected on this page');
        return;
      }
    }

    // Clamp index
    index = Math.max(0, Math.min(index, posts.length - 1));
    currentIndex = index;

    clearFocus();

    const post = posts[currentIndex];
    if (!post || !document.contains(post)) {
      detectPosts();
      currentIndex = Math.max(0, Math.min(index, posts.length - 1));
      if (posts.length === 0) return;
    }

    const target = posts[currentIndex];
    target.classList.add('postfocus-active');

    if (settings.dimBackground) {
      document.body.classList.add('postfocus-dim-active');
    }

    // Scroll into view
    const rect = target.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const postHeight = rect.height;
    const idealTop = Math.max(0, rect.top + window.scrollY - (viewportHeight / 2 - postHeight / 2));

    window.scrollTo({
      top: idealTop,
      behavior: settings.scrollBehavior,
    });

    updateHUD();
  }

  function navigateNext() {
    if (currentIndex === -1) {
      // Find first post in/near viewport
      detectPosts();
      if (posts.length === 0) {
        showToast('⚠️ No posts found on this page');
        return;
      }

      const scrollTop = window.scrollY;
      let closestIdx = 0;
      let closestDist = Infinity;

      posts.forEach((post, i) => {
        const rect = post.getBoundingClientRect();
        const dist = Math.abs(rect.top);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      });

      focusPost(closestIdx);
    } else {
      if (currentIndex < posts.length - 1) {
        focusPost(currentIndex + 1);
      } else {
        showToast('📭 Last post reached');
      }
    }
  }

  function navigatePrev() {
    if (currentIndex <= 0) {
      if (currentIndex === -1) {
        detectPosts();
        if (posts.length > 0) focusPost(0);
        else showToast('⚠️ No posts found on this page');
      } else {
        showToast('🔝 First post reached');
      }
      return;
    }
    focusPost(currentIndex - 1);
  }

  function openCurrentPost() {
    if (currentIndex === -1 || !posts[currentIndex]) return;
    const post = posts[currentIndex];
    const link = post.querySelector('a[href]') || post.closest('a[href]');
    if (link) {
      link.click();
    }
  }

  function exitFocus() {
    clearFocus();
    currentIndex = -1;
    hud && hud.classList.remove('postfocus-hud--visible');
    showToast('Focus mode off');
  }

  // ─── Keyboard Handler ────────────────────────────────────────────────────
  function handleKeydown(e) {
    if (!isEnabled) return;

    // Skip if user is typing in an input
    const tag = document.activeElement?.tagName.toLowerCase();
    if (['input', 'textarea', 'select', 'contenteditable'].includes(tag)) return;
    if (document.activeElement?.isContentEditable) return;

    const key = e.key.toLowerCase();

    // Next post
    if (
      key === settings.keyNext ||
      (settings.useArrowKeys && e.key === 'ArrowDown') ||
      (settings.useArrowKeys && e.key === 'ArrowRight')
    ) {
      e.preventDefault();
      navigateNext();
      return;
    }

    // Prev post
    if (
      key === settings.keyPrev ||
      (settings.useArrowKeys && e.key === 'ArrowUp') ||
      (settings.useArrowKeys && e.key === 'ArrowLeft')
    ) {
      e.preventDefault();
      navigatePrev();
      return;
    }

    // Open current post
    if (e.key === 'Enter' && currentIndex !== -1) {
      openCurrentPost();
      return;
    }

    // Exit focus with Escape
    if (e.key === 'Escape' && currentIndex !== -1) {
      exitFocus();
      return;
    }

    // Open link in new tab with 'o'
    if (key === 'o' && currentIndex !== -1) {
      const post = posts[currentIndex];
      const link = post?.querySelector('a[href]');
      if (link) {
        window.open(link.href, '_blank');
      }
      return;
    }
  }

  // ─── MutationObserver: re-detect posts on DOM change ────────────────────
  let redetectTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(redetectTimer);
    redetectTimer = setTimeout(() => {
      const prevCount = posts.length;
      detectPosts();
      if (posts.length !== prevCount && currentIndex !== -1) {
        currentIndex = -1;
        clearFocus();
      }
    }, 800);
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  // ─── Init ────────────────────────────────────────────────────────────────
  function init() {
    // Load settings
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.get('postfocusSettings', (data) => {
        if (data.postfocusSettings) {
          settings = { ...settings, ...data.postfocusSettings };
        }
      });
    }

    createHUD();
    detectPosts();
    document.addEventListener('keydown', handleKeydown, true);

    // Listen for messages from popup
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg.action === 'toggle') {
          isEnabled = !isEnabled;
          if (!isEnabled) exitFocus();
          showToast(isEnabled ? '✅ PostFocus enabled' : '⏸ PostFocus paused');
        }
        if (msg.action === 'updateSettings') {
          settings = { ...settings, ...msg.settings };
        }
        if (msg.action === 'redetect') {
          detectPosts();
          showToast(`🔍 Found ${posts.length} posts`);
        }
        if (msg.action === 'getPostCount') {
          return posts.length;
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
