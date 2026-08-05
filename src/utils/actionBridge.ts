import { AssistantAction } from '../types';

export interface SphereActionPayload {
  source: 'sphere-jarvis';
  type: 'EXECUTE_ACTION';
  action: AssistantAction;
  url: string;
  videoQuery?: string;
  productQuery?: string;
  site?: string;
  timestamp: number;
}

const BRIDGE_SOURCE = 'sphere-jarvis';

/** Enhance URLs for play_video and add_to_cart intents */
export function buildActionUrl(
  action: AssistantAction,
  url: string,
  videoQuery?: string,
  productQuery?: string,
): string {
  if (!url) return url;

  const normalizedUrl = url.trim();
  const addHttps = (rawUrl: string) => {
    if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
    return `https://${rawUrl}`;
  };

  try {
    const parsed = new URL(addHttps(normalizedUrl));

    if (action === 'open_url') {
      return parsed.toString();
    }

    if (action === 'play_video') {
      if (parsed.hostname.includes('youtube.com') || parsed.hostname.includes('youtu.be')) {
        if (parsed.hostname.includes('youtu.be')) {
          return parsed.toString();
        }
        if (parsed.pathname === '/watch') {
          parsed.searchParams.set('autoplay', '1');
          return parsed.toString();
        }
        if (videoQuery) {
          return `https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery)}`;
        }
      }

      if (parsed.hostname.includes('spotify.com') && productQuery) {
        return `https://open.spotify.com/search/${encodeURIComponent(productQuery)}`;
      }

      if (videoQuery) {
        return `https://www.youtube.com/results?search_query=${encodeURIComponent(videoQuery)}`;
      }
    }

    if (action === 'add_to_cart' && productQuery) {
      if (parsed.hostname.includes('amazon.')) {
        return `https://${parsed.hostname}/s?k=${encodeURIComponent(productQuery.replace(/ /g, '+'))}`;
      }
      if (parsed.hostname.includes('flipkart.com')) {
        return `https://www.flipkart.com/search?q=${encodeURIComponent(productQuery)}`;
      }
    }

    return parsed.toString();
  } catch {
    return addHttps(normalizedUrl);
  }
}

/** Notify the Sphere extension (if installed) to automate the opened tab */
export function dispatchActionToExtension(payload: Omit<SphereActionPayload, 'source' | 'type' | 'timestamp'> & { session?: any; history?: any[] }) {
  const message: SphereActionPayload & { session?: any; history?: any[] } = {
    source: BRIDGE_SOURCE,
    type: 'EXECUTE_ACTION',
    ...payload,
    timestamp: Date.now(),
  };

  // Attach optional session & history if present
  if ((payload as any).session) {
    (message as any).session = (payload as any).session;
  }
  if ((payload as any).history) {
    (message as any).history = (payload as any).history;
  }

  window.postMessage(message, window.location.origin);

  try {
    localStorage.setItem('sphere_last_action', JSON.stringify(message));
  } catch {
    // ignore storage errors
  }
}

/** Extract YouTube video ID for in-app embed fallback */
export function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('youtube.com') && !parsed.hostname.includes('youtu.be')) {
      return null;
    }
    if (parsed.hostname.includes('youtu.be')) {
      return parsed.pathname.slice(1) || null;
    }
    const v = parsed.searchParams.get('v');
    return v || null;
  } catch {
    return null;
  }
}

export function getActionLabel(action: AssistantAction): string {
  switch (action) {
    case 'open_url': return 'Opened Website';
    case 'play_video': return 'Playing Video';
    case 'add_to_cart': return 'Add to Cart';
    case 'search': return 'Search';
    default: return '';
  }
}
