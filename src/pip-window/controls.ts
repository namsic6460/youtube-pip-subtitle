import { getSubtitlesButton, isSubtitlesEnabled } from '@/content/youtube-dom';

const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
const ICON_CC =
  // eslint-disable-next-line max-len
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zM7 15v-2h4v2H7zm0-4V9h6v2H7zm10 4h-4v-2h4v2zm0-4h-2V9h2v2z"/></svg>';
const ICON_CLOSE =
  // eslint-disable-next-line max-len
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z"/></svg>';
const ICON_FIT =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4V2H2v6h2zm0 8H2v6h6v-2H4v-4zm16 4h-4v2h6v-6h-2v4zm0-16h-4V2h6v6h-2V4z"/></svg>';

export interface ControlsHandle {
  root: HTMLElement;
  dispose(): void;
}

export interface ControlsCallbacks {
  onClose: () => void;
  onFitAspect: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = h > 0 ? String(m).padStart(2, '0') : String(m);
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function mountControls(pipWindow: Window, video: HTMLVideoElement, cb: ControlsCallbacks): ControlsHandle {
  const doc = pipWindow.document;
  const root = doc.createElement('div');
  root.className = 'youtube-pip-controls';
  root.innerHTML = `
    <button class="wpc-play" type="button" aria-label="재생/일시정지">${ICON_PLAY}</button>
    <input class="wpc-seek" type="range" min="0" max="1000" value="0" step="1" aria-label="재생 위치" />
    <span class="wpc-time">0:00 / 0:00</span>
    <button class="wpc-cc" type="button" aria-label="자막 토글">${ICON_CC}</button>
    <button class="wpc-fit" type="button" aria-label="영상 비율 맞추기" title="영상 비율 맞추기">${ICON_FIT}</button>
    <button class="wpc-close" type="button" aria-label="닫기">${ICON_CLOSE}</button>
  `;

  const playBtn = root.querySelector<HTMLButtonElement>('.wpc-play')!;
  const seekBar = root.querySelector<HTMLInputElement>('.wpc-seek')!;
  const timeLabel = root.querySelector<HTMLSpanElement>('.wpc-time')!;
  const ccBtn = root.querySelector<HTMLButtonElement>('.wpc-cc')!;
  const fitBtn = root.querySelector<HTMLButtonElement>('.wpc-fit')!;
  const closeBtn = root.querySelector<HTMLButtonElement>('.wpc-close')!;

  let isSeeking = false;

  const updatePlayIcon = () => {
    playBtn.innerHTML = video.paused ? ICON_PLAY : ICON_PAUSE;
  };

  const updateTime = () => {
    if (isSeeking) return;
    const cur = video.currentTime;
    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    timeLabel.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
    if (dur > 0) {
      seekBar.value = String(Math.round((cur / dur) * 1000));
    }
  };

  const updateCc = () => {
    ccBtn.dataset.active = isSubtitlesEnabled() ? 'true' : 'false';
  };

  playBtn.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => undefined);
    else video.pause();
  });

  seekBar.addEventListener('pointerdown', () => {
    isSeeking = true;
  });
  const endSeek = () => {
    if (!isSeeking) return;
    isSeeking = false;
    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    if (dur > 0) {
      video.currentTime = (parseInt(seekBar.value, 10) / 1000) * dur;
    }
  };
  seekBar.addEventListener('pointerup', endSeek);
  seekBar.addEventListener('change', endSeek);
  seekBar.addEventListener('input', () => {
    const dur = Number.isFinite(video.duration) ? video.duration : 0;
    if (dur > 0) {
      const ratio = parseInt(seekBar.value, 10) / 1000;
      timeLabel.textContent = `${formatTime(ratio * dur)} / ${formatTime(dur)}`;
    }
  });

  ccBtn.addEventListener('click', () => {
    const btn = getSubtitlesButton();
    btn?.click();
    // aria-pressed가 비동기 반영될 수 있으므로 살짝 지연
    pipWindow.setTimeout(updateCc, 50);
  });

  fitBtn.addEventListener('click', cb.onFitAspect);
  closeBtn.addEventListener('click', cb.onClose);

  video.addEventListener('play', updatePlayIcon);
  video.addEventListener('pause', updatePlayIcon);
  video.addEventListener('timeupdate', updateTime);
  video.addEventListener('loadedmetadata', updateTime);
  video.addEventListener('durationchange', updateTime);

  updatePlayIcon();
  updateTime();
  updateCc();

  return {
    root,
    dispose: () => {
      video.removeEventListener('play', updatePlayIcon);
      video.removeEventListener('pause', updatePlayIcon);
      video.removeEventListener('timeupdate', updateTime);
      video.removeEventListener('loadedmetadata', updateTime);
      video.removeEventListener('durationchange', updateTime);
      root.remove();
    },
  };
}
