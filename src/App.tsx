import { useEffect, useRef, useState } from 'react';
import { AssistantStatus, ChatMessage, VoiceAssistantSettings, ApiResponse, CornerPosition, SessionContext } from './types';
import SphereOrb from './components/SphereOrb';
import CommandLog from './components/CommandLog';
import AssistantFloat from './components/AssistantFloat';
import VideoOverlay from './components/VideoOverlay';
import RedirectModal from './components/RedirectModal';
import { playChime } from './utils/audio';
import { buildActionUrl, dispatchActionToExtension, extractYouTubeVideoId } from './utils/actionBridge';
import { 
  Sparkles, 
  HelpCircle, 
  Mic, 
  Volume2, 
  Cpu, 
  Moon, 
  Laptop, 
  Activity, 
  Sliders, 
  Compass,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

export default function App() {
  const [status, setStatus] = useState<AssistantStatus>('IDLE');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeUrl, setActiveUrl] = useState<string | null>(null);
  const [lastTaskLabel, setLastTaskLabel] = useState<string>('');
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(true);
  const [iframeRestrictionWarning, setIframeRestrictionWarning] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [cornerPosition, setCornerPosition] = useState<CornerPosition>('bottom-right');
  const [pendingRedirectUrl, setPendingRedirectUrl] = useState<string | null>(null);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [sessionContext, setSessionContext] = useState<SessionContext>({
    currentSite: '',
    lastSearchQuery: '',
    lastProduct: '',
    taskLabel: '',
  });

  // Voice Synthesis & Listening Settings
  const [settings, setSettings] = useState<VoiceAssistantSettings>({
    pitch: 1.0,
    rate: 1.0,
    volume: 1.0,
    voiceURI: '',
    continuous: true,
  });

  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  // Web Speech API references
  const recognitionRef = useRef<any>(null);
  const isCurrentlyRecognizing = useRef(false);
  const statusRef = useRef<AssistantStatus>('IDLE');

  // Real-time voice stream analyser for visualizer waves
  const [audioAnalyser, setAudioAnalyser] = useState<AnalyserNode | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);

  // Sync state ref to avoid closure issues in SpeechRecognition events
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Sync clock time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toUTCString().replace('GMT', 'UTC'));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Initialize Speech Synthesis Voices
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        setAvailableVoices(voices);
        // Default to a premium-sounding English voice (Google, Apple, Microsoft)
        const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('google')) || 
                             voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('natural')) ||
                             voices.find(v => v.lang.startsWith('en')) || 
                             voices[0];
        if (englishVoice) {
          setSettings(prev => ({ ...prev, voiceURI: englishVoice.voiceURI }));
        }
      };

      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  // Initialize Speech Recognition API
  useEffect(() => {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognitionClass) {
      setSpeechRecognitionSupported(false);
      return;
    }

    const rec = new SpeechRecognitionClass();
    rec.continuous = false; // We process per utterance for precision
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      isCurrentlyRecognizing.current = true;
    };

    rec.onresult = (event: any) => {
      const resultIndex = event.resultIndex;
      const speechTranscript = event.results[resultIndex][0].transcript;
      const confidence = event.results[resultIndex][0].confidence;
      
      console.log(`Speech heard: "${speechTranscript}" (Confidence: ${confidence})`);
      
      if (speechTranscript.trim()) {
        handleUserCommand(speechTranscript.trim());
      }
    };

    rec.onerror = (event: any) => {
      console.warn('Speech Recognition Error:', event.error);
      
      if (event.error === 'not-allowed') {
        setIframeRestrictionWarning(true);
      }
      
      // Auto-restart if we timed out in continuous mode
      if (event.error === 'no-speech' && settings.continuous && statusRef.current === 'LISTENING') {
        restartListeningWithDelay();
      } else if (statusRef.current === 'LISTENING') {
        setStatus('IDLE');
        stopMicrophoneVisualizer();
      }
    };

    rec.onend = () => {
      isCurrentlyRecognizing.current = false;
      
      // Auto-loop: If still in LISTENING state and continuous is true, restart listening
      if (settings.continuous && statusRef.current === 'LISTENING') {
        restartListeningWithDelay();
      }
    };

    recognitionRef.current = rec;

    // Cleanup
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, [settings.continuous]);

  // Audio mic streaming for real-time wave drawing
  const startMicrophoneVisualizer = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setAudioStream(stream);

      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        const audioCtx = new AudioCtxClass();
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 256;
        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);
        setAudioAnalyser(analyser);
      }
    } catch (err) {
      console.warn('Microphone visualization capture failed (permissions/iframe constraint):', err);
    }
  };

  const stopMicrophoneVisualizer = () => {
    if (audioStream) {
      audioStream.getTracks().forEach(track => track.stop());
      setAudioStream(null);
    }
    setAudioAnalyser(null);
  };

  const startListening = async () => {
    if (!recognitionRef.current) return;
    
    // Stop speaking if currently active
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    try {
      setStatus('LISTENING');
      playChime('start');
      await startMicrophoneVisualizer();
      
      if (!isCurrentlyRecognizing.current) {
        recognitionRef.current.start();
      }
    } catch (e) {
      console.error('Failed to start speech recognition:', e);
      setStatus('IDLE');
      stopMicrophoneVisualizer();
    }
  };

  const stopListening = () => {
    setStatus('STOPPED');
    playChime('stop');
    stopMicrophoneVisualizer();

    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  const restartListeningWithDelay = () => {
    // Avoid double-starting
    if (isCurrentlyRecognizing.current || statusRef.current !== 'LISTENING') return;
    
    setTimeout(() => {
      if (statusRef.current === 'LISTENING' && recognitionRef.current && !isCurrentlyRecognizing.current) {
        try {
          recognitionRef.current.start();
        } catch (e) {
          // Ignore state conflicts
        }
      }
    }, 400);
  };

  // Speaks the given text using speech synthesis
  const speakText = (text: string, onSpeechFinishedCallback?: () => void) => {
    if (!window.speechSynthesis) {
      if (onSpeechFinishedCallback) onSpeechFinishedCallback();
      return;
    }

    // Cancel any active Speech
    window.speechSynthesis.cancel();

    // Remove speech synthesis formatting like asterisks or Markdown
    const sanitizedText = text
      .replace(/[*_#`~[\]]/g, '')
      .replace(/https?:\/\/\S+/g, 'link');

    const utterance = new SpeechSynthesisUtterance(sanitizedText);
    
    // Configure voice properties
    if (settings.voiceURI) {
      const voice = availableVoices.find(v => v.voiceURI === settings.voiceURI);
      if (voice) utterance.voice = voice;
    }
    
    utterance.pitch = settings.pitch;
    utterance.rate = settings.rate;
    utterance.volume = settings.volume;

    utterance.onstart = () => {
      setStatus('SPEAKING');
      stopMicrophoneVisualizer(); // Don't record own speech
    };

    utterance.onend = () => {
      if (onSpeechFinishedCallback) {
        onSpeechFinishedCallback();
      } else if (settings.continuous) {
        // Automatically wake up microphone for next task
        startListening();
      } else {
        setStatus('IDLE');
      }
    };

    utterance.onerror = (e) => {
      console.warn('Speech synthesis utterance error:', e);
      if (onSpeechFinishedCallback) {
        onSpeechFinishedCallback();
      } else if (settings.continuous) {
        startListening();
      } else {
        setStatus('IDLE');
      }
    };

    window.speechSynthesis.speak(utterance);
  };

  // Opens a URL in a new browser tab or pre-opened window reference
  const openInNewTab = (url: string, preOpenedTab?: Window | null) => {
    let openedSuccessfully = false;

    // Try pre-opened tab reference first (bypasses async popup blocker)
    if (preOpenedTab && !preOpenedTab.closed) {
      try {
        preOpenedTab.location.href = url;
        preOpenedTab.focus();
        openedSuccessfully = true;
      } catch (e) {
        console.warn('Failed to redirect pre-opened tab:', e);
      }
    }

    // Direct window.open attempt if no pre-opened tab worked
    if (!openedSuccessfully) {
      try {
        const newWin = window.open(url, '_blank', 'noopener,noreferrer');
        if (newWin && !newWin.closed && typeof newWin.closed !== 'undefined') {
          newWin.focus();
          openedSuccessfully = true;
        } else {
          // Anchor tag click fallback
          const a = document.createElement('a');
          a.href = url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      } catch (err) {
        console.warn('Direct popup trigger error:', err);
      }
    }

    setActiveUrl(url);
    playChime('success');

    // Always ensure the interactive Site Gateway Popup Modal appears if the tab couldn't auto-open
    if (!openedSuccessfully) {
      setPendingRedirectUrl(url);
    }
  };

  const executeAssistantAction = (data: ApiResponse, preOpenedTab?: Window | null) => {
    if (!data.action || data.action === 'none' || !data.url) {
      if (preOpenedTab && !preOpenedTab.closed) {
        preOpenedTab.close();
      }
      return;
    }

    const finalUrl = buildActionUrl(
      data.action,
      data.url,
      data.video_query,
      data.product_query,
    );

    const extensionInstalled = (window as any).sphereJarvisExtensionPresent === true;
    if (extensionInstalled) {
      // send session and recent history so the overlay in the new tab continues context
      const recentHistory = messages.slice(-8).map(m => ({ role: m.role, content: m.content }));
      dispatchActionToExtension({
        action: data.action,
        url: finalUrl,
        videoQuery: data.video_query,
        productQuery: data.product_query,
        site: data.site,
        session: sessionContext,
        history: recentHistory,
      } as any);
    }
    
    // Trigger popup window / tab redirect
    openInNewTab(finalUrl, preOpenedTab);

    if (data.action === 'play_video') {
      const videoId = extractYouTubeVideoId(finalUrl);
      if (videoId) {
        setActiveVideoId(videoId);
      }
    }

    if (data.site || data.product_query || data.video_query) {
      setSessionContext(prev => ({
        currentSite: data.site || prev.currentSite,
        lastSearchQuery: data.video_query || data.product_query || prev.lastSearchQuery,
        lastProduct: data.product_query || prev.lastProduct,
        taskLabel: data.task_label || prev.taskLabel,
      }));
    }
  };

  // Main voice command processing hub
  const handleUserCommand = async (command: string) => {
    // Pre-open a blank tab synchronously on the user event tick so popup blocker allows navigation
    let preOpenedTab: Window | null = null;
    try {
      preOpenedTab = window.open('about:blank', '_blank');
    } catch {
      preOpenedTab = null;
    }

    // Add user message to log
    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: 'user',
      content: command,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };
    setMessages(prev => [...prev, userMsg]);

    // Check for explicit "Sphere stop" or "stop" commands locally for instant response
    const lowercaseCmd = command.toLowerCase();
    if (lowercaseCmd.includes('sphere stop') || lowercaseCmd === 'stop' || lowercaseCmd === 'stop sphere') {
      if (preOpenedTab && !preOpenedTab.closed) {
        preOpenedTab.close();
      }
      const stopReply = "Deactivating Sphere Voice Assistant core. Standby for reboot.";
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(),
        role: 'assistant',
        content: stopReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      };
      setMessages(prev => [...prev, assistantMsg]);
      speakText(stopReply, () => {
        stopListening();
      });
      return;
    }

    setStatus('THINKING');
    stopMicrophoneVisualizer(); // Stop visualizer during AI thought process
    if (recognitionRef.current) {
      recognitionRef.current.abort(); // Temporarily pause listening
    }

    try {
      // Assemble history with action context for multi-turn Jarvis tasks
      const historyPayload = [...messages.slice(-9), userMsg].map(msg => {
        if (msg.role === 'assistant' && msg.action && msg.action !== 'none' && msg.url) {
          return {
            role: msg.role,
            content: `${msg.content} [Action: ${msg.action} → ${msg.url}]`,
          };
        }
        return { role: msg.role, content: msg.content };
      });

      // Post to our API route
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: command,
          history: historyPayload,
          session: sessionContext,
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data: ApiResponse = await res.json();
      
      // Save assistant response
      const assistantMsg: ChatMessage = {
        id: Math.random().toString(),
        role: 'assistant',
        content: data.speech,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        action: data.action,
        url: data.url
      };
      setMessages(prev => [...prev, assistantMsg]);

      if (data.task_label) {
        setLastTaskLabel(data.task_label);
        setSessionContext(prev => ({ ...prev, taskLabel: data.task_label || prev.taskLabel }));
      }

      // Execute browser action — always pops up site tab or modal
      executeAssistantAction(data, preOpenedTab);

      // Speak assistant reply, then auto-resume listening if continuous
      speakText(data.speech);

    } catch (error: any) {
      if (preOpenedTab && !preOpenedTab.closed) {
        preOpenedTab.close();
      }
      console.error('Command processing failed:', error);
      const errMsg = "Apologies, my server frequency experienced an outage. Please try speaking again.";
      setMessages(prev => [...prev, {
        id: Math.random().toString(),
        role: 'assistant',
        content: errMsg,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      }]);
      speakText(errMsg, () => {
        if (settings.continuous) startListening();
      });
    }
  };

  const handleManualSendMessage = (text: string) => {
    // Treat typed commands exactly like spoken commands
    handleUserCommand(text);
  };

  const handleOrbToggle = () => {
    if (status === 'LISTENING' || status === 'SPEAKING' || status === 'THINKING') {
      stopListening();
    } else {
      startListening();
    }
  };

  const clearLog = () => {
    setMessages([]);
  };

  return (
    <div className="win2k-shell relative min-h-screen w-full flex flex-col font-sans select-none overflow-x-hidden text-black">
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_top_left,_#d8e5fc_0%,_#9db6e5_35%,_#8aa1cf_70%,_#6a81b6_100%)]" />

      {/* Windows 2000 app window */}
      <div className="win2k-window relative z-20 w-full max-w-7xl mx-auto mt-8 border border-slate-500 shadow-[4px_4px_0_rgba(0,0,0,0.18)]">
        <div className="win2k-titlebar flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-3">
            <div className="h-6 w-6 bg-white border border-slate-500 grid place-items-center text-[10px] font-bold">S</div>
            <div>
              <h1 className="font-sans text-base font-bold uppercase tracking-[0.06em]">Sphere JARVIS Core v2.0</h1>
              <p className="text-[11px] text-[#e5e5e5]">Windows 2000 Application Mode</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="win2k-button px-3 py-1 text-[11px]">_</button>
            <button className="win2k-button px-3 py-1 text-[11px]">◻</button>
            <button className="win2k-button px-3 py-1 text-[11px]">×</button>
          </div>
        </div>

        <div className="px-4 py-4">
        <div className="flex items-center gap-3">
          {/* Logo sphere */}
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-400 p-[1.5px] shadow-md shadow-cyan-200/40">
            <div className="w-full h-full rounded-full bg-white/70 backdrop-blur-md flex items-center justify-center font-display font-black text-slate-800 tracking-tighter text-sm">
              S●
            </div>
          </div>
          <div>
            <h1 className="font-display text-xl font-bold tracking-widest text-slate-900 flex items-center gap-1.5 uppercase">
              Sphere <span className="text-[10px] bg-slate-200/70 border border-slate-300/50 px-1.5 py-0.5 rounded font-mono text-slate-500 tracking-normal font-semibold">JARVIS Core v2.0</span>
            </h1>
            <p className="font-mono text-[9px] text-slate-500 uppercase tracking-widest">Autonomous Voice Matrix Interface</p>
          </div>
        </div>

        {/* Status Deck */}
        <div className="hidden md:flex items-center gap-4 font-mono text-[10px] text-slate-500">
          <div className="flex items-center gap-1.5 bg-white/40 border border-white/50 px-3 py-1.5 rounded-full shadow-sm">
            <Activity size={12} className="text-cyan-500 animate-pulse" />
            <span>SYSCLK: {currentTime || "SYNCING..."}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-white/40 border border-white/50 px-3 py-1.5 rounded-full shadow-sm">
            <Volume2 size={12} className="text-purple-500" />
            <span>SYNTH: OK</span>
          </div>
        </div>
        </div>

        {/* Warning Banners for sandbox limits */}
        <div className="relative z-20 w-full px-4 mt-4">
        {!speechRecognitionSupported && (
          <div className="p-4 bg-amber-50/80 backdrop-blur-md border border-amber-200 rounded-2xl flex gap-3 text-slate-700 text-xs shadow-sm shadow-amber-100/50">
            <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={16} />
            <div>
              <strong className="block font-semibold mb-0.5">Speech Recognition Restricted</strong>
              Your current browser does not support the Web Speech API. You can still fully use Sphere by typing your instructions in the bottom command panel!
            </div>
          </div>
        )}

        {iframeRestrictionWarning && (
          <div className="p-4 bg-cyan-50/90 backdrop-blur-md border border-cyan-200 rounded-2xl flex gap-3 text-slate-700 text-xs shadow-sm shadow-cyan-100/50">
            <HelpCircle className="text-cyan-600 shrink-0 mt-0.5" size={16} />
            <div>
              <strong className="block font-semibold mb-0.5">Iframe Permission Sandbox Detected</strong>
              Voice capture might be restricted within the embedded panel. If you don't hear chimes or if recognition times out, please 
              <a 
                href={window.location.href} 
                target="_blank" 
                rel="noreferrer"
                className="font-bold underline ml-1 text-cyan-700 hover:text-cyan-900 inline-flex items-center gap-0.5"
              >
                Open in new tab <ExternalLink size={10} />
              </a> to trigger mic prompts!
            </div>
          </div>
        )}
      </div>

      {/* Main Grid Dashboard */}
      <main className="relative z-20 flex-1 w-full max-w-7xl mx-auto px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch min-h-0">
        
        {/* Left Side: The Interactive Sphere Voice Orb */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-6 min-h-0">
          <SphereOrb 
            status={status} 
            onClick={handleOrbToggle}
            audioAnalyser={audioAnalyser}
          />

          {/* Quick Voice & Audio Control Panel */}
          <div className="win2k-panel p-6">
            <div className="flex items-center gap-2 border-b border-slate-300/20 pb-3 mb-4">
              <Sliders size={14} className="text-cyan-500" />
              <span className="font-display font-semibold text-xs tracking-wider uppercase text-slate-700">Audio Frequencies</span>
            </div>

            <div className="space-y-4">
              {/* Voice Choice */}
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] text-slate-500 block">Select Voice Synthesizer</label>
                <select
                  value={settings.voiceURI}
                  onChange={(e) => setSettings(prev => ({ ...prev, voiceURI: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-white/50 border border-slate-300/40 outline-none text-slate-700 font-mono"
                >
                  {availableVoices.length === 0 ? (
                    <option>Default System Voice</option>
                  ) : (
                    availableVoices.map(voice => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Voice Pitch slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[9px] text-slate-500">
                    <span>SYNTH PITCH</span>
                    <span>{settings.pitch.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.1"
                    value={settings.pitch}
                    onChange={(e) => setSettings(prev => ({ ...prev, pitch: parseFloat(e.target.value) }))}
                    className="w-full accent-cyan-400 bg-slate-200/50 h-1 rounded-full cursor-pointer"
                  />
                </div>

                {/* Voice Rate slider */}
                <div className="space-y-1.5">
                  <div className="flex justify-between font-mono text-[9px] text-slate-500">
                    <span>SYNTH RATE</span>
                    <span>{settings.rate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.1"
                    value={settings.rate}
                    onChange={(e) => setSettings(prev => ({ ...prev, rate: parseFloat(e.target.value) }))}
                    className="w-full accent-purple-400 bg-slate-200/50 h-1 rounded-full cursor-pointer"
                  />
                </div>
              </div>

              {/* Continuous Listening Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/40">
                <div className="space-y-0.5">
                  <span className="font-display font-semibold text-xs text-slate-700 block">Continuous Mode</span>
                  <span className="font-mono text-[9px] text-slate-400 block">Auto-resumes microphone after speaking</span>
                </div>
                <button
                  onClick={() => {
                    playChime('click');
                    setSettings(prev => ({ ...prev, continuous: !prev.continuous }));
                  }}
                  className={`w-12 h-6.5 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                    settings.continuous ? 'bg-cyan-400 justify-end' : 'bg-slate-200 justify-start'
                  }`}
                  aria-label="Toggle continuous listening"
                >
                  <span className="w-4.5 h-4.5 rounded-full bg-white shadow-sm" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Command Terminal Log */}
        <section className="lg:col-span-7 min-h-0 h-[600px] lg:h-auto">
          <CommandLog 
            messages={messages}
            onSendMessage={handleManualSendMessage}
            onClearLog={clearLog}
            isThinking={status === 'THINKING'}
          />
        </section>

      </main>
      </div>

      {/* Floating corner JARVIS session widget for continuous commands */}
      <AssistantFloat
        status={status}
        continuous={settings.continuous}
        onToggleContinuous={() => setSettings(prev => ({ ...prev, continuous: !prev.continuous }))}
        onToggleListening={handleOrbToggle}
        onSendCommand={handleManualSendMessage}
        lastTaskLabel={lastTaskLabel}
        lastOpenedUrl={activeUrl}
        cornerPosition={cornerPosition}
        onCornerChange={setCornerPosition}
        sessionContext={sessionContext}
      />

      {pendingRedirectUrl && (
        <RedirectModal
          url={pendingRedirectUrl}
          onCancel={() => {
            setPendingRedirectUrl(null);
            setActiveUrl(pendingRedirectUrl);
          }}
        />
      )}

      {activeVideoId && (
        <VideoOverlay
          videoId={activeVideoId}
          title={sessionContext.lastSearchQuery}
          onClose={() => setActiveVideoId(null)}
        />
      )}

      {/* Y2K System Footer line details */}
      <footer className="relative z-20 w-full text-center py-6 font-mono text-[9px] text-slate-400 border-t border-slate-300/20 max-w-7xl mx-auto px-6">
        <span>SPHERE VIRTUAL TERMINAL AGENT • OPERATIONAL IN SANDBOX ENVIRONMENT • SECURED WITH ENCRYPTION KEY SEC_G3W</span>
      </footer>
    </div>
  );
}
