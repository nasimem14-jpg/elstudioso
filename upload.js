import Busboy from "busboy";
import { put } from "@vercel/blob";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido." });
  }
  const pass = process.env.APP_PASSWORD;
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!pass || !token) return res.status(500).json({ error: "Faltan APP_PASSWORD o BLOB_READ_WRITE_TOKEN en Vercel." });
  if (req.headers["x-app-password"] !== pass) return res.status(401).json({ error: "Contraseña incorrecta." });

  try {
    const bb = Busboy({ headers: req.headers, limits: { files: 1, fileSize: 10 * 1024 * 1024 } });
    let uploadPromise = null;
    let tooLarge = false;
    bb.on("file", (_name, stream, info) => {
      const allowed = ["image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(info.mimeType)) {
        stream.resume();
        uploadPromise = Promise.reject(new Error("Formato no válido. Usa JPG, PNG o WEBP."));
        return;
      }
      const chunks = [];
      stream.on("limit", () => { tooLarge = true; });
      stream.on("data", chunk => chunks.push(chunk));
      uploadPromise = new Promise((resolve, reject) => {
        stream.on("end", async () => {
          try {
            if (tooLarge) throw new Error("La imagen supera el límite de 10 MB.");
            const safe = (info.filename || "referencia").replace(/[^a-zA-Z0-9._-]/g, "_");
            const blob = await put(`referencias/${Date.now()}-${safe}`, Buffer.concat(chunks), {
              access: "public", token, contentType: info.mimeType, addRandomSuffix: true
            });
            resolve(blob);
          } catch (error) { reject(error); }
        });
        stream.on("error", reject);
      });
    });
    bb.on("error", error => { throw error; });
    req.pipe(bb);
    await new Promise((resolve, reject) => {
      bb.on("finish", resolve);
      bb.on("error", reject);
      req.on("error", reject);
    });
    if (!uploadPromise) return res.status(400).json({ error: "No se ha recibido ninguna imagen." });
    const blob = await uploadPromise;
    return res.status(200).json({ url: blob.url });
  } catch (error) {
    return res.status(400).json({ error: error.message || "No se pudo subir la imagen." });
  }
}
