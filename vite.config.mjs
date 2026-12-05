import { execFile } from 'node:child_process';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { defineConfig } from 'vite';

const run = promisify(execFile);
const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  root,
  appType: 'mpa',
  plugins: [{
    name: 'portfolio-content',
    async configureServer(server) {
      let timer;
      let pending = Promise.resolve();

      async function rebuild() {
        try {
          await run(process.execPath, ['src/build.mjs'], { cwd: root });
          server.ws.send({ type: 'full-reload', path: '*' });
        } catch (error) {
          server.config.logger.error(error.stderr?.trim() || error.message);
        }
      }

      server.watcher.on('all', (event, filename) => {
        if (!['add', 'change', 'unlink'].includes(event)) return;
        const path = relative(root, filename).replaceAll('\\', '/');
        if (!['src/', 'configuration/', 'content/'].some((directory) => path.startsWith(directory))) return;

        clearTimeout(timer);
        timer = setTimeout(() => {
          pending = pending.then(rebuild);
        }, 75);
      });

      pending = rebuild();
      await pending;
    },
  }],
  server: {
    watch: { ignored: ['**/index.html'] },
  },
});
