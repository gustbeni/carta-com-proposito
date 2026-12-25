// 25/12: fotos e vozes das cartas guardadas no próprio Netlify (Blobs, store "fotos"),
// porque a conta do Cloudinary foi desativada (todo upload falhava e ninguém conseguia pagar).
// POST /api/foto  → guarda o arquivo (corpo cru, até 5,5 MB) e devolve { u: "f/<id>.<ext>" }
// GET  /f/<id>.<ext> → entrega o arquivo, guardado no CDN para sempre (o nome nunca muda)
import { getStore } from "@netlify/blobs";

const loja = () => getStore({ name: "fotos" });
const TIPOS = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", webm: "audio/webm", m4a: "audio/mp4", mp4: "audio/mp4", ogg: "audio/ogg", wav: "audio/wav", mp3: "audio/mpeg", aac: "audio/aac" };
const extDe = tipo => {
  const t = String(tipo || "").split(";")[0].trim().toLowerCase();
  if (t === "image/jpeg" || t === "image/jpg") return "jpg";
  if (t === "image/png") return "png";
  if (t === "image/webp") return "webp";
  if (t === "audio/webm" || t === "video/webm") return "webm";
  if (t === "audio/mp4" || t === "audio/x-m4a" || t === "audio/m4a" || t === "audio/mp4a-latm" || t === "audio/x-m4b") return "m4a";
  if (t === "video/mp4" || t === "video/quicktime" || t === "video/x-m4v") return "mp4";
  if (t === "audio/ogg" || t === "video/ogg" || t === "audio/opus") return "ogg";
  if (t === "audio/wav" || t === "audio/x-wav" || t === "audio/wave" || t === "audio/vnd.wave") return "wav";
  if (t === "audio/mpeg" || t === "audio/mp3" || t === "audio/x-mpeg" || t === "audio/x-mp3") return "mp3";
  if (t === "audio/aac" || t === "audio/x-aac" || t === "audio/aacp") return "aac";
  return "";
};
const novoId = () => { const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", b = crypto.getRandomValues(new Uint8Array(20)); return Array.from(b, x => a[x % a.length]).join(""); };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

export default async req => {
  const url = new URL(req.url);
  if (req.method === "POST") {
    const ext = extDe(req.headers.get("content-type"));
    if (!ext) return json({ erro: "tipo" }, 415);
    const buf = await req.arrayBuffer();
    if (buf.byteLength < 100) return json({ erro: "vazio" }, 400);
    if (buf.byteLength > 5.5 * 1024 * 1024) return json({ erro: "grande" }, 413);
    const id = novoId();
    await loja().set(id, buf, { metadata: { ext, t: Date.now() } });
    return json({ u: `f/${id}.${ext}` });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return json({ erro: "metodo" }, 405);
  if (url.pathname === "/api/foto" && url.searchParams.get("migracao")) { /* andamento da cópia do Cloudinary (migrar-background) */
    const { createHash } = await import("node:crypto");
    if (createHash("sha256").update(url.searchParams.get("migracao")).digest("hex") !== "4158dea3b8190c88c79d01f489219a9dcce772189dcfc65752b5f5ca51b0298d") return json({ erro: "chave" }, 403);
    return json((await loja().get("_migracao", { type: "json" })) || {});
  }
  const m = url.pathname.match(/^\/f\/([A-Za-z0-9]{12,40})\.([a-z0-9]{2,4})$/);
  if (!m || !TIPOS[m[2]]) return new Response("não achei", { status: 404 });
  const dado = await loja().get(m[1], { type: "arrayBuffer" });
  if (!dado) return new Response("não achei", { status: 404, headers: { "Cache-Control": "no-store" } });
  const tam = dado.byteLength, cab = {
    "Content-Type": TIPOS[m[2]], "Accept-Ranges": "bytes", "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Netlify-CDN-Cache-Control": "public, max-age=31536000, immutable, durable",
  };
  /* o iPhone pede o áudio em pedaços (Range); sem 206 a voz não toca */
  const r = (req.headers.get("range") || "").match(/^bytes=(\d*)-(\d*)$/);
  if (r && (r[1] || r[2])) {
    let ini = r[1] ? +r[1] : Math.max(0, tam - +r[2]), fim = r[1] && r[2] ? Math.min(+r[2], tam - 1) : tam - 1;
    if (ini >= tam || ini > fim) return new Response(null, { status: 416, headers: { ...cab, "Content-Range": `bytes */${tam}` } });
    return new Response(req.method === "HEAD" ? null : dado.slice(ini, fim + 1), { status: 206, headers: { ...cab, "Content-Range": `bytes ${ini}-${fim}/${tam}`, "Content-Length": String(fim - ini + 1) } });
  }
  return new Response(req.method === "HEAD" ? null : dado, { status: 200, headers: { ...cab, "Content-Length": String(tam) } });
};
export const config = { path: ["/api/foto", "/f/*"] };
