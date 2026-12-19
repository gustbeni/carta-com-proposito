// uso: node cartao.js <id> <nome> [tema] [saida.png]
// Gera o cartão de presente (igual ao "Cartão para imprimir" do site) com o QR em coração. Precisa do site servido em localhost:8765 (python3 -m http.server 8765 dentro de public/). As fontes do Google ficam bloqueadas aqui: usa Great Vibes no lugar de Alex Brush e Instrument Sans no lugar de DM Sans.
const { chromium } = require('playwright'); const fs = require('fs');
const [,, id, nome, tema = 'rosa', out = `cartao-${id}.png`] = process.argv;
const V = '/opt/node22/lib/node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode', QR = require(V), E = require(V + '/QRErrorCorrectLevel');
const q = new QR(-1, E.H); q.addData('https://cartacomproposito.com.br/c/' + id); q.make();
const mat = []; for (let r = 0; r < q.getModuleCount(); r++) { const row = []; for (let k = 0; k < q.getModuleCount(); k++) row.push(q.isDark(r, k) ? 1 : 0); mat.push(row); }
const F = __dirname + '/../ads/img/', K = '/mnt/skills/examples/canvas-design/canvas-fonts/';
const css = `@font-face{font-family:"Alex Brush";src:url(/__f/script.ttf)}
@font-face{font-family:"DM Sans";font-weight:100 900;src:url(/__f/sans.ttf)}
@font-face{font-family:"Playfair Display";font-style:italic;font-weight:100 900;src:url(/__f/pf.ttf)}`;
const arq = { 'script.ttf': F + 'GreatVibes-Regular.ttf', 'sans.ttf': K + 'InstrumentSans-Regular.ttf', 'pf.ttf': F + 'f_playfair_it.ttf' };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route('**/fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: css }));
  await p.route('**/__f/*', r => r.fulfill({ status: 200, contentType: 'font/ttf', body: fs.readFileSync(arq[r.request().url().split('/').pop()]) }));
  await p.route('**/e.gif*', r => r.fulfill({ status: 204 })); await p.route('**/api/**', r => r.fulfill({ status: 200, body: '{}' }));
  await p.goto('http://localhost:8765/'); await p.waitForTimeout(800);
  const natal = !!process.env.NATAL; // NATAL=1: cartão da Carta Natalina
  const png = await p.evaluate(async ({ id, nome, tema, mat, natal }) => {
    window.QRCode = function () { this._oQRCode = { getModuleCount: () => mat.length, isDark: (r, k) => !!mat[r][k] }; }; window.QRCode.CorrectLevel = { H: 2 };
    const q = qrCoracao('x', 1440); return await Art.card({ to: nome, theme: tema, initial: nome[0], natal }, q);
  }, { id, nome, tema, mat, natal });
  fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64')); console.log(out); await b.close();
})();
