import type { VercelRequest, VercelResponse } from '@vercel/node';

const MAX_BODY = 2 * 1024 * 1024;
const BINS = ['wet', 'dry', 'recyclable', 'e-waste'];

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
  if (!raw || raw.length > MAX_BODY) return res.status(413).json({ error: 'Image too large' });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI not available' });

  let image: string;
  try {
    const parsed = JSON.parse(raw) as { image?: string };
    if (typeof parsed.image !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(parsed.image)) {
      return res.status(400).json({ error: 'Invalid image' });
    }
    image = parsed.image;
  } catch {
    return res.status(400).json({ error: 'Invalid request' });
  }

  const prompt = `Classify this waste item into exactly one of: wet, dry, recyclable, e-waste. Reply with ONLY compact JSON: {"item":"short name","bin":"one of the four","reason":"one short sentence"}. If unsure, set bin to "dry" and reason to "AI is not sure".`;
  // Google retires model names over time; try the current one, then a stable alias.
  const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest'];
  let modelIndex = 0;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODELS[modelIndex]}:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: image.slice(5, image.indexOf(';')), data: image.split(',')[1] } }] }],
          generationConfig: { temperature: 0, maxOutputTokens: 120 },
        }),
      });
      if (response.status === 404 && modelIndex < MODELS.length - 1) {
        modelIndex++;
        continue;
      }
      if (response.status === 429 || response.status >= 500) {
        await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
        continue;
      }
      if (!response.ok) return res.status(502).json({ error: 'AI not available' });
      const json = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const clean = text.replace(/```json|```/g, '').trim();
      const out = JSON.parse(clean) as { item?: string; bin?: string; reason?: string };
      if (!BINS.includes(out.bin || '')) return res.status(200).json({ available: false });
      return res.status(200).json({
        available: true,
        item: String(out.item || 'Waste item').slice(0, 60),
        bin: out.bin,
        reason: String(out.reason || '').slice(0, 160),
      });
    } catch {
      if (attempt === 3) break;
    }
  }
  return res.status(200).json({ available: false });
}
