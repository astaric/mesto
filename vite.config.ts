/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { noPlayCounter } from './src/dev/noPlayCounter.ts';

// Latest commit (local date/time + subject), shown small on the title screen so
// it is clear which version is running. Empty when git is unavailable.
function latestCommit(): string {
  try {
    const out = execSync('git log -1 --format=%ci%n%s', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const [date, ...subject] = out.trim().split('\n');
    return `${date.slice(0, 16)} · ${subject.join(' ')}`;
  } catch {
    return '';
  }
}

export default defineConfig({
  base: './',
  plugins: [noPlayCounter],
  define: { __BUILD_COMMIT__: JSON.stringify(latestCommit()) },
  server: { host: true, port: 5173, strictPort: true },
  // Tests cover the logic that has no Phaser in it (see `npm test`); jsdom gives them localStorage and location.
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    // Node 25+ has its own `localStorage` global, which hides the jsdom one.
    execArgv: ['--no-experimental-webstorage'],
  },
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
