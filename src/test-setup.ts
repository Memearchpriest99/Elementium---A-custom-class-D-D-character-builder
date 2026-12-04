// Vitest setup for every test file (vite.config.ts test.setupFiles).
// jsdom has no canvas, so each getContext call logs "Not implemented" (the Starfield canvas makes many). No test needs a real
// 2D context: return null, which is what jsdom returns anyway, without the noise.
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}
