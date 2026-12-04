/** Path helpers for the character's JSON file. Pure, so they run in tests and in the browser build. */

/** The PNG path beside a character file: same folder, same stem, `.png` ("C:\\a\\Aang.json" gives "C:\\a\\Aang.png"). */
export function pngBeside(jsonPath: string): string {
  const slash = Math.max(jsonPath.lastIndexOf('/'), jsonPath.lastIndexOf('\\'));
  const dot = jsonPath.lastIndexOf('.');
  return (dot > slash ? jsonPath.slice(0, dot) : jsonPath) + '.png';
}

/** Decodes a `data:image/...;base64,` URL into bytes; null when it is not one. */
export function dataUrlBytes(url: string): Uint8Array | null {
  const m = /^data:image\/[\w.+-]+;base64,(.*)$/s.exec(url);
  if (!m) return null;
  const bin = atob(m[1] ?? '');
  return Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
}
