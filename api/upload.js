export default async function handler(req, res) {
  const { APP_PASSWORD: pass } = process.env;
  const clean = v => (v || '').trim().replace(/^["']|["']$/g, '');
  const id = clean(process.env.HF_API_KEY_ID), secret = clean(process.env.HF_API_KEY_SECRET);
  if (!id || !secret || !pass) return res.status(500).json({ error: 'Faltan variables de entorno en Vercel.' });
  if (req.headers['x-app-password'] !== pass) return res.status(401).json({ error: 'Contraseña incorrecta.' });
  const data = req.method === 'POST' && req.body?.data;
  if (!data) return res.status(400).json({ error: 'Falta la imagen.' });
  let step = 'pedir el enlace de subida';
  try {
    const r = await fetch('https://api.higgsfield.ai/files/generate-upload-url', {
      method: 'POST',
      headers: { Authorization: `Key ${id}:${secret}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content_type: 'image/jpeg' })
    });
    if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
    const u = await r.json();
    step = 'enviar el archivo';
    const put = await fetch(u.upload_url, { method: 'PUT', headers: u.upload_headers, body: Buffer.from(data, 'base64') });
    if (!put.ok) throw new Error(`${put.status} ${(await put.text()).slice(0, 300)}`);
    res.status(200).json({ url: u.public_url });
  } catch (e) {
    console.error(step, e);
    res.status(502).json({ error: `Falló al ${step}: ${e.message} (ID: ${id.length} caracteres, secreto: ${secret.length})` });
  }
}
