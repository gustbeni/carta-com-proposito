// Salva mudanças na carta depois de paga (até 7 dias), usando a chave secreta que ficou no celular de quem comprou
import { comBrindes, loja, resposta, idValido, limparCarta, confirmarPagamento, editarAteDe } from "../lib/comum.mjs";

export default async (req) => {
  if (req.method !== "POST") return resposta({ erro: "metodo" }, 405);
  let b; try { b = await req.json(); } catch { return resposta({ erro: "dados" }, 400); }
  if (!idValido(b.id)) return resposta({ erro: "id" }, 400);
  const reg = comBrindes(b.id, await loja().get("c/" + b.id, { type: "json" }));
  if (!reg || typeof b.chave !== "string" || b.chave !== reg.chave) return resposta({ erro: "chave" }, 403);
  if (!(await confirmarPagamento(b.id, reg, { email: false }).catch(() => false))) return resposta({ erro: "nao-paga" }, 402);
  const carta = limparCarta(b.carta, reg.plano, reg.extras);
  if (carta === "grande") return resposta({ erro: "grande" }, 413);
  if (!carta) return resposta({ erro: "carta" }, 400);
  // 30/12: a foto própria da Chave do coração nunca se perde numa edição (pelo Meu acesso ela sumia e entrava a 1ª foto da carta)
  const antes = reg.carta || {};
  if (!carta.cf && antes.cf && (reg.extras || []).includes("chave")) { carta.cf = antes.cf; if (!carta.cp && antes.cp) carta.cp = antes.cp; }
  if (antes.sr === 1) carta.sr = 1; // 31/12: "sem a roleta" (marcado pelo dono) não se perde quando o cliente edita
  if (antes.rn && !carta.rn) carta.rn = antes.rn; // 31/12: nomes da retrospectiva (marcados pelo dono)
  // 01/01: carta com fogos já paga continua como foi comprada (com ou sem os textos de virada de ano)
  if (reg.plano === "ano" || (reg.extras || []).includes("esa") || antes.th === "ano") { if (antes.sv === 1) carta.sv = 1; else delete carta.sv; }
  const igual = JSON.stringify(carta) === JSON.stringify(reg.carta);
  if (!igual) {
    if (Date.now() > editarAteDe(b.id, reg.pagoEm || reg.criado)) return resposta({ erro: "prazo" }, 409);
    reg.carta = carta; reg.editado = Date.now();
    await loja().setJSON("c/" + b.id, reg);
  }
  return resposta({ ok: true });
};
export const config = { path: "/api/atualizar" };
