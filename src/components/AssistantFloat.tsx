import { useState, FormEvent } from 'react';

import { Mic, MicOff, Radio, ExternalLink, ChevronUp, Activity, Send, CornerDownRight, CornerDownLeft, CornerUpRight, CornerUpLeft } from 'lucide-react';

import { AssistantStatus, CornerPosition, SessionContext } from '../types';

import { playChime } from '../utils/audio';



interface AssistantFloatProps {

  status: AssistantStatus;

  continuous: boolean;

  onToggleContinuous: () => void;

  onToggleListening: () => void;

  onSendCommand: (text: string) => void;

  lastTaskLabel?: string;

  lastOpenedUrl?: string | null;

  cornerPosition: CornerPosition;

  onCornerChange: (corner: CornerPosition) => void;

  sessionContext?: SessionContext;

}



const CORNER_STYLES: Record<CornerPosition, string> = {

  'bottom-right': 'bottom-5 right-5 items-end',

  'bottom-left': 'bottom-5 left-5 items-start',

  'top-right': 'top-5 right-5 items-end',

  'top-left': 'top-5 left-5 items-start',

};



const CORNER_OPTIONS: { id: CornerPosition; icon: typeof CornerDownRight; label: string }[] = [

  { id: 'top-left', icon: CornerUpLeft, label: 'Top Left' },

  { id: 'top-right', icon: CornerUpRight, label: 'Top Right' },

  { id: 'bottom-left', icon: CornerDownLeft, label: 'Bottom Left' },

  { id: 'bottom-right', icon: CornerDownRight, label: 'Bottom Right' },

];



export default function AssistantFloat({

  status,

  continuous,

  onToggleContinuous,

  onToggleListening,

  onSendCommand,

  lastTaskLabel,

  lastOpenedUrl,

  cornerPosition,

  onCornerChange,

  sessionContext,

}: AssistantFloatProps) {

  const [expanded, setExpanded] = useState(false);

  const [quickCommand, setQuickCommand] = useState('');



  const isActive = status === 'LISTENING' || status === 'SPEAKING' || status === 'THINKING';



  let hostname = '';

  if (lastOpenedUrl) {

    try {

      hostname = new URL(lastOpenedUrl).hostname.replace('www.', '');

    } catch {

      hostname = lastOpenedUrl;

    }

  }



  const statusLabel = {

    IDLE: 'Standby',

    LISTENING: 'Listening',

    THINKING: 'Processing',

    SPEAKING: 'Speaking',

    STOPPED: 'Offline',

  }[status];



  const statusColor = {

    IDLE: 'bg-slate-400',

    LISTENING: 'bg-cyan-400 animate-ping',

    THINKING: 'bg-purple-400 animate-pulse',

    SPEAKING: 'bg-pink-400 animate-pulse',

    STOPPED: 'bg-slate-300',

  }[status];



  const handleQuickSubmit = (e: FormEvent) => {

    e.preventDefault();

    if (!quickCommand.trim()) return;

    playChime('click');

    onSendCommand(quickCommand.trim());

    setQuickCommand('');

  };



  const panelOrigin = cornerPosition.includes('bottom') ? 'origin-bottom' : 'origin-top';

  const panelSlide = cornerPosition.includes('right') ? `${panelOrigin}-right` : `${panelOrigin}-left`;



  return (

    <div

      className={`fixed z-50 flex flex-col gap-2 ${CORNER_STYLES[cornerPosition]}`}

      onMouseEnter={() => setExpanded(true)}

      onMouseLeave={() => setExpanded(false)}

    >

      {/* Expanded panel — revealed on hover */}

      <div

        className={`win2k-panel border border-slate-500 shadow-2xl overflow-hidden transition-all duration-300 ${panelSlide} ${

          expanded ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-2 pointer-events-none'

        }`}

        style={{ width: 280 }}

      >

        <div className="px-4 py-3 border-b border-slate-200/50 bg-white/30 flex items-center justify-between">

          <div className="flex items-center gap-2">

            <Radio size={12} className="text-cyan-500" />

            <span className="font-display text-[11px] font-bold text-slate-700 tracking-wide uppercase">

              JARVIS Session

            </span>

          </div>

          <span className={`w-2 h-2 rounded-full ${statusColor}`} />

        </div>



        <div className="px-4 py-3 space-y-3">

          <div className="flex items-center justify-between">

            <span className="font-mono text-[10px] text-slate-500 uppercase">Status</span>

            <span className="font-mono text-[10px] text-slate-700 font-semibold">{statusLabel}</span>

          </div>



          {lastTaskLabel && (

            <div className="flex items-center justify-between">

              <span className="font-mono text-[10px] text-slate-500 uppercase">Task</span>

              <span className="font-mono text-[10px] text-cyan-700 font-semibold truncate max-w-[150px]">

                {lastTaskLabel}

              </span>

            </div>

          )}



          {sessionContext?.currentSite && (

            <div className="flex items-center justify-between">

              <span className="font-mono text-[10px] text-slate-500 uppercase">Site</span>

              <span className="font-mono text-[10px] text-purple-700 font-semibold capitalize">

                {sessionContext.currentSite}

              </span>

            </div>

          )}



          {hostname && (

            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-50/80 border border-cyan-100">

              <ExternalLink size={10} className="text-cyan-600 shrink-0" />

              <span className="font-mono text-[9px] text-cyan-700 truncate">{hostname}</span>

            </div>

          )}



          {/* Corner position picker */}

          <div className="pt-1 border-t border-slate-200/40">

            <span className="font-mono text-[9px] text-slate-500 uppercase block mb-1.5">Widget Corner</span>

            <div className="grid grid-cols-4 gap-1">

              {CORNER_OPTIONS.map(({ id, icon: Icon, label }) => (

                <button

                  key={id}

                  onClick={() => {

                    playChime('click');

                    onCornerChange(id);

                  }}

                  title={label}

                  className={`p-1.5 rounded-lg border transition cursor-pointer flex items-center justify-center ${

                    cornerPosition === id

                      ? 'bg-cyan-100 border-cyan-300 text-cyan-700'

                      : 'bg-white/40 border-slate-200 text-slate-400 hover:border-cyan-200'

                  }`}

                  aria-label={`Move widget to ${label}`}

                >

                  <Icon size={12} />

                </button>

              ))}

            </div>

          </div>



          {/* Continue listening toggle */}

          <div className="flex items-center justify-between pt-1 border-t border-slate-200/40">

            <div>

              <span className="font-display text-[11px] font-semibold text-slate-700 block">

                Continue Listening

              </span>

              <span className="font-mono text-[8px] text-slate-400">

                Chain commands for same or new tasks

              </span>

            </div>

            <button

              onClick={() => {

                playChime('click');

                onToggleContinuous();

              }}

              className={`w-10 h-5.5 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${

                continuous ? 'bg-cyan-400 justify-end' : 'bg-slate-200 justify-start'

              }`}

              aria-label="Toggle continue listening"

            >

              <span className="w-4 h-4 rounded-full bg-white shadow-sm" />

            </button>

          </div>



          {/* Quick command input for follow-up tasks */}

          <form onSubmit={handleQuickSubmit} className="flex gap-1.5">

            <input

              type="text"

              value={quickCommand}

              onChange={(e) => setQuickCommand(e.target.value)}

              placeholder="Next command..."

              className="flex-1 px-2.5 py-2 text-[11px] rounded-lg bg-white/50 border border-slate-200/60 outline-none focus:border-cyan-300 text-slate-700"

            />

            <button

              type="submit"

              disabled={!quickCommand.trim()}

              className="p-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:opacity-40 text-slate-900 transition cursor-pointer disabled:cursor-not-allowed"

              aria-label="Send command"

            >

              <Send size={12} />

            </button>

          </form>



          {/* Mic control */}

          <button

            onClick={() => {

              playChime('click');

              onToggleListening();

            }}

            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-display font-semibold transition cursor-pointer ${

              isActive

                ? 'bg-pink-100 hover:bg-pink-200 text-pink-800 border border-pink-200'

                : 'bg-cyan-400 hover:bg-cyan-300 text-slate-900 shadow-md shadow-cyan-200/40'

            }`}

          >

            {status === 'LISTENING' ? (

              <>

                <MicOff size={14} />

                <span>Stop Listening</span>

              </>

            ) : (

              <>

                <Mic size={14} />

                <span>Give Next Command</span>

              </>

            )}

          </button>

        </div>



        <div className="px-4 py-2 border-t border-slate-200/30 bg-white/20 flex items-center justify-center gap-1">

          <Activity size={9} className="text-slate-400" />

          <span className="font-mono text-[8px] text-slate-400">Hover to expand • Say "Sphere stop" to halt</span>

        </div>

      </div>



      {/* Collapsed orb — always visible */}

      <button

        onClick={() => {

          playChime('click');

          onToggleListening();

        }}

        className={`relative w-14 h-14 rounded-full win2k-panel border-2 shadow-xl flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 ${

          status === 'LISTENING'

            ? 'border-cyan-300 shadow-cyan-200/60'

            : status === 'THINKING'

            ? 'border-purple-300 shadow-purple-200/60'

            : status === 'SPEAKING'

            ? 'border-pink-300 shadow-pink-200/60'

            : 'border-white/70'

        }`}

        aria-label="Toggle voice assistant"

      >

        {status === 'LISTENING' && (

          <span className="absolute inset-0 rounded-full border-2 border-cyan-400 animate-ping opacity-40" />

        )}

        {continuous && status !== 'STOPPED' && (

          <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-white" title="Continue listening active" />

        )}

        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-200 to-purple-200 flex items-center justify-center">

          {status === 'LISTENING' ? (

            <Mic size={18} className="text-cyan-700 animate-pulse" />

          ) : status === 'THINKING' ? (

            <Activity size={18} className="text-purple-700 animate-spin" style={{ animationDuration: '2s' }} />

          ) : status === 'SPEAKING' ? (

            <Radio size={18} className="text-pink-700" />

          ) : (

            <Mic size={18} className="text-slate-600" />

          )}

        </div>

        {expanded && (

          <span className={`absolute left-1/2 -translate-x-1/2 ${cornerPosition.includes('bottom') ? '-top-1' : '-bottom-1'}`}>

            <ChevronUp size={10} className={`text-slate-400 ${cornerPosition.includes('top') ? 'rotate-180' : ''}`} />

          </span>

        )}

      </button>

    </div>

  );

}

