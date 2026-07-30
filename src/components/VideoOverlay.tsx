import { X, Play } from 'lucide-react';
import { playChime } from '../utils/audio';

interface VideoOverlayProps {
  videoId: string;
  title?: string;
  onClose: () => void;
}

export default function VideoOverlay({ videoId, title, onClose }: VideoOverlayProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-md">
      <div className="relative w-full max-w-3xl win2k-panel border border-slate-500 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200/50 bg-white/30">
          <div className="flex items-center gap-2">
            <Play size={14} className="text-pink-500" />
            <span className="font-display text-xs font-bold text-slate-700 uppercase tracking-wide">
              JARVIS Media Player
            </span>
          </div>
          <button
            onClick={() => {
              playChime('stop');
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-slate-100/60 text-slate-500 transition cursor-pointer"
            aria-label="Close video player"
          >
            <X size={16} />
          </button>
        </div>

        {title && (
          <p className="px-5 py-2 font-mono text-[10px] text-slate-500 truncate">{title}</p>
        )}

        <div className="aspect-video w-full bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
            title={title || 'Video playback'}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <p className="px-5 py-3 font-mono text-[9px] text-slate-400 text-center">
          Video also opened in a new tab. Say another command anytime — JARVIS is still listening.
        </p>
      </div>
    </div>
  );
}
