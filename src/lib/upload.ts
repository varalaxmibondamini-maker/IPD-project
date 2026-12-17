/** Upload proof via a serverless function (key stays server-side). Retries + multi-provider
 * fallback live in the function; here we surface a plain-language message on failure. */
export async function uploadProof(_uid: string, dataUrl: string, attempt = 0): Promise<string> {
  try {
    const res = await fetch('/.netlify/functions/upload-proof', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl }),
    });
    if (!res.ok) throw new Error('upload failed');
    const data = await res.json() as { url?: string };
    if (!data.url) throw new Error('no url');
    return data.url;
  } catch {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      return uploadProof(_uid, dataUrl, attempt + 1);
    }
    throw new Error('Photo upload is busy. Please try again.');
  }
}
