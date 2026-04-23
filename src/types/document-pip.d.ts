export {};

declare global {
  interface DocumentPictureInPictureOptions {
    width?: number;
    height?: number;
    disallowReturnToOpener?: boolean;
    preferInitialWindowPlacement?: boolean;
  }

  interface DocumentPictureInPicture extends EventTarget {
    readonly window: Window | null;
    requestWindow(options?: DocumentPictureInPictureOptions): Promise<Window>;
    addEventListener(type: 'enter', listener: (event: DocumentPictureInPictureEvent) => void): void;
    removeEventListener(type: 'enter', listener: (event: DocumentPictureInPictureEvent) => void): void;
  }

  interface DocumentPictureInPictureEvent extends Event {
    readonly window: Window;
  }

  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture;
  }
}
