export {};

declare global {
  interface WindowEventMap {
    'yt-navigate-start': CustomEvent;
    'yt-navigate-finish': CustomEvent;
    'yt-page-data-updated': CustomEvent;
  }
}
