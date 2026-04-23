import { ContextMenuHook } from './context-menu-hook';
import { PipButtonHook } from './pip-button-hook';
import { PipController } from './pip-controller';
import { isLiveStream, isWatchPage, waitForElement, SELECTORS } from './youtube-dom';

class ExtensionBootstrap {
  private controller = new PipController();
  private buttonHook = new PipButtonHook(this.controller);
  private contextMenuHook = new ContextMenuHook(this.controller);
  private installed = false;

  async init(): Promise<void> {
    if (!isWatchPage()) return;

    const player = await waitForElement<HTMLElement>(SELECTORS.player, { timeoutMs: 15_000 });
    if (!player) return;

    if (isLiveStream()) {
      // eslint-disable-next-line no-console
      console.info('[youtube-pip] 라이브 스트림 — 확장 비활성화');
      return;
    }

    if (this.installed) return;
    this.buttonHook.install();
    this.contextMenuHook.install();
    this.installed = true;
  }

  teardown(): void {
    if (!this.installed) return;
    // SPA 네비게이션(자동 재생 등) 시에도 PIP 창은 유지한다.
    // 유튜브는 같은 video element에 다음 영상을 로드하므로 PIP 안에서 연속 재생됨.
    // hook만 제거해서 다음 init()에서 깨끗하게 재설치.
    this.buttonHook.uninstall();
    this.contextMenuHook.uninstall();
    this.installed = false;
  }
}

const bootstrap = new ExtensionBootstrap();

void bootstrap.init();

window.addEventListener('yt-navigate-start', () => {
  bootstrap.teardown();
});

window.addEventListener('yt-navigate-finish', () => {
  void bootstrap.init();
});
