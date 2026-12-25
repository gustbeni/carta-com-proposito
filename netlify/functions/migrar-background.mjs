// 25/12: copia do Cloudinary para o Netlify (Blobs, store "fotos") as fotos e vozes de todas as cartas PAGAS
// e troca os caminhos dentro de cada carta, para o site depender só do Netlify (pedido do dono).
// Rodar: GET /.netlify/functions/migrar-background?k=<chave>  (só com a chave certa; continua de onde parou)
// Andamento: GET /api/foto?migracao=<chave>
import { getStore } from "@netlify/blobs";
import { createHash } from "node:crypto";

const CHAVE = "4158dea3b8190c88c79d01f489219a9dcce772189dcfc65752b5f5ca51b0298d"; // sha256 da chave
const cartas = () => getStore({ name: "cartas", consistency: "strong" });
const fotos = () => getStore({ name: "fotos" });
const NUVEM = "https://res.cloudinary.com/kmd9kglx/";
const SITE = "https://cartacomproposito.com.br/";
const SONS = { AberturaPremium3: "video/upload/v1797117084/site/abertura_premium_3.mp3", AberturaPadrao01: "video/upload/v1797117083/site/abertura_premium_1.mp3" };
const ehCaminho = u => typeof u === "string" && !u.startsWith("f/") && /^[\w\/.-]+$/.test(u) && u.length < 300;
const ehVozNuvem = u => typeof u === "string" && /^https:\/\/res\.cloudinary\.com\/kmd9kglx\/(video|raw)\/upload\/[\w\/.,-]+$/.test(u);
const idDe = s => createHash("sha256").update(s).digest("base64").replace(/[^A-Za-z0-9]/g, "").slice(0, 22); // mesmo arquivo = mesmo id

async function copiar(url, ext) {
  const id = idDe(url), chave = id;
  if (await fotos().getMetadata(chave)) return `f/${id}.${ext}`;
  for (let t = 0; t < 3; t++) {
    try {
      const r = await fetch(url);
      if (r.status === 404) return null;
      if (r.ok) { const b = await r.arrayBuffer(); if (b.byteLength > 100) { await fotos().set(chave, b, { metadata: { ext, t: Date.now(), de: url } }); return `f/${id}.${ext}`; } }
    } catch (e) {}
    await new Promise(r => setTimeout(r, 800 * (t + 1)));
  }
  throw new Error("falhou " + url);
}
const extFoto = p => (/\.png$/i.test(p) ? "png" : /\.webp$/i.test(p) ? "webp" : "jpg");
const fotoNova = p => copiar(NUVEM + "image/upload/" + (/\.(jpe?g|png|webp)$/i.test(p) ? p : p + ".jpg"), extFoto(p));
const vozNova = async u => { const mp3 = u.replace(/\/video\/upload\/(?!br_)/, "/video/upload/br_128k/").replace(/\.[a-z0-9]+$/i, ".mp3"); const f = await copiar(mp3, "mp3"); return f ? SITE + f : null; };

async function migrarCarta(chave, st) {
  const reg = await cartas().get(chave, { type: "json" });
  if (!reg || !reg.pago || !reg.carta) return;
  const c = reg.carta, troca = {};
  const caminhos = [].concat(Array.isArray(c.fu) ? c.fu : [], c.ffu || [], Array.isArray(c.mf) ? c.mf : [], Array.isArray(c.cb) ? c.cb : []).filter(ehCaminho);
  for (const p of caminhos) if (!(p in troca)) { const n = await fotoNova(p); if (n) troca[p] = n; else st.sumidas++; }
  const vozes = [c.au, reg.vozPendente && reg.vozPendente.au].filter(ehVozNuvem);
  for (const u of vozes) if (!(u in troca)) { const n = await vozNova(u); if (n) troca[u] = n; else st.sumidas++; }
  if (!Object.keys(troca).length) return;
  // relê na hora de gravar, para não apagar uma edição feita enquanto copiava
  const novo = await cartas().get(chave, { type: "json" }); if (!novo || !novo.carta) return;
  const t = x => (typeof x === "string" && troca[x]) || x, n = novo.carta;
  if (Array.isArray(n.fu)) n.fu = n.fu.map(t); if (n.ffu) n.ffu = t(n.ffu);
  if (Array.isArray(n.mf)) n.mf = n.mf.map(t); if (Array.isArray(n.cb)) n.cb = n.cb.map(t);
  if (n.au) n.au = t(n.au); if (novo.vozPendente && novo.vozPendente.au) novo.vozPendente.au = t(novo.vozPendente.au);
  novo.nuvemAntes = { ...(novo.nuvemAntes || {}), ...Object.fromEntries(Object.entries(troca).map(([a, b]) => [b, a])) }; // para desfazer, se precisar
  await cartas().setJSON(chave, novo);
  st.cartas++; st.arquivos += Object.keys(troca).length;
}

export default async req => {
  const u = new URL(req.url), k = u.searchParams.get("k") || "";
  if (createHash("sha256").update(k).digest("hex") !== CHAVE) return;
  const ini = Date.now(), salvar = st => fotos().setJSON("_migracao", st);
  const ant = (await fotos().get("_migracao", { type: "json" })) || {};
  if (u.searchParams.get("de_novo")) { ant.cursor = ""; ant.erros = []; delete ant.fim; } // passa de novo por todas (pega as que deram erro e as pagas depois)
  if (ant.rodando && Date.now() - ant.vivo < 60e3) return; // já tem uma rodando
  const st = { cursor: ant.cursor || "", cartas: ant.cartas || 0, arquivos: ant.arquivos || 0, sumidas: ant.sumidas || 0, erros: ant.erros || [], vistas: ant.vistas || 0, rodando: true, vivo: Date.now(), comecou: ant.comecou || ini };
  await salvar(st);
  try {
    for (const [id, cam] of Object.entries(SONS)) { try { if (!(await fotos().getMetadata(id))) { const r = await fetch(NUVEM + cam); if (r.ok) await fotos().set(id, await r.arrayBuffer(), { metadata: { ext: "mp3", t: Date.now() } }); else st.erros.push("som " + id + " " + r.status); } } catch (e) { st.erros.push("som " + id); } }
    const { blobs } = await cartas().list({ prefix: "c/" });
    const lista = blobs.map(b => b.key).sort().filter(x => x > st.cursor);
    st.total = blobs.length;
    for (let i = 0; i < lista.length; i += 6) {
      if (Date.now() - ini > 13 * 60e3) { st.parou = "tempo"; break; }
      const lote = lista.slice(i, i + 6);
      await Promise.all(lote.map(ch => migrarCarta(ch, st).catch(e => { if (st.erros.length < 200) st.erros.push(ch + ": " + e.message.slice(0, 120)); })));
      st.cursor = lote[lote.length - 1]; st.vistas += lote.length; st.vivo = Date.now();
      if ((i / 6) % 10 === 0) await salvar(st);
    }
    if (st.parou !== "tempo") { st.fim = Date.now(); delete st.parou; }
  } catch (e) { st.erros.push("geral: " + e.message.slice(0, 200)); }
  st.rodando = false; st.vivo = Date.now();
  await salvar(st);
};
