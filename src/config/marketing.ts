/**
 * Central marketing configuration for the public Home page.
 *
 * VIDEO_URL:
 * Paste a YouTube URL (watch, youtu.be, or embed) or a direct .mp4 URL here
 * to replace the built-in animated DEMO walkthrough player on /home.
 * Leave empty ("") to keep the interactive animated walkthrough active.
 */
export const MARKETING_CONFIG = {
  VIDEO_URL: '',
  VIDEO_POSTER_PATH: '/src/assets/images/product_walkthrough_poster_1797679360664.jpg',
  WALKTHROUGH_SLIDE_INTERVAL_MS: 5000,
} as const;

export interface ParsedVideoSource {
  kind: 'youtube' | 'mp4';
  src: string;
}

/**
 * Safely parses a configured VIDEO_URL into an embeddable YouTube URL or direct MP4 URL.
 * Returns null if empty or invalid.
 */
export function parseVideoUrl(rawUrl: string): ParsedVideoSource | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host.includes('youtube.com')) {
      const videoId = parsed.searchParams.get('v');
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return { kind: 'youtube', src: `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0` };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        const embedId = parsed.pathname.replace('/embed/', '').split('/')[0];
        if (embedId && /^[a-zA-Z0-9_-]{6,20}$/.test(embedId)) {
          return { kind: 'youtube', src: `https://www.youtube.com/embed/${embedId}?autoplay=1&rel=0` };
        }
      }
    }

    if (host === 'youtu.be') {
      const shortId = parsed.pathname.replace('/', '').split('/')[0];
      if (shortId && /^[a-zA-Z0-9_-]{6,20}$/.test(shortId)) {
        return { kind: 'youtube', src: `https://www.youtube.com/embed/${shortId}?autoplay=1&rel=0` };
      }
    }

    if ((parsed.protocol === 'https:' || parsed.protocol === 'http:') && /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
      return { kind: 'mp4', src: trimmed };
    }

    return null;
  } catch {
    return null;
  }
}
