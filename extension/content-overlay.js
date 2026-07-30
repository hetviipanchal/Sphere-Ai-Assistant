(function () {
  if (document.getElementById('sphere-jarvis-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'sphere-jarvis-overlay';
  overlay.style.position = 'fixed';
  overlay.style.bottom = '24px';
  overlay.style.right = '24px';
  overlay.style.zIndex = '999999';
  overlay.style.width = '320px';
  overlay.style.maxWidth = 'calc(100vw - 32px)';
  overlay.style.borderRadius = '24px';
  overlay.style.boxShadow = '0 20px 70px rgba(15, 23, 42, 0.25)';
  overlay.style.backdropFilter = 'blur(16px)';
  overlay.style.background = 'rgba(12, 15, 24, 0.94)';
  overlay.style.color = '#f8fafc';
  overlay.style.fontFamily = 'Inter, ui-sans-serif, system-ui, sans-serif';
  overlay.style.fontSize = '13px';
  overlay.style.display = 'flex';
  overlay.style.flexDirection = 'column';
  overlay.style.padding = '16px';
  overlay.style.border = '1px solid rgba(148, 163, 184, 0.18)';
  overlay.style.minWidth = '240px';
  overlay.style.maxHeight = 'calc(100vh - 48px)';
  overlay.style.overflow = 'hidden';

  const header = document.createElement('div');
  header.style.display = 'flex';
  header.style.justifyContent = 'space-between';
  header.style.alignItems = 'center';
  header.style.marginBottom = '12px';

  const title = document.createElement('div');
  title.textContent = 'Sphere Assistant';
  title.style.fontWeight = '700';
  title.style.fontSize = '14px';

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.style.border = 'none';
  closeBtn.style.background = 'transparent';
  closeBtn.style.color = '#cbd5e1';
  closeBtn.style.fontSize = '18px';
  closeBtn.style.cursor = 'pointer';
  closeBtn.style.padding = '0';
  closeBtn.style.lineHeight = '1';
  closeBtn.addEventListener('click', () => overlay.remove());

  header.appendChild(title);
  header.appendChild(closeBtn);

  const statusLine = document.createElement('div');
  statusLine.style.display = 'flex';
  statusLine.style.justifyContent = 'space-between';
  statusLine.style.alignItems = 'center';
  statusLine.style.marginBottom = '12px';

  const statusLabel = document.createElement('span');
  statusLabel.textContent = 'Ready for command';
  statusLabel.style.color = '#cbd5e1';
  statusLabel.style.fontSize = '12px';

  const statusDot = document.createElement('span');
  statusDot.style.display = 'inline-block';
  statusDot.style.width = '10px';
  statusDot.style.height = '10px';
  statusDot.style.borderRadius = '50%';
  statusDot.style.background = '#10b981';

  statusLine.appendChild(statusLabel);
  statusLine.appendChild(statusDot);

  const messageArea = document.createElement('div');
  messageArea.style.marginBottom = '12px';
  messageArea.style.padding = '12px';
  messageArea.style.borderRadius = '18px';
  messageArea.style.background = 'rgba(15, 23, 42, 0.75)';
  messageArea.style.minHeight = '90px';
  messageArea.style.overflowY = 'auto';
  messageArea.style.maxHeight = '140px';
  messageArea.style.whiteSpace = 'pre-wrap';
  messageArea.style.color = '#e2e8f0';
  messageArea.textContent = 'Speak or type a command. Actions open in a new tab.';

  const form = document.createElement('form');
  form.style.display = 'flex';
  form.style.gap = '8px';
  form.style.marginBottom = '12px';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Type your command...';
  input.style.flex = '1';
  input.style.borderRadius = '14px';
  input.style.border = '1px solid rgba(148, 163, 184, 0.24)';
  input.style.padding = '10px 12px';
  input.style.background = 'rgba(15, 23, 42, 0.8)';
  input.style.color = '#f8fafc';
  input.style.outline = 'none';
  input.style.fontSize = '13px';

  const sendButton = document.createElement('button');
  sendButton.type = 'submit';
  sendButton.textContent = 'Send';
  sendButton.style.border = 'none';
  sendButton.style.padding = '10px 14px';
  sendButton.style.borderRadius = '14px';
  sendButton.style.background = '#22c55e';
  sendButton.style.color = '#081c15';
  sendButton.style.fontWeight = '700';
  sendButton.style.cursor = 'pointer';

  form.appendChild(input);
  form.appendChild(sendButton);

  const actionRow = document.createElement('div');
  actionRow.style.display = 'flex';
  actionRow.style.gap = '8px';
  actionRow.style.alignItems = 'center';
  actionRow.style.justifyContent = 'space-between';
  actionRow.style.marginBottom = '10px';

  const micButton = document.createElement('button');
  micButton.type = 'button';
  micButton.textContent = 'Start mic';
  micButton.style.flex = '1';
  micButton.style.border = 'none';
  micButton.style.padding = '10px 14px';
  micButton.style.borderRadius = '14px';
  micButton.style.background = '#0ea5e9';
  micButton.style.color = '#eff6ff';
  micButton.style.fontWeight = '700';
  micButton.style.cursor = 'pointer';

  const clearButton = document.createElement('button');
  clearButton.type = 'button';
  clearButton.textContent = 'Clear';
  clearButton.style.border = '1px solid rgba(148, 163, 184, 0.32)';
  clearButton.style.padding = '10px 14px';
  clearButton.style.borderRadius = '14px';
  clearButton.style.background = 'rgba(15, 23, 42, 0.7)';
  clearButton.style.color = '#cbd5e1';
  clearButton.style.cursor = 'pointer';

  // Continue listening toggle (persisted)
  const continueWrapper = document.createElement('div');
  continueWrapper.style.display = 'flex';
  continueWrapper.style.alignItems = 'center';
  continueWrapper.style.gap = '8px';

  const continueLabel = document.createElement('label');
  continueLabel.textContent = 'Continue listening';
  continueLabel.style.fontSize = '12px';
  continueLabel.style.color = '#cbd5e1';

  const continueToggle = document.createElement('input');
  continueToggle.type = 'checkbox';
  continueToggle.style.width = '18px';
  continueToggle.style.height = '18px';
  continueToggle.style.cursor = 'pointer';

  // Load persisted setting
  let continuousListening = false;
  try {
    const stored = localStorage.getItem('sphere_overlay_continuous');
    continuousListening = stored === '1';
    continueToggle.checked = continuousListening;
  } catch (e) {
    // ignore storage errors
  }

  continueToggle.addEventListener('change', () => {
    continuousListening = continueToggle.checked;
    try {
      localStorage.setItem('sphere_overlay_continuous', continuousListening ? '1' : '0');
    } catch (e) {}
  });

  continueWrapper.appendChild(continueToggle);
  continueWrapper.appendChild(continueLabel);

  actionRow.appendChild(continueWrapper);
  actionRow.appendChild(micButton);
  actionRow.appendChild(clearButton);


  const footer = document.createElement('div');
  footer.style.fontSize = '11px';
  footer.style.color = '#94a3b8';
  footer.style.lineHeight = '1.4';
  footer.textContent = 'Use the overlay to continue commands in this tab. If a required action opens a new site, it will open in another tab.';

  overlay.appendChild(header);
  overlay.appendChild(statusLine);
  overlay.appendChild(messageArea);
  overlay.appendChild(form);
  overlay.appendChild(actionRow);
  overlay.appendChild(footer);
  document.body.appendChild(overlay);

  let recognition = null;
  let listening = false;
  let sessionContext = { currentSite: '', lastSearchQuery: '', lastProduct: '', taskLabel: '' };
  let historyMessages = [];

  // Initialize from any pending action stored by the background when the tab was created
  try {
    chrome.storage.local.get('sphere_pending_action', (result) => {
      const action = result && result.sphere_pending_action;
      if (action) {
        if (action.session) sessionContext = action.session;
        if (action.history && Array.isArray(action.history)) {
          historyMessages = action.history.slice();
          // render recent history in the overlay
          historyMessages.forEach(m => {
            appendMessage(m.content, m.role === 'assistant');
          });
        }
        // If the pending action included speech text, show it
        if (action.speech) {
          appendMessage(action.speech, true);
        }
      }
    });
  } catch (e) {
    // ignore storage access errors
  }

  const updateStatus = (text, color = '#10b981') => {
    statusLabel.textContent = text;
    statusDot.style.background = color;
  };

  const appendMessage = (text, isAssistant = false) => {
    if (!text) return;
    const prefix = isAssistant ? 'Sphere: ' : 'You: ';
    const line = document.createElement('div');
    line.textContent = `${prefix}${text}`;
    line.style.marginTop = '8px';
    line.style.fontSize = '12px';
    line.style.color = isAssistant ? '#c7d2fe' : '#f8fafc';
    messageArea.appendChild(line);
    messageArea.scrollTop = messageArea.scrollHeight;
  };

  const openInNewTab = (url) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleAssistantResponse = (response) => {
    if (!response) {
      updateStatus('No response received', '#f87171');
      return;
    }
    if (response.error) {
      updateStatus('Error processing command', '#f87171');
      appendMessage(response.error, true);
      return;
    }

    const speech = response.speech || 'Command processed.';
    appendMessage(speech, true);
    // record assistant reply into history for multi-turn context
    try {
      historyMessages.push({ role: 'assistant', content: speech });
    } catch (e) {}
    updateStatus('Command executed', '#22c55e');

    if (response.site) {
      sessionContext.currentSite = response.site;
    }
    if (response.video_query) {
      sessionContext.lastSearchQuery = response.video_query;
    }
    if (response.product_query) {
      sessionContext.lastProduct = response.product_query;
    }
    if (response.task_label) {
      sessionContext.taskLabel = response.task_label;
    }

    if (response.action && response.action !== 'none' && response.url) {
      openInNewTab(response.url);
    }

    // Speak the assistant response and auto-resume mic if continuous
    if (window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(speech.replace(/[*_#`~[\]]/g, '').replace(/https?:\/\/\S+/g, 'link'));
        utter.onend = () => {
          if (continuousListening && micButton.dataset.active === 'true') {
            // ensure recognition exists
            if (!recognition) recognition = createRecognition();
            try {
              recognition.start();
            } catch (e) {}
          }
        };
        window.speechSynthesis.speak(utter);
      } catch (e) {
        // ignore speech errors
      }
    } else {
      // if speech synthesis not available, auto-resume listening when configured
      if (continuousListening && micButton.dataset.active === 'true') {
        if (!recognition) recognition = createRecognition();
        try { recognition.start(); } catch (e) {}
      }
    }
  };

  const sendCommand = (commandText) => {
    if (!commandText.trim()) return;
    appendMessage(commandText, false);
    // save user message to history for context
    try { historyMessages.push({ role: 'user', content: commandText }); } catch (e) {}
    input.value = '';
    updateStatus('Processing command...', '#fbbf24');

    const payload = {
      message: commandText,
      history: historyMessages,
      session: sessionContext,
    };

    chrome.runtime.sendMessage({ type: 'FETCH_CHAT', payload }, (response) => {
      if (chrome.runtime.lastError) {
        updateStatus('Extension error', '#f87171');
        appendMessage(chrome.runtime.lastError.message, true);
        return;
      }
      handleAssistantResponse(response);
    });
  };

  const createRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      listening = true;
      micButton.textContent = 'Listening...';
      updateStatus('Listening for voice command...', '#38bdf8');
    };

    rec.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      appendMessage(transcript, false);
      sendCommand(transcript);
    };

    rec.onerror = (event) => {
      console.warn('SpeechRecognition error:', event.error);
      updateStatus('Voice recognition error', '#f87171');
      listening = false;
      micButton.textContent = 'Start mic';
    };

    rec.onend = () => {
      listening = false;
      micButton.textContent = 'Start mic';
      // Auto-restart only if the mic toggle is active and continuous listening is enabled
      if (micButton.dataset.active === 'true' && continuousListening) {
        setTimeout(() => {
          try { rec.start(); } catch (e) {}
        }, 300);
      }
    };

    return rec;
  };

  // Listen for direct messages from background (e.g., queued action delivered to this tab)
  try {
    chrome.runtime.onMessage.addListener((message) => {
      if (message?.source === 'sphere-jarvis') {
        if (message.session) sessionContext = message.session;
        if (message.history && Array.isArray(message.history)) {
          historyMessages = message.history.slice();
          historyMessages.forEach(m => appendMessage(m.content, m.role === 'assistant'));
        }
        if (message.speech) appendMessage(message.speech, true);
      }
    });
  } catch (e) {}

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    sendCommand(value);
  });

  clearButton.addEventListener('click', () => {
    messageArea.textContent = 'Speak or type a command. Actions open in a new tab.';
    historyMessages = [];
    sessionContext = { currentSite: '', lastSearchQuery: '', lastProduct: '', taskLabel: '' };
    updateStatus('Ready for command', '#10b981');
  });

  micButton.addEventListener('click', () => {
    if (!recognition) {
      recognition = createRecognition();
      if (!recognition) {
        updateStatus('Microphone unavailable', '#f87171');
        return;
      }
    }

    const isActive = micButton.dataset.active === 'true';
    if (isActive) {
      micButton.dataset.active = 'false';
      micButton.textContent = 'Start mic';
      updateStatus('Voice listening stopped', '#94a3b8');
      recognition.abort();
      listening = false;
      return;
    }

    micButton.dataset.active = 'true';
    recognition.start();
  });

  // Allow clicking the overlay itself to keep it visible during navigation.
  overlay.addEventListener('mouseenter', () => {
    overlay.style.opacity = '1';
  });
})();
