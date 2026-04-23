export const SELECTORS = {
  player: '#movie_player',
  video: 'video.html5-main-video',
  videoFallback: 'video.video-stream',
  captionContainer: '.ytp-caption-window-container',
  pipButton: '.ytp-pip-button',
  subtitlesButton: '.ytp-subtitles-button',
  liveBadge: '.ytp-live-badge',
  chromeBottom: '.ytp-chrome-bottom',
  chromeTop: '.ytp-chrome-top',
  gradientBottom: '.ytp-gradient-bottom',
} as const;

export const HOOK_MARKER = 'youtubeWpSubtitleHooked';

export function isWatchPage(): boolean {
  return /^\/watch/.test(window.location.pathname);
}

export function isLiveStream(): boolean {
  const player = getPlayerContainer();
  if (player?.classList.contains('ytp-live')) return true;
  const badge = document.querySelector<HTMLElement>(SELECTORS.liveBadge);
  if (!badge) return false;
  // .ytp-live-badge는 일반 영상에도 DOM에 남아있으므로 실제 visible 여부까지 확인
  return badge.offsetParent !== null;
}

export function getVideoElement(): HTMLVideoElement | null {
  return document.querySelector<HTMLVideoElement>(SELECTORS.video) || document.querySelector<HTMLVideoElement>(SELECTORS.videoFallback);
}

export function getCaptionContainer(): HTMLElement | null {
  return document.querySelector<HTMLElement>(SELECTORS.captionContainer);
}

export function getPlayerContainer(): HTMLElement | null {
  return document.querySelector<HTMLElement>(SELECTORS.player);
}

export function getSubtitlesButton(): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(SELECTORS.subtitlesButton);
}

export function isSubtitlesEnabled(): boolean {
  const btn = getSubtitlesButton();
  if (!btn) return false;
  return btn.getAttribute('aria-pressed') === 'true';
}

export function waitForElement<T extends Element>(
  selector: string,
  { timeoutMs = 10_000, root = document.body }: { timeoutMs?: number; root?: ParentNode } = {},
): Promise<T | null> {
  const existing = root.querySelector<T>(selector);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      const found = root.querySelector<T>(selector);
      if (found) {
        observer.disconnect();
        clearTimeout(timer);
        resolve(found);
      }
    });
    observer.observe(root, { childList: true, subtree: true });

    const timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeoutMs);
  });
}
