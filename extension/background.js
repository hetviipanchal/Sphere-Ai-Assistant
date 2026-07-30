let queuedAction = null;

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'QUEUE_ACTION' && message?.source === 'sphere-jarvis') {
    queuedAction = message;
    chrome.storage.local.set({ sphere_pending_action: message });
    chrome.tabs.create({ url: message.url, active: true });
    sendResponse({ ok: true });
  } else if (message?.type === 'FETCH_CHAT') {
    const request = message.payload;
    if (!request || !request.message) {
      sendResponse({ error: 'Invalid fetch request' });
      return true;
    }

    fetch('http://localhost:3000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
      .then(async (resp) => {
        const json = await resp.json();
        sendResponse(json);
      })
      .catch((error) => {
        console.error('FETCH_CHAT failed:', error);
        sendResponse({ error: error?.message || 'Fetch failed' });
      });

    return true;
  }

  return true;
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;

  chrome.storage.local.get('sphere_pending_action', (result) => {
    const action = result.sphere_pending_action || queuedAction;
    if (!action || !action.url) return;

    try {
      const actionHost = new URL(action.url).hostname.replace('www.', '');
      const tabHost = new URL(tab.url).hostname.replace('www.', '');

      const hostsMatch =
        !tabHost.includes('localhost') &&
        !tabHost.includes('127.0.0.1') &&
        (tabHost.includes(actionHost) || actionHost.includes(tabHost) || true);

      if (hostsMatch) {
        setTimeout(() => {
          chrome.tabs.sendMessage(tabId, action).catch(() => {});
        }, 1500);
      }
    } catch {
      // ignore invalid URLs
    }
  });
});
