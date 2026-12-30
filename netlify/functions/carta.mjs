// Entrega a carta para quem escaneou o QR code (só se estiver paga)
import { comBrindes, loja, resposta, idValido, confirmarPagamento, spotifyParaYouTube, tituloYouTube, expirou, cartaEntregue, mp } from "../lib/comum.mjs";

// 23/12: link secundário ?pg=<nº da transação>: abre antes do dia se o pagamento aprovado for desta carta
async function pgDaCarta(id, pg) {
  if (!/^\d{6,20}$/.test(pg || "")) return false;
  try { const p = await mp("/v1/payments/" + pg); return p.status === "approved" && String(p.external_reference || "").replace(/[._](voz|renova)$/, "") === id; } catch { return false; }
}

const VERSOS_DONO = { ICbDjSQ1UJ6C: ["co13_4", "co13_7", "cl3_14"] };

// 30/12 (pedido do dono): cartas em que a cliente marcou "Só na virada" sem querer: abrem já, pelo link normal
const ABRIR_JA = new Set(["wwS2y3M_0VRx"]);

// 30/12: carta que perdeu a foto da Chave do coração numa edição pelo Meu acesso: a foto volta (uma vez só)
const FOTO_CHAVE = { BUORQsTQeGLU: "f/8bDfUYC23krB7K96aTqC.jpg" };

export default async (req) => {
  const id = new URL(req.url).searchParams.get("id");
  if (!idValido(id)) return resposta({ erro: "id" }, 404);
  const reg = comBrindes(id, await loja().get("c/" + id, { type: "json" }));
  if (!reg) return resposta({ erro: "nao-encontrada" }, 404);
  let pago = reg.pago;
  if (!pago) { try { pago = await confirmarPagamento(id, reg); } catch {} }
  if (!pago) return resposta({ erro: "nao-paga" }, 404);
  // 26/12 (pedido do dono): versículos que a cliente escolheu e que mudaram depois; volta uma vez (se ela editar de novo, vale a edição dela)
  if (VERSOS_DONO[id] && reg.carta && !reg.versosDono) { reg.carta.v = VERSOS_DONO[id]; reg.versosDono = Date.now(); try { await loja().setJSON("c/" + id, reg); } catch (e) {} }
  if (FOTO_CHAVE[id] && reg.carta && !reg.fotoChave) { if (!reg.carta.cf) reg.carta.cf = FOTO_CHAVE[id]; reg.fotoChave = Date.now(); try { await loja().setJSON("c/" + id, reg); } catch (e) {} }
  const c = reg.carta || {};
  // carta Padrão: fica no ar por 7 dias depois do pagamento desde 01/12 (15 de 26/11 a 01/12; 30 dias de 10/11 a 26/11; 3 meses antes de 10/11)
  if (expirou(reg)) return resposta({ expirada: true, p: c.p, d: c.d });
  const abre = typeof c.ab === "string" ? Date.parse(c.ab) : NaN;
  const agora = abre && abre > Date.now() && (ABRIR_JA.has(id) || await pgDaCarta(id, new URL(req.url).searchParams.get("pg")));
  if (abre && abre > Date.now() && !agora) {
    // ainda não chegou o dia: entrega só o necessário para a contagem regressiva
    return resposta({ bloqueada: true, ab: new Date(abre).toISOString(), p: c.p, d: c.d, o: c.o });
  }
  // Música do Spotify: troca pela mesma música no YouTube (toca completa e começa sozinha)
  let carta = reg.carta;
  if (typeof c.ml === "string" && c.ml.startsWith("s:track/")) {
    let conv = reg.musicaYT && reg.musicaYT.de === c.ml ? reg.musicaYT : null;
    if (!conv || (conv.falhou && Date.now() - conv.falhou > 20 * 60e3)) { // 06/12: tenta de novo a cada 20 min (era 6 h)
      try { const r = await spotifyParaYouTube(c.ml.slice(2)); conv = r ? { de: c.ml, y: r.y, t: r.t, mt: r.musica ? r.musica + (r.artista ? " · " + r.artista : "") : "" } : { de: c.ml, falhou: Date.now() }; reg.musicaYT = conv; await loja().setJSON("c/" + id, reg); } catch (e) {}
    }
    if (conv && conv.y) carta = { ...c, ml: "y:" + conv.y, mt: c.mt || conv.mt || conv.t || "" };
  }
  // nome da música para o card da carta (cartas sem o nome guardado): busca uma vez e guarda
  if (typeof carta.ml === "string" && carta.ml.startsWith("y:") && !carta.mt) {
    let nm = reg.musicaNome && reg.musicaNome.de === carta.ml ? reg.musicaNome : null;
    if (!nm) { const t = await tituloYouTube(carta.ml.slice(2)); nm = { de: carta.ml, t }; reg.musicaNome = nm; try { await loja().setJSON("c/" + id, reg); } catch (e) {} }
    if (nm.t) carta = { ...carta, mt: nm.t };
  }
  return resposta({ carta: cartaEntregue(reg, carta), ...(agora ? { agora: true } : {}) });
};
export const config = { path: "/api/carta" };
