// 22/12 (pedido do dono): o cartão de presente (o mesmo do "Cartão para imprimir" do site: selo, "Um presente para <nome>",
// QR em coração e Cantares 8:6) desenhado no servidor, para ir no e-mail do dono a cada carta paga.
// É uma cópia do Art.card e do qrCoracao do fonte/carta_tpl.html: se mudar o cartão lá, mude aqui também.
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import QRCode from "qrcode";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const TAU = Math.PI * 2;
const THEMES = {
  rosa: { bg1: "#5E1238", bg2: "#2A0718", acc: "#E9BC5C", ink: "#F7E4B8", ink2: "#EBCFA3", seal: "#8E1838", sealHi: "#D3466E", sealLo: "#44081B" },
  dourado: { bg1: "#53164C", bg2: "#24092A", acc: "#E9BC5C", ink: "#F7E4B8", ink2: "#EBCFA3", seal: "#8E1838", sealHi: "#D3466E", sealLo: "#44081B" },
  ceu: { bg1: "#2C2160", bg2: "#120D2E", acc: "#E9BC5C", ink: "#F7E4B8", ink2: "#EBCFA3", seal: "#23367A", sealHi: "#5A78C9", sealLo: "#0E1838" },
  lar: { bg1: "#5A2C16", bg2: "#250F06", acc: "#E9BC5C", ink: "#F7E4B8", ink2: "#EBCFA3", seal: "#7A1E22", sealHi: "#C2484A", sealLo: "#3A0A0C" },
};
const ANO = { bg1: "#1B3276", bg2: "#050B22", acc: "#F3D27A", ink: "#EEF2FF", ink2: "#D6DEF5", seal: "#B8862C", sealHi: "#F4D27E", sealLo: "#5E400F" }; // 26/12: Carta de Ano Novo
const NATAL = { bg1: "#8A1424", bg2: "#2E050C", acc: "#F3D27A", ink: "#FFF1D6", ink2: "#EBCFA3", seal: "#0F5C34", sealHi: "#3BA56A", sealLo: "#06281A" };

let fontes = false;
function carregarFontes() {
  if (fontes) return; fontes = true;
  let aqui = ""; try { aqui = dirname(fileURLToPath(import.meta.url)); } catch (e) {}
  const dirs = [process.env.LAMBDA_TASK_ROOT, process.cwd(), "/var/task"].filter(Boolean).map(b => join(b, "netlify/lib/fontes"));
  if (aqui) dirs.push(join(aqui, "fontes"), join(aqui, "../lib/fontes"), join(aqui, "../../netlify/lib/fontes"));
  for (const d of dirs) {
    if (!existsSync(join(d, "pf600i.ttf"))) continue;
    GlobalFonts.registerFromPath(join(d, "pf500i.ttf"), "Playfair Display");
    GlobalFonts.registerFromPath(join(d, "pf600i.ttf"), "Playfair Display");
    GlobalFonts.registerFromPath(join(d, "dmsans600.ttf"), "DM Sans");
    GlobalFonts.registerFromPath(join(d, "qbonito600i.ttf"), "Q Bonito"); // 23/12: J, K, Q, T, X e Z da EB Garamond (os da Playfair itálica pareciam outras letras)
    return;
  }
  console.error("cartao: fontes não achadas");
}
const lin = (x, x0, y0, x1, y1, st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
const rad = (x, cx, cy, r0, r1, st) => { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function sealDraw(x, cx, cy, r, T) {
  x.save(); x.shadowColor = "rgba(40,10,15,.35)"; x.shadowBlur = r * .35; x.shadowOffsetY = r * .12;
  x.fillStyle = rad(x, cx - r * .3, cy - r * .35, r * .1, r * 1.1, [[0, T.sealHi], [.5, T.seal], [1, T.sealLo]]);
  x.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, r2 = r * (1 + .035 * Math.sin(a * 5) + .02 * Math.sin(a * 9)); i ? x.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2) : x.moveTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); } x.fill();
  x.restore();
  x.strokeStyle = "rgba(40,0,10,.35)"; x.lineWidth = r * .03; x.beginPath(); x.arc(cx, cy, r * .86, 0, TAU); x.stroke();
  for (let k = 0; k < 28; k++) { const a = k / 28 * TAU; x.fillStyle = "rgba(40,0,10,.42)"; x.beginPath(); x.arc(cx + Math.cos(a) * r * .74, cy + Math.sin(a) * r * .74, r * .042, 0, TAU); x.fill(); }
  const u = r / 50; x.save(); x.shadowColor = "rgba(40,0,10,.6)"; x.shadowBlur = u * 2; x.fillStyle = "#F3D58A";
  x.fillRect(cx - 1.7 * u, cy - 12 * u, 3.4 * u, 25 * u); x.fillRect(cx - 9.3 * u, cy - 4.8 * u, 18.6 * u, 3.4 * u); x.restore();
}
function spaced(x, text, cx, y, sp) {
  const ch = [...text], ws = ch.map(c => x.measureText(c).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1);
  let px = cx - tot / 2; x.textAlign = "left"; ch.forEach((c, i) => { x.fillText(c, px, y); px += ws[i] + sp; }); x.textAlign = "center";
}
function anoEnfeites(x, w, h) { /* 26/12: Carta de Ano Novo: estrelinhas de ouro e prata e fogos nos cantos */
  let sd = 13; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const estrela = (cx, cy, r, cor) => { x.fillStyle = cor; x.beginPath(); x.moveTo(cx, cy - r); x.quadraticCurveTo(cx, cy, cx + r, cy); x.quadraticCurveTo(cx, cy, cx, cy + r); x.quadraticCurveTo(cx, cy, cx - r, cy); x.quadraticCurveTo(cx, cy, cx, cy - r); x.fill(); };
  x.save();
  for (let i = 0; i < 52; i++) { const px = 90 + rnd() * (w - 180), py = 90 + rnd() * (h - 180), r = 4 + rnd() * 12; if (py > 690 && py < 1500 && Math.abs(px - w / 2) < 420) continue;
    x.globalAlpha = .4 + rnd() * .5; if (r > 11) estrela(px, py, r, rnd() < .5 ? "#F6DB92" : "#E4ECFF"); else { x.fillStyle = rnd() < .5 ? "#F6DB92" : "#FFFFFF"; x.beginPath(); x.arc(px, py, r * .28, 0, TAU); x.fill(); } }
  x.globalAlpha = 1; x.lineCap = "round";
  [[150, 150, 96, "#F6DB92"], [w - 150, 150, 84, "#DCE6FF"], [w - 150, h - 150, 96, "#F6DB92"], [150, h - 150, 84, "#DCE6FF"]].forEach(([cx, cy, R, cor]) => {
    for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, r0 = R * .22, r1 = R * (.78 + (k % 2) * .22);
      const g = lin(x, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, [[0, "rgba(255,255,255,0)"], [1, cor]]);
      x.strokeStyle = g; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); x.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); x.stroke();
      x.fillStyle = cor; x.beginPath(); x.arc(cx + Math.cos(a) * (r1 + 6), cy + Math.sin(a) * (r1 + 6), 3.2, 0, TAU); x.fill(); }
    estrela(cx, cy, 16, "#FFF6DA"); });
  x.restore();
}
function natalEnfeites(x, w, h) {
  let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  x.save(); x.fillStyle = "rgba(255,255,255,.55)"; x.strokeStyle = "rgba(255,255,255,.5)"; x.lineCap = "round";
  for (let i = 0; i < 46; i++) { const px = 90 + rnd() * (w - 180), py = 90 + rnd() * (h - 180), r = 3 + rnd() * 9; if (py > 690 && py < 1500 && Math.abs(px - w / 2) < 420) continue;
    if (r > 8) { x.lineWidth = 2; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * r * 1.4, py + Math.sin(a) * r * 1.4); } x.stroke(); }
    else { x.globalAlpha = .35 + rnd() * .5; x.beginPath(); x.arc(px, py, r * .45, 0, TAU); x.fill(); x.globalAlpha = 1; } }
  x.restore();
  const folha = (cx, cy, a, s) => { x.save(); x.translate(cx, cy); x.rotate(a); x.beginPath(); x.moveTo(0, 0);
    x.bezierCurveTo(s * .2, -s * .32, s * .55, -s * .3, s, 0); x.bezierCurveTo(s * .55, s * .3, s * .2, s * .32, 0, 0);
    x.fillStyle = lin(x, 0, -s * .3, 0, s * .3, [[0, "#2F9A5A"], [1, "#0B4A28"]]); x.fill(); x.strokeStyle = "rgba(200,255,210,.35)"; x.lineWidth = 2; x.beginPath(); x.moveTo(s * .08, 0); x.lineTo(s * .9, 0); x.stroke(); x.restore(); };
  const baga = (cx, cy, r) => { x.fillStyle = rad(x, cx - r * .35, cy - r * .35, r * .1, r, [[0, "#FF8A8A"], [.5, "#D8142C"], [1, "#7A0614"]]); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  [[118, 118, 0], [w - 118, 118, Math.PI / 2], [w - 118, h - 118, Math.PI], [118, h - 118, -Math.PI / 2]].forEach(([cx, cy, a]) => {
    folha(cx, cy, a + .15, 120); folha(cx, cy, a + 1.35, 120); folha(cx, cy, a + .75, 96);
    baga(cx + Math.cos(a + .75) * 14, cy + Math.sin(a + .75) * 14, 15); baga(cx + Math.cos(a + .2) * 30, cy + Math.sin(a + .2) * 30 + 6, 13); baga(cx + Math.cos(a + 1.3) * 30 + 6, cy + Math.sin(a + 1.3) * 30, 13); });
}
function qrCoracao(text, px, natal) {
  const q = QRCode.create(text, { errorCorrectionLevel: "H" }), N = q.modules.size, dark = (r, k) => !!q.modules.get(r, k);
  const c = createCanvas(px, px), x = c.getContext("2d");
  const SC = px / 33.5, HCY = px / 2 - 2.5 * SC, M = 12.4 * SC / N, X0 = px / 2 - N * M / 2, Y0 = HCY + 1.8 * SC - N * M / 2;
  const heart = () => { x.beginPath(); for (let i = 0; i <= 200; i++) { const t = 2 * Math.PI * i / 200, hx = 16 * Math.sin(t) ** 3, hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); i ? x.lineTo(px / 2 + hx * SC, HCY - hy * SC) : x.moveTo(px / 2 + hx * SC, HCY - hy * SC); } x.closePath(); };
  heart(); x.fillStyle = "#fff"; x.fill();
  x.save(); heart(); x.clip(); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ano = natal === "ano";
  x.fillStyle = ano ? "#F3DCA0" : natal ? "#F2B9BE" : "#ECB2C0";
  for (let r = -Math.ceil(Y0 / M) - 1; r < Math.ceil((px - Y0) / M) + 1; r++) for (let k = -Math.ceil(X0 / M) - 1; k < Math.ceil((px - X0) / M) + 1; k++) {
    const keep = rnd() < .5; if (r >= -3 && r < N + 3 && k >= -3 && k < N + 3) continue;
    if (ano) x.fillStyle = (r + k) % 2 ? "#F3DCA0" : "#C9D6F2"; else if (natal) x.fillStyle = (r + k) % 2 ? "#F2B9BE" : "#B9DEC4";
    if (keep) { x.beginPath(); x.arc(X0 + (k + .5) * M, Y0 + (r + .5) * M, M * .42, 0, 7); x.fill(); }
  }
  x.restore();
  const D = ano ? "#0F1F52" : natal ? "#5A0E18" : "#3A101E", fin = (r, k) => (r < 7 && k < 7) || (r < 7 && k >= N - 7) || (r >= N - 7 && k < 7);
  x.fillStyle = D;
  for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) if (dark(r, k) && !fin(r, k)) { x.beginPath(); x.arc(X0 + (k + .5) * M, Y0 + (r + .5) * M, M * .48, 0, 7); x.fill(); }
  const rrect = (a, b, w, rd, col) => { x.beginPath(); x.moveTo(a + rd, b); x.arcTo(a + w, b, a + w, b + w, rd); x.arcTo(a + w, b + w, a, b + w, rd); x.arcTo(a, b + w, a, b, rd); x.arcTo(a, b, a + w, b, rd); x.closePath(); x.fillStyle = col; x.fill(); };
  [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([r, k]) => { const a = X0 + k * M, b = Y0 + r * M; rrect(a, b, 7 * M, M, D); rrect(a + M, b + M, 5 * M, .7 * M, "#fff"); rrect(a + 2 * M, b + 2 * M, 3 * M, .5 * M, D); });
  heart(); x.lineWidth = Math.max(2, px / 125); x.strokeStyle = "#C9983E"; x.stroke();
  return c;
}

// devolve o PNG (Buffer) do cartão. natal: Carta Natalina ou Estética Natalina
export function cartaoPNG({ link, para, tema, natal, ano, mini }) {
  carregarFontes();
  const T = ano ? ANO : natal ? NATAL : THEMES[tema] || THEMES.rosa, to = String(para || "").trim() || "você";
  const w = 1200, h = 1800, c = createCanvas(w, h), x = c.getContext("2d");
  const PF = (wt, s) => `italic ${wt} ${s}px "Q Bonito", "Playfair Display"`, DM = s => `600 ${s}px "DM Sans"`;
  const G = lin(x, 0, 0, w, 0, [[0, "#B4822C"], [.22, "#F6DB92"], [.38, "#FFF4D2"], [.55, "#D9A845"], [.78, "#FBE6A6"], [1, "#B4822C"]]);
  x.fillStyle = lin(x, 0, 0, 0, h, [[0, T.bg1], [1, T.bg2]]); x.fillRect(0, 0, w, h);
  x.fillStyle = rad(x, w / 2, 300, 0, h * .7, [[0, "rgba(255,205,130,.3)"], [1, "rgba(255,205,130,0)"]]); x.fillRect(0, 0, w, h);
  x.strokeStyle = G; x.lineWidth = 3; x.strokeRect(56, 56, w - 112, h - 112); x.globalAlpha = .45; x.lineWidth = 1.5; x.strokeRect(72, 72, w - 144, h - 144); x.globalAlpha = 1;
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  if (ano) anoEnfeites(x, w, h); else if (natal) natalEnfeites(x, w, h);
  sealDraw(x, w / 2, 290, 86, T);
  x.fillStyle = T.acc; x.font = DM(28); spaced(x, "UM PRESENTE PARA", w / 2, 492, 9);
  let fs = 144; x.font = PF(600, fs); while (x.measureText(to).width > w - 260 && fs > 58) { fs -= 6; x.font = PF(600, fs); }
  let linhas = [to];
  if (x.measureText(to).width > w - 260) {
    const quebra = () => { const out = []; let a = ""; to.split(/\s+/).forEach(p => { const t = a ? a + " " + p : p; if (a && x.measureText(t).width > w - 260) { out.push(a); a = p; } else a = t; }); if (a) out.push(a); return out; };
    fs = 80; x.font = PF(600, fs); linhas = quebra();
    while ((linhas.length * fs * 1.12 > 190 || linhas.some(l => x.measureText(l).width > w - 260)) && fs > 34) { fs -= 4; x.font = PF(600, fs); linhas = quebra(); }
  }
  const lh = fs * 1.12, y0 = linhas.length > 1 ? 640 - (linhas.length - 1) * lh / 2 + fs * .2 : 668;
  x.save(); x.shadowColor = "rgba(255,190,90,.45)"; x.shadowBlur = 30; x.fillStyle = G; linhas.forEach((l, i) => x.fillText(l, w / 2, y0 + i * lh)); x.restore();
  const hs = 720; x.save(); x.shadowColor = "rgba(255,200,110,.45)"; x.shadowBlur = 50; x.drawImage(qrCoracao(link, 1440, ano ? "ano" : natal), (w - hs) / 2, 720, hs, hs); x.restore();
  x.fillStyle = T.ink; x.font = DM(34); x.fillText("Aponte a câmera do celular", w / 2, 1470);
  x.fillStyle = G; x.font = PF(500, 38); x.fillText("“Põe-me como selo sobre o teu coração.”", w / 2, 1604);
  x.fillStyle = T.ink2; x.font = DM(19); spaced(x, "CANTARES 8:6", w / 2, 1646, 5);
  x.fillStyle = T.acc; x.font = DM(20); spaced(x, "CARTACOMPROPOSITO.COM.BR", w / 2, 1700, 5);
  if (mini) { const p = createCanvas(720, 1080); p.getContext("2d").drawImage(c, 0, 0, 720, 1080); return p.toBuffer("image/jpeg", 88); }
  return c.toBuffer("image/png");
}
