export function cloneStyles(pipWindow: Window): void {
  const { head } = pipWindow.document;

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n');
      if (!rules) continue;
      const style = pipWindow.document.createElement('style');
      style.setAttribute('data-youtube-pip-cloned', 'true');
      style.textContent = rules;
      head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = pipWindow.document.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        link.setAttribute('data-youtube-pip-cloned', 'link');
        head.appendChild(link);
      }
    }
  }
}

export function injectPipStylesheet(pipWindow: Window, cssText: string): void {
  const style = pipWindow.document.createElement('style');
  style.setAttribute('data-youtube-pip-extension', 'true');
  style.textContent = cssText;
  pipWindow.document.head.appendChild(style);
}
