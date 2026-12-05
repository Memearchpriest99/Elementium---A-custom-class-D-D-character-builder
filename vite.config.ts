import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';

// `pnpm shot` asks the dev server which folder it serves, to detect another worktree's server on the same port
const serveRoot = {
  name: 'serve-root',
  configureServer(server: {
    config: { root: string };
    middlewares: {
      use: (path: string, fn: (req: unknown, res: { end: (s: string) => void }) => void) => void;
    };
  }) {
    server.middlewares.use('/__root', (_req, res) => res.end(server.config.root));
  },
};

export default defineConfig({
  plugins: [react(), serveRoot],
  // Tauri's dev server expects a fixed port and must not clear the terminal
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  resolve: {
    // jsPDF lazily imports these for features the app never uses (html(), canvas rendering); keep them out of the build
    alias: Object.fromEntries(
      ['html2canvas', 'canvg', 'dompurify'].map((m) => [
        m,
        fileURLToPath(new URL('./src/export/unused-optional-dep.ts', import.meta.url)),
      ]),
    ),
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test-setup.ts'],
    // the v2 balance suites evaluate all 118 builds (a few seconds each, more when the machine is busy); the 5 s default is too tight
    testTimeout: 60_000,
    // svg2pdf.js's "main" is a UMD build that needs a jspdf global; the ES build (used by the browser) does not
    alias: { 'svg2pdf.js': 'svg2pdf.js/dist/svg2pdf.es.min.js' },
  },
});
