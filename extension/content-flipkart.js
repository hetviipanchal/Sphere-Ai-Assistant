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
    'a._1fQZEK',
    'a.s1Q9rs',
    'a[href*="/p/"]',
    'div[data-id] a',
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
    'button[class*="QqFHMw"]',
    'button[class*="_2KpZ6l"]',
    'button:contains("ADD TO CART")',
    '#container button',
  ];

  for (const sel of selectors) {
    const buttons = document.querySelectorAll('button');
    for (const btn of buttons) {
      const text = btn.textContent?.toUpperCase() || '';
      if (text.includes('ADD TO CART') || text.includes('ADD TO BAG')) {
        btn.click();
        return true;
      }
    }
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

  if (window.location.pathname.includes('/search')) {
    await waitForElement('a[href*="/p/"]', 6000);
    if (clickFirstProduct()) {
      setTimeout(() => {
        waitForElement('button', 8000).then(() => clickAddToCart());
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
  if (pending && pending.action === 'add_to_cart' && window.location.hostname.includes('flipkart.com')) {
    handleAction(pending);
    chrome.storage.local.remove('sphere_pending_action');
  }
});
