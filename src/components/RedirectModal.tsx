import { useEffect, useState } from 'react';
import { ExternalLink, Compass, ShieldAlert, ArrowRight, X, Globe, Maximize2 } from 'lucide-react';
import { playChime } from '../utils/audio';

interface RedirectModalProps {
  url: string;
  onCancel: () => void;
}

export default function RedirectModal({ url, onCancel }: RedirectModalProps) {
  const [hasTriedAutoLaunch, setHasTriedAutoLaunch] = useState(false);

  // Parse hostname for neat rendering
  let hostname = 'external-gateway';
  try {
    hostname = new URL(url).hostname;
  } catch (e) {
    hostname = url;
  }

  const handleLaunch = () => {
    playChime('success');
    
    // Attempt standard new window/tab popup
    const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
    
    // Fallback: Use anchor tag click
    if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
    
    onCancel();
  };

  useEffect(() => {
    if (!hasTriedAutoLaunch) {
      setHasTriedAutoLaunch(true);
      // Attempt auto popup on mount
      handleLaunch();
    }
  }, [hasTriedAutoLaunch]);

  return (
    <div id="redirect-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg win2k-panel p-6 overflow-hidden shadow-2xl border-2 border-slate-500">
        
        {/* Iridescent background glow decoration */}
        <div className="absolute -top-12 -left-12 w-48 h-48 rounded-full bg-cyan-400/30 blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-48 h-48 rounded-full bg-purple-400/30 blur-2xl pointer-events-none" />

        {/* Closing "X" Button */}
        <button 
          onClick={() => {
            playChime('stop');
            onCancel();
          }}
          className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-slate-200/50 text-slate-500 hover:text-slate-800 transition cursor-pointer"
          aria-label="Cancel redirect"
        >
          <X size={18} />
        </button>

        {/* Y2K Header Grid Deco */}
        <div className="flex items-center justify-between border-b border-slate-300/60 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <Globe className="text-cyan-600 animate-spin" style={{ animationDuration: '8s' }} size={18} />
            <span className="font-mono text-[11px] tracking-widest text-slate-700 font-bold uppercase">Sphere Gateway Portal</span>
          </div>
          <span className="font-mono text-[10px] bg-cyan-100 text-cyan-800 px-2 py-0.5 rounded border border-cyan-300 font-semibold">SITE READY</span>
        </div>

        {/* Body content */}
        <div className="text-center relative">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-cyan-100 border border-cyan-300 shadow-sm mb-3">
            <ExternalLink size={26} className="text-cyan-700 animate-bounce" />
          </div>

          <h3 className="font-display text-lg font-bold text-slate-900 tracking-tight mb-1">
            Launching Target Website
          </h3>
          
          <div className="inline-block max-w-full px-3 py-1.5 bg-slate-100 border border-slate-300 rounded-lg font-mono text-xs text-cyan-800 truncate mb-4 font-semibold">
            {hostname}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed mb-5">
            JARVIS has initialized your action. If your browser blocked the tab pop-up, click the button below to open the website directly!
          </p>

          {/* Action buttons */}
          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleLaunch}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-display font-bold text-sm tracking-wide transition shadow-lg shadow-cyan-300/50 hover:shadow-cyan-400/50 hover:-translate-y-0.5 cursor-pointer"
            >
              <span>POP UP SITE NOW</span>
              <ArrowRight size={18} />
            </button>
            
            <button
              onClick={() => {
                playChime('stop');
                onCancel();
              }}
              className="w-full py-2 px-4 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              Dismiss Window
            </button>
          </div>
        </div>

        {/* Footer decor */}
        <div className="mt-5 pt-3 border-t border-slate-300/40 flex justify-center items-center gap-1.5 font-mono text-[9px] text-slate-500">
          <ShieldAlert size={11} />
          <span>AUTONOMOUS GATEWAY • POPUP CONTROL ACTIVE</span>
        </div>
      </div>
    </div>
  );
}

