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

function clickFirstProduct() {
  const selectors = [
    '[data-component-type="s-search-result"] h2 a',
    '.s-result-item h2 a',
    'a.a-link-normal.s-no-outline',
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

function clickAddToCart() {
  const selectors = [
    '#add-to-cart-button',
    '#add-to-cart-button-ubb',
    'input[name="submit.add-to-cart"]',
    '#submit.add-to-cart',
    '[data-action="add-to-cart"]',
    '#addToCart',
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

async function handleAction(action) {
  if (action.action !== 'add_to_cart') return;

  if (window.location.pathname.includes('/s') || window.location.search.includes('k=')) {
    await waitForElement('[data-component-type="s-search-result"]', 6000);
    if (clickFirstProduct()) {
      setTimeout(() => {
        waitForElement('#add-to-cart-button, #add-to-cart-button-ubb, input[name="submit.add-to-cart"]', 8000)
          .then(() => clickAddToCart());
      }, 3000);
    }
  } else {
    setTimeout(clickAddToCart, 2000);
  }
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.source === 'sphere-jarvis') {
    handleAction(message);
  }
});

chrome.storage.local.get('sphere_pending_action', (result) => {
  const pending = result.sphere_pending_action;
  if (pending && pending.action === 'add_to_cart' && window.location.hostname.includes('amazon.')) {
    handleAction(pending);
    chrome.storage.local.remove('sphere_pending_action');
  }
});
