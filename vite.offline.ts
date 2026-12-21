// Vite plugin: writes dist/sw.js after a build, with the list and hashes of every file in dist (src/offline/sw.ts),
// or the worker that removes it when offline play is off (src/offline/config.ts). Nothing on the dev server.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { build, type Plugin, type Rolldown } from 'vite';

export function offlineWorker(id: number, enabled: boolean): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'offline-worker',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = resolve(config.root, config.build.outDir);
    },
    async writeBundle() {
      const files: Record<string, string> = {};
      for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
        const path = join(entry.parentPath, entry.name);
        const name = relative(outDir, path).split(sep).join('/');
        if (!entry.isFile() || entry.name.startsWith('.') || name === 'sw.js') continue;
        files[name] = createHash('sha256').update(readFileSync(path)).digest('hex');
      }
      const result = await build({
        configFile: false,
        root,
        logLevel: 'warn',
        publicDir: false,
        define: { __SW_BUILD__: JSON.stringify({ id, files }) },
        build: {
          write: false,
          lib: { entry: resolve(root, `src/offline/${enabled ? 'sw' : 'killSw'}.ts`), formats: ['iife'], name: 'sw' },
        },
      }) as Rolldown.RolldownOutput[];
      writeFileSync(join(outDir, 'sw.js'), result[0].output[0].code);
    },
  };
}
