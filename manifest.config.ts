import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json' with { type: 'json' };

export default defineManifest({
  manifest_version: 3,
  name: 'YouTube PIP Subtitle',
  version: pkg.version,
  description: pkg.description,
  author: {
    email: 'namsic6460@gmail.com',
  },
  minimum_chrome_version: '116',
  content_scripts: [
    {
      matches: ['*://*.youtube.com/*'],
      js: ['src/content/bootstrap.ts'],
      run_at: 'document_idle',
      all_frames: false,
    },
  ],
  web_accessible_resources: [
    {
      resources: ['src/pip-window/pip.css'],
      matches: ['*://*.youtube.com/*'],
    },
  ],
});
