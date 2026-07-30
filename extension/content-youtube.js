function waitForElement(selector, timeout = 8000) {
  return new Promise((resolve) => {
    const existing = document.querySelector(selector);
    if (existing) return resolve(existing);

    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => {
      observer.disconnect();
      resolve(document.querySelector(selector));
    }, timeout);
  });
}

function clickFirstVideo() {
  const selectors = [
    'ytd-video-renderer a#video-title',
    'a.yt-simple-endpoint.style-scope.ytd-video-renderer',
    '#contents ytd-video-renderer a#thumbnail',
    'a[href*="/watch?v="]',
  ];

  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el) {
      el.click();
      return true;
    }
  }
  return false;
}

function tryAutoplay() {
  const video = document.querySelector('video');
  if (video) {
    video.play().catch(() => {});
    return true;
  }
  const playBtn = document.querySelector('.ytp-play-button, button[aria-label="Play"]');
  if (playBtn) {
    playBtn.click();
    return true;
  }
  return false;
}

async function handleAction(action) {
  if (action.action === 'play_video') {
    if (window.location.pathname.includes('/results')) {
      await waitForElement('ytd-video-renderer a#video-title', 6000);
      clickFirstVideo();
      setTimeout(tryAutoplay, 2500);
    } else if (window.location.pathname.includes('/watch')) {
      setTimeout(tryAutoplay, 1500);
    }
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.source === 'sphere-jarvis') {
    handleAction(message);
  }
});

chrome.storage.local.get('sphere_pending_action', (result) => {
  const pending = result.sphere_pending_action;
  if (pending && pending.action === 'play_video' && window.location.hostname.includes('youtube.com')) {
    handleAction(pending);
    chrome.storage.local.remove('sphere_pending_action');
  }
});
