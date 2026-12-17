import type { Handler } from '@netlify/functions';

const MAX_BODY = 2 * 1024 * 1024; // compressed JPEG of a 1024px image

type ProviderResult = { url: string; provider: string };

/** ImgBB: free tier, no card. Key is server-side only. */
async function uploadImgBB(base64: string): Promise<ProviderResult> {
  const key = process.env.IMGBB_API_KEY;
  if (!key) throw new Error('no key');
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const body = new URLSearchParams();
      body.set('key', key);
      body.set('image', base64);
      const res = await fetch('https://api.imgbb.com/1/upload', { method: 'POST', body });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      if (!res.ok) throw new Error(`imgbb ${res.status}`);
      const json = await res.json() as { data?: { url?: string } };
      if (!json?.data?.url) throw new Error('imgbb no url');
      return { url: json.data.url, provider: 'imgbb' };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  throw new Error('imgbb exhausted');
}

/** Catbox: free, anonymous, no key or card. Permanent hosting. */
async function uploadCatbox(base64: string): Promise<ProviderResult> {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const form = new FormData();
      form.set('reqtype', 'fileupload');
      form.set('fileToUpload', new Blob([bytes], { type: 'image/jpeg' }), 'proof.jpg');
      const res = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: form });
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      if (!res.ok) throw new Error(`catbox ${res.status}`);
      const url = (await res.text()).trim();
      if (!/^https:\/\//.test(url)) throw new Error('catbox no url');
      return { url, provider: 'catbox' };
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
  throw new Error('catbox exhausted');
}

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: 'Method not allowed' };
  if (!event.body || event.body.length > MAX_BODY) return { statusCode: 413, body: JSON.stringify({ error: 'Photo too large' }) };
  let base64: string;
  try {
    const parsed = JSON.parse(event.body) as { image?: string };
    if (typeof parsed.image !== 'string') throw new Error('bad');
    const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(parsed.image);
    if (!match) throw new Error('bad');
    base64 = match[2];
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid image' }) };
  }

  for (const provider of [uploadImgBB, uploadCatbox]) {
    try {
      const result = await provider(base64);
      return { statusCode: 200, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) };
    } catch { /* try next provider */ }
  }
  return { statusCode: 502, body: JSON.stringify({ error: 'Photo upload is busy. Please try again.' }) };
};
