window.sphereJarvisExtensionPresent = true;
window.addEventListener('message', (event) => {
  if (event.source !== window) return;
  const data = event.data;
  if (data?.source !== 'sphere-jarvis' || data?.type !== 'EXECUTE_ACTION') return;

  chrome.storage.local.set({ sphere_pending_action: data });

  chrome.runtime.sendMessage({ ...data, type: 'QUEUE_ACTION' });
});
