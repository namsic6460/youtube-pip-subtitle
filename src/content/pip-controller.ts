import pipCss from '../pip-window/pip.css?raw';
import { mountControls, type ControlsHandle } from '@/pip-window/controls';
import { cloneStyles, injectPipStylesheet } from './style-cloner';
import { moveToPip, restoreFromPip, type MovedNodeRecord } from './dom-mover';
import { getCaptionContainer, getPlayerContainer, getVideoElement, SELECTORS } from './youtube-dom';

const PIP_DEFAULT_SIZE = { width: 640, height: 360 };
const HOVER_IDLE_MS = 2000;

interface ActivePip {
  pipWindow: Window;
  videoRecord: MovedNodeRecord;
  captionRecord: MovedNodeRecord | null;
  controls: ControlsHandle;
  cleanup: () => void;
  snapAspect: () => void;
}

export class PipController {
  private active: ActivePip | null = null;

  isOpen(): boolean {
    return this.active !== null;
  }

  async open(): Promise<void> {
    if (this.active) {
      this.active.pipWindow.focus?.();
      return;
    }

    if (!window.documentPictureInPicture) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] Document Picture-in-Picture API가 지원되지 않음. 기본 PIP 사용.');
      const video = getVideoElement();
      if (video && typeof video.requestPictureInPicture === 'function') {
        try {
          await video.requestPictureInPicture();
        } catch (err) {
          // eslint-disable-next-line no-console
          console.warn('[youtube-pip] native PIP 실패', err);
        }
      }
      return;
    }

    if (document.fullscreenElement) {
      // eslint-disable-next-line no-console
      console.info('[youtube-pip] 전체화면 상태에서는 PIP 진입을 건너뜀');
      return;
    }

    const video = getVideoElement();
    if (!video) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] video 요소를 찾지 못함');
      return;
    }

    const captionContainer = getCaptionContainer();
    const playerContainer = getPlayerContainer();
    if (!playerContainer) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] 플레이어 컨테이너를 찾지 못함');
      return;
    }

    let pipWindow: Window;
    try {
      pipWindow = await window.documentPictureInPicture.requestWindow({
        width: PIP_DEFAULT_SIZE.width,
        height: PIP_DEFAULT_SIZE.height,
        disallowReturnToOpener: false,
      });
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] requestWindow 실패', err);
      return;
    }

    cloneStyles(pipWindow);
    injectPipStylesheet(pipWindow, pipCss);

    const stage = pipWindow.document.createElement('div');
    stage.id = 'youtube-pip-stage';
    pipWindow.document.body.appendChild(stage);

    const videoRecord = moveToPip(pipWindow, video, stage);

    let captionRecord: MovedNodeRecord | null = null;
    if (captionContainer) {
      captionRecord = moveToPip(pipWindow, captionContainer, pipWindow.document.body);
    }

    const wired = this.wireLifecycle(pipWindow, video, stage);

    const controls = mountControls(pipWindow, video, {
      onClose: () => pipWindow.close(),
      onFitAspect: () => wired.snapAspect(),
    });
    pipWindow.document.body.appendChild(controls.root);

    this.active = {
      pipWindow,
      videoRecord,
      captionRecord,
      controls,
      cleanup: wired.cleanup,
      snapAspect: wired.snapAspect,
    };

    const handlePagehide = () => {
      pipWindow.removeEventListener('pagehide', handlePagehide);
      this.close();
    };
    pipWindow.addEventListener('pagehide', handlePagehide, { once: true });
  }

  close(): void {
    if (!this.active) return;
    const { pipWindow, videoRecord, captionRecord, controls, cleanup } = this.active;
    this.active = null;

    try {
      cleanup();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] cleanup 실패', err);
    }

    try {
      controls.dispose();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('[youtube-pip] controls dispose 실패', err);
    }

    if (captionRecord) restoreFromPip(captionRecord);
    restoreFromPip(videoRecord);

    if (!pipWindow.closed) {
      try {
        pipWindow.close();
      } catch {
        /* ignore */
      }
    }
  }

  closeIfOpen(): void {
    if (this.active) this.close();
  }

  private wireLifecycle(pipWindow: Window, video: HTMLVideoElement, stage: HTMLElement): { cleanup: () => void; snapAspect: () => void } {
    const body = pipWindow.document.body;

    // 호버 상태에 클래스 부여 → 컨트롤 페이드인 / 자막 자리 조정
    let idleTimer = 0;
    const setHovered = (on: boolean) => {
      if (on) {
        body.classList.add('youtube-pip-hovered');
        pipWindow.clearTimeout(idleTimer);
        idleTimer = pipWindow.setTimeout(() => {
          body.classList.remove('youtube-pip-hovered');
        }, HOVER_IDLE_MS);
      } else {
        body.classList.remove('youtube-pip-hovered');
      }
    };
    const onMove = () => setHovered(true);
    const onLeave = () => setHovered(false);
    body.addEventListener('mousemove', onMove);
    body.addEventListener('mouseleave', onLeave);
    body.addEventListener('touchstart', onMove, { passive: true });

    // 리사이즈 시 자막 인라인 스타일 리셋 (유튜브가 px로 고정한 위치를 무효화)
    const ro = new ResizeObserver(() => {
      const caption = pipWindow.document.querySelector<HTMLElement>(SELECTORS.captionContainer);
      if (caption) {
        caption.style.top = '';
        caption.style.left = '';
        caption.style.right = '';
        caption.style.bottom = '';
        caption.style.width = '';
        caption.style.height = '';
        caption.style.transform = '';
        caption.querySelectorAll<HTMLElement>('.caption-window, .ytp-caption-window-bottom, .ytp-caption-window-rollup').forEach((w) => {
          w.style.top = '';
          w.style.left = '';
          w.style.right = '';
          w.style.bottom = '';
          w.style.transform = '';
        });
      }
    });
    ro.observe(body);

    // video가 유튜브 내부 로직으로 PIP 바깥으로 재마운트되는 경우 감지 → PIP 종료
    const videoObserver = new MutationObserver(() => {
      if (!stage.contains(video)) {
        // eslint-disable-next-line no-console
        console.warn('[youtube-pip] video 재마운트 감지 → PIP 종료');
        try {
          pipWindow.close();
        } catch {
          /* ignore */
        }
      }
    });
    videoObserver.observe(stage, { childList: true, subtree: false });

    // 자막 동기화 — 자동 재생으로 영상이 넘어가거나, PIP 진입 후 자막이 켜지는 경우
    // 유튜브는 원본 #movie_player 내부에 새로운 caption container를 만든다.
    // 원본에 caption이 나타나면 기존 PIP 안의 것을 버리고 새 것을 PIP로 이동시킨다.
    // initialCaption 존재 여부와 무관하게 항상 감시.
    const syncCaption = () => {
      const originCaption = document.querySelector<HTMLElement>(SELECTORS.captionContainer);
      if (!originCaption) return;
      if (pipWindow.document.body.contains(originCaption)) return;

      // 기존에 PIP로 옮겼던 caption(고아 상태)은 제거
      const existingInPip = pipWindow.document.querySelector<HTMLElement>(SELECTORS.captionContainer);
      if (existingInPip && existingInPip !== originCaption) {
        existingInPip.remove();
      }

      try {
        pipWindow.document.body.appendChild(pipWindow.document.adoptNode(originCaption));
        // 한 번이라도 교체가 일어나면 초기 captionRecord(원본 anchor 기반 복원용)는 무효 → 복원 스킵
        if (this.active) {
          this.active.captionRecord = null;
        }
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn('[youtube-pip] caption 이동 실패', err);
      }
    };
    const captionLateObserver = new MutationObserver(syncCaption);
    captionLateObserver.observe(document.body, { childList: true, subtree: true });
    // 즉시 한 번 체크
    syncCaption();

    // 비디오 비율 고정 — 사용자가 창 리사이즈 시 원본 영상 비율로 스냅
    let aspectRatio = video.videoWidth > 0 && video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 16 / 9;
    const updateAspect = () => {
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        aspectRatio = video.videoWidth / video.videoHeight;
      }
    };
    video.addEventListener('loadedmetadata', updateAspect);

    // 비율 맞추기 버튼 클릭 시 호출 (user activation이 있는 상태).
    // resizeTo는 outer 크기 기준이고 우리는 inner 기준으로 타겟을 계산하므로
    // outer-inner 델타(타이틀바/테두리)를 보정해야 창이 매번 축소되지 않는다.
    const snapToAspect = () => {
      const innerW = pipWindow.innerWidth;
      const innerH = pipWindow.innerHeight;
      if (innerW <= 0 || innerH <= 0) return;

      const currentRatio = innerW / innerH;
      if (Math.abs(currentRatio - aspectRatio) / aspectRatio < 0.02) return;

      let targetInnerW = innerW;
      let targetInnerH = innerH;
      if (currentRatio > aspectRatio) {
        // 창이 영상보다 넓음 → 너비를 줄여 비율 맞춤
        targetInnerW = Math.round(innerH * aspectRatio);
      } else {
        // 창이 영상보다 좁음(길쭉함) → 높이를 줄여 비율 맞춤
        targetInnerH = Math.round(innerW / aspectRatio);
      }

      const deltaW = Math.max(0, pipWindow.outerWidth - innerW);
      const deltaH = Math.max(0, pipWindow.outerHeight - innerH);

      try {
        pipWindow.resizeTo(targetInnerW + deltaW, targetInnerH + deltaH);
      } catch (err) {
        const name = err && typeof err === 'object' && 'name' in err ? (err as { name: string }).name : '';
        if (name !== 'NotAllowedError') {
          // eslint-disable-next-line no-console
          console.warn('[youtube-pip] resizeTo 실패', err);
        }
      }
    };

    return {
      cleanup: () => {
        body.removeEventListener('mousemove', onMove);
        body.removeEventListener('mouseleave', onLeave);
        body.removeEventListener('touchstart', onMove);
        ro.disconnect();
        videoObserver.disconnect();
        captionLateObserver.disconnect();
        video.removeEventListener('loadedmetadata', updateAspect);
        pipWindow.clearTimeout(idleTimer);
        // 초기 caption record 기반 복원은 PipController.close()에서 수행
      },
      snapAspect: snapToAspect,
    };
  }
}
