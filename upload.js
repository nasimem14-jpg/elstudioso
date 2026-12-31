import { handleUpload } from "@vercel/blob/client";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Método no permitido." });
  }

  if (!process.env.APP_PASSWORD) {
    return res.status(500).json({ error: "Falta APP_PASSWORD en Vercel." });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({ error: "Falta conectar Vercel Blob y configurar BLOB_READ_WRITE_TOKEN." });
  }

  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        let payload = {};
        try { payload = JSON.parse(clientPayload || "{}"); } catch {}
        if (payload.password !== process.env.APP_PASSWORD) {
          throw new Error("Contraseña incorrecta.");
        }
        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 10 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return res.status(200).json(result);
  } catch (error) {
    return res.status(400).json({ error: error.message || "No se pudo autorizar la subida." });
  }
}
