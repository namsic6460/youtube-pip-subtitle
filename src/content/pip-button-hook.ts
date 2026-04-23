import { HOOK_MARKER, SELECTORS, getPlayerContainer } from './youtube-dom';
import type { PipController } from './pip-controller';

export class PipButtonHook {
  private observer: MutationObserver | null = null;
  private captureClickHandler: ((e: MouseEvent) => void) | null = null;

  constructor(private readonly controller: PipController) {}

  install(): void {
    if (this.captureClickHandler) return;

    this.captureClickHandler = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest(SELECTORS.pipButton);
      if (!btn) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      this.controller.open().catch((err) => {
        // eslint-disable-next-line no-console
        console.warn('[youtube-pip] open 실패', err);
      });
    };

    document.addEventListener('click', this.captureClickHandler, true);

    // 버튼이 아직 없어도 리스너가 문서 전역이므로 동작. 마커만 따로 찍어둔다.
    const markButton = () => {
      const btn = document.querySelector<HTMLElement>(SELECTORS.pipButton);
      if (btn && !btn.dataset[HOOK_MARKER]) {
        btn.dataset[HOOK_MARKER] = '1';
      }
    };
    markButton();

    const player = getPlayerContainer() ?? document.body;
    this.observer = new MutationObserver(markButton);
    this.observer.observe(player, { childList: true, subtree: true });
  }

  uninstall(): void {
    if (this.captureClickHandler) {
      document.removeEventListener('click', this.captureClickHandler, true);
      this.captureClickHandler = null;
    }
    this.observer?.disconnect();
    this.observer = null;
  }
}
