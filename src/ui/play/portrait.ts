import { fitSize } from './hp';

/** Longest side of a stored portrait, in px. */
export const PORTRAIT_MAX = 512;

const loadImage = (url: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image could not be decoded'));
    img.src = url;
  });

/**
 * Reads an image file and returns it as a data URL no larger than PORTRAIT_MAX on its longer side (a PNG stays PNG so
 * transparency survives; anything else becomes JPEG). Throws when the file is not a readable image.
 */
export async function readPortrait(file: File): Promise<string> {
  return portraitFromBlob(file);
}

/** Same scaling for any image blob (the generated PNG goes through here too). */
export async function portraitFromBlob(file: Blob): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const { w, h } = fitSize(img.naturalWidth, img.naturalHeight, PORTRAIT_MAX);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.drawImage(img, 0, 0, w, h);
    return file.type === 'image/png'
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}
