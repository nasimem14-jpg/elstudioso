export default async function handler(req, res) {
  const { HF_API_KEY_ID: id, HF_API_KEY_SECRET: secret, APP_PASSWORD: pass } = process.env;
  if (!id || !secret || !pass) return res.status(500).json({ error: 'Faltan variables de entorno en Vercel.' });
  if (req.headers['x-app-password'] !== pass) return res.status(401).json({ error: 'Contraseña incorrecta.' });
  const data = req.method === 'POST' && req.body?.data;
  if (!data) return res.status(400).json({ error: 'Falta la imagen.' });
  try {
    const r = await fetch('https://api.higgsfield.ai/files/generate-upload-url', {
      method: 'POST',
      headers: { Authorization: `Key ${id}:${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content_type: 'image/jpeg' })
    });
    if (!r.ok) throw new Error();
    const u = await r.json();
    const put = await fetch(u.upload_url, { method: 'PUT', headers: u.upload_headers, body: Buffer.from(data, 'base64') });
    if (!put.ok) throw new Error();
    res.status(200).json({ url: u.public_url });
  } catch {
    res.status(502).json({ error: 'No se pudo subir la imagen a Higgsfield.' });
  }
}
