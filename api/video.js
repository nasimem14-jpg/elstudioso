const BASE = 'https://api.higgsfield.ai';
const MODELS = [
  'alibaba/happy-wan/text-to-video',
  'alibaba/happy-wan/image-to-video',
  'alibaba/happy-wan/reference-to-video'
];

export default async function handler(req, res) {
  const { HF_API_KEY_ID: id, HF_API_KEY_SECRET: secret, APP_PASSWORD: pass } = process.env;
  if (!id || !secret || !pass) return res.status(500).json({ error: 'Faltan variables de entorno en Vercel.' });
  if (req.headers['x-app-password'] !== pass) return res.status(401).json({ error: 'Contraseña incorrecta.' });
  const headers = { Authorization: `Key ${id}:${secret}`, 'Content-Type': 'application/json' };

  try {
    let r;
    if (req.method === 'POST') {
      const { model, prompt, duration, aspect_ratio, image_urls, end_image_url, resolution, generate_audio, key } = req.body || {};
      if (!MODELS.includes(model) || !prompt) return res.status(400).json({ error: 'Modelo o descripción no válidos.' });
      const body = { prompt, duration: Number(duration), resolution: ['480p','720p','1080p'].includes(resolution) ? resolution : '720p', generate_audio: generate_audio !== false };
      body.aspect_ratio = aspect_ratio;
      if (!model.endsWith('text-to-video')) {
        if (!Array.isArray(image_urls) || !image_urls.length) return res.status(400).json({ error: 'Falta la imagen.' });
        if (model.endsWith('image-to-video')) { body.image_url = image_urls[0]; body.aspect_ratio = 'auto'; if (end_image_url) body.end_image_url = end_image_url; }
        else body.image_urls = image_urls.slice(0, 50);
      }
      if (key) headers['Idempotency-Key'] = String(key);
      r = await fetch(`${BASE}/${model}`, { method: 'POST', headers, body: JSON.stringify(body) });
    } else {
      const rid = String(req.query.id || '');
      if (!/^[\w-]+$/.test(rid)) return res.status(400).json({ error: 'Identificador no válido.' });
      r = await fetch(`${BASE}/requests/${rid}/status`, { headers });
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: `Higgsfield respondió ${r.status}: ${JSON.stringify(data.detail || data).slice(0, 300)}` });
    res.status(200).json(data);
  } catch {
    res.status(502).json({ error: 'No se pudo conectar con Higgsfield.' });
  }
}
