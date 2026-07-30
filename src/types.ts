export type AssistantStatus = 'IDLE' | 'LISTENING' | 'THINKING' | 'SPEAKING' | 'STOPPED';

export type AssistantAction = 'open_url' | 'play_video' | 'add_to_cart' | 'search' | 'none';

export type CornerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  action?: AssistantAction;
  url?: string;
  isSpeechTriggered?: boolean;
}

export interface VoiceAssistantSettings {
  pitch: number;
  rate: number;
  volume: number;
  voiceURI: string;
  continuous: boolean;
}

export interface SessionContext {
  currentSite: string;
  lastSearchQuery: string;
  lastProduct: string;
  taskLabel: string;
}

export interface ApiResponse {
  speech: string;
  action: AssistantAction;
  url: string;
  task_label?: string;
  video_query?: string;
  product_query?: string;
  site?: string;
}
