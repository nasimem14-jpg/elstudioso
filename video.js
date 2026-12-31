const BASE = "https://api.higgsfield.ai";

const MODELS = new Set([
  "alibaba/happy-wan/text-to-video",
  "alibaba/happy-wan/image-to-video",
  "alibaba/happy-wan/reference-to-video",
]);
const RESOLUTIONS = new Set(["480p", "720p", "1080p"]);
const RATIOS = new Set(["auto", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"]);

function jsonError(res, status, message) {
  return res.status(status).json({ error: message });
}

export default async function handler(req, res) {
  const { HF_API_KEY_ID: id, HF_API_KEY_SECRET: secret, APP_PASSWORD: pass } = process.env;

  if (!id || !secret || !pass) return jsonError(res, 500, "Faltan variables de entorno en Vercel.");
  if (req.headers["x-app-password"] !== pass) return jsonError(res, 401, "Contraseña incorrecta.");
  if (req.method !== "POST" && req.method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    return jsonError(res, 405, "Método no permitido.");
  }

  const headers = { Authorization: `Key ${id}:${secret}`, "Content-Type": "application/json" };

  try {
    let upstream;

    if (req.method === "POST") {
      const {
        model, prompt, duration, resolution = "720p", aspect_ratio = "16:9",
        image_url, image_urls, generate_audio = true, key,
      } = req.body || {};
      const seconds = Number(duration);

      if (!MODELS.has(model)) return jsonError(res, 400, "Selecciona un modelo válido.");
      if (typeof prompt !== "string" || !prompt.trim()) return jsonError(res, 400, "Escribe una descripción para el vídeo.");
      if (prompt.length > 25000) return jsonError(res, 400, "La descripción no puede superar 25.000 caracteres.");
      if (!Number.isInteger(seconds) || seconds < 2 || seconds > 45) return jsonError(res, 400, "La duración debe estar entre 2 y 45 segundos.");
      if (!RESOLUTIONS.has(resolution)) return jsonError(res, 400, "Resolución no válida.");
      if (!RATIOS.has(aspect_ratio)) return jsonError(res, 400, "Formato de imagen no válido.");

      const body = {
        prompt: prompt.trim(),
        duration: seconds,
        resolution,
        aspect_ratio,
        generate_audio: Boolean(generate_audio),
      };

      if (model.endsWith("/image-to-video")) {
        if (!isPublicHttpUrl(image_url)) return jsonError(res, 400, "La imagen inicial debe tener una URL pública válida.");
        body.image_url = image_url;
      } else if (model.endsWith("/reference-to-video")) {
        if (!Array.isArray(image_urls) || image_urls.length < 1 || image_urls.length > 50 ||
            !image_urls.every(isPublicHttpUrl)) {
          return jsonError(res, 400, "Añade entre 1 y 50 fotos de referencia con URL pública.");
        }
        body.image_urls = image_urls;
      }

      if (key) headers["Idempotency-Key"] = String(key).slice(0, 200);
      upstream = await fetch(`${BASE}/${model}`, { method: "POST", headers, body: JSON.stringify(body) });
    } else {
      const rid = String(req.query.id || "");
      if (!/^[\w-]+$/.test(rid)) return jsonError(res, 400, "Identificador de generación no válido.");
      upstream = await fetch(`${BASE}/requests/${encodeURIComponent(rid)}/status`, { headers });
    }

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = data.detail || data.error || data.message || data;
      const message = typeof detail === "string" ? detail : JSON.stringify(detail);
      return jsonError(res, upstream.status >= 400 && upstream.status < 500 ? upstream.status : 502,
        `Higgsfield respondió ${upstream.status}: ${message.slice(0, 500)}`);
    }
    return res.status(200).json(data);
  } catch (error) {
    return jsonError(res, 502, `No se pudo conectar con Higgsfield: ${error.message || "error de red"}`);
  }
}

function isPublicHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol);
  } catch { return false; }
}
