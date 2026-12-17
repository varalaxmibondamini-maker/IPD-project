import { constants } from '../config/constants';

export async function sha256Hex(bytes: ArrayBuffer | Uint8Array): Promise<string> {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await crypto.subtle.digest('SHA-256', data as BufferSource);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function validateImage(file: File): Promise<void> {
  if (!(constants.proof.allowedTypes as readonly string[]).includes(file.type)) {
    throw new Error('Please choose a JPG, PNG or WebP image.');
  }
  if (file.size > constants.proof.maxBytes) throw new Error('Image is larger than 5 MB. Please choose a smaller photo.');
}

/** Resize so the long side is <= 1024px, returns JPEG blob + data URL. */
export async function compressImage(file: File, watermarkText?: string): Promise<{ blob: Blob; dataUrl: string }> {
  await validateImage(file);
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, constants.proof.maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (watermarkText) {
    const px = Math.max(14, Math.round(w / 28));
    ctx.font = `600 ${px}px system-ui, sans-serif`;
    ctx.textBaseline = 'bottom';
    const text = watermarkText;
    const tw = ctx.measureText(text).width;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, h - px * 2.2, Math.min(w, tw + px * 1.5), px * 1.8);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, px / 2, h - px * 0.7);
  }
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.78));
  if (!blob) throw new Error('Could not process the image. Please try again.');
  const dataUrl = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
  return { blob, dataUrl };
}
