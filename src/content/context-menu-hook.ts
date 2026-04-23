import { getPlayerContainer } from './youtube-dom';
import type { PipController } from './pip-controller';

const MENU_SELECTOR = '.ytp-popup.ytp-contextmenu .ytp-panel-menu';
const INJECTED_MARKER = 'data-youtube-pip-menu';
const ITEM_CLASS = 'ytp-menuitem youtube-pip-menuitem';
const ITEM_LABEL = '자막 포함 PIP로 보기';

const ICON_SVG = `
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M19 11h-8v6h8v-6zm4 8V5c0-1.1-.9-2-2-2H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.98h18v14.04z"/>
  </svg>
`;

export class ContextMenuHook {
  private observer: MutationObserver | null = null;

  constructor(private readonly controller: PipController) {}

  install(): void {
    if (this.observer) return;

    const root = getPlayerContainer() ?? document.body;
    this.observer = new MutationObserver(() => this.tryInject());
    this.observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    this.tryInject();
  }

  uninstall(): void {
    this.observer?.disconnect();
    this.observer = null;
    document.querySelectorAll(`.youtube-pip-menuitem`).forEach((el) => el.remove());
  }

  private tryInject(): void {
    const menus = document.querySelectorAll<HTMLElement>(MENU_SELECTOR);
    menus.forEach((menu) => {
      if (menu.getAttribute(INJECTED_MARKER) === '1') return;
      menu.setAttribute(INJECTED_MARKER, '1');
      menu.appendChild(this.createMenuItem());
    });
  }

  private createMenuItem(): HTMLElement {
    const item = document.createElement('div');
    item.className = ITEM_CLASS;
    item.setAttribute('role', 'menuitem');
    item.setAttribute('aria-haspopup', 'false');
    item.tabIndex = 0;
    item.innerHTML = `
      <div class="ytp-menuitem-icon">${ICON_SVG}</div>
      <div class="ytp-menuitem-label">${ITEM_LABEL}</div>
      <div class="ytp-menuitem-content"></div>
    `;

    const activate = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      const popup = item.closest<HTMLElement>('.ytp-popup');
      if (popup) popup.style.display = 'none';
      this.controller.open().catch((err) => {
        // eslint-disable-next-line no-console
        console.warn('[youtube-pip] open 실패', err);
      });
    };

    item.addEventListener('click', activate);
    item.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') activate(e);
    });

    return item;
  }
}
