#!/usr/bin/env python3
"""Monta public/index.html a partir dos arquivos desta pasta.

Uso (na raiz do projeto):  python3 fonte/montar.py

carta_tpl.html .... página inteira (HTML + JS), com os marcadores {{CSS}} e {{DADOS}}
estilo-base.css ... CSS base, entra no lugar de {{CSS}}
dados.json ........ versículos, orações e textos, entram no lugar de {{DADOS}}
"""
import json, os, re, sys
sys.dont_write_bytecode = True
aqui = os.path.dirname(os.path.abspath(__file__))
raiz = os.path.dirname(aqui)
t = open(os.path.join(aqui, "carta_tpl.html"), encoding="utf-8").read()
css = open(os.path.join(aqui, "estilo-base.css"), encoding="utf-8").read()
d = json.dumps(json.load(open(os.path.join(aqui, "dados.json"), encoding="utf-8")), ensure_ascii=False).replace("</", "<\\/")
h = t.replace("{{CSS}}", css).replace("{{DADOS}}", d)
i = h.index("</style>") + len("</style>")
doc = ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
       '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">' + h[:i] + "</head><body>" + h[i:] + "</body></html>")
# 01/01: modo escuro forçado (navegador da Samsung, Chrome do Android): ele escurece os fundos claros, e a letra de ouro é um fundo
# recortado na letra, então sumia. Aqui o site percebe isso (html.escuro) e toda letra de ouro vira cor sólida, que não escurece.
# As regras saem sozinhas de tudo que usa background-clip:text; nos outros celulares nada muda.
DETECTA = ("<script>(()=>{try{const d=document.documentElement,e=document.createElement('div');"
           "e.style.cssText='display:none;background-color:canvas;color-scheme:light';d.appendChild(e);"
           "const c=getComputedStyle(e).backgroundColor;e.remove();"
           "const f=/^rgb\\(/.test(c)&&c!=='rgb(255, 255, 255)'&&!matchMedia('(prefers-color-scheme:dark)').matches;"
           "if(f||/SamsungBrowser/.test(navigator.userAgent))d.classList.add('escuro');if(f)d.classList.add('forcado')}catch(_){}})()</script>"
           )
# Nesse modo também: roupa de Jesus em branco sólido (o degradê ficava preto), envelope em ouro que não inverte e botões em ouro escuro com letra clara.
# A conta do navegador: fundo com brilho acima de ~205 (de 255) é invertido; abaixo fica como está.
def envelope(nt):
    p = "\nhtml.escuro " + nt
    return (p + ":where(.env-pocket) .l{background:linear-gradient(120deg,#B8862E 0%,#E8C56A 38%,#D0A143 62%,#A87522 100%)}",
            p + ":where(.env-pocket) .r{background:linear-gradient(240deg,#A8761F 0%,#E4C066 40%,#C99636 70%,#9A6A1C 100%)}",
            p + ":where(.env-pocket) .b{background:linear-gradient(0deg,#9C6B1E 0%,#DDB65E 55%,#EAC972 100%)}",
            p + ":where(.env-flap) .out{background:linear-gradient(180deg,#EBCB78 0%,#DFB95F 42%,#C28C33 100%)}")
ENVELOPE = envelope("")  # o azul do Ano Novo tem regra mais forte e continua azul
EXTRA = ("\nhtml.escuro .jz-body path[fill^='url(#jz']{fill:#F8F1E4!important}"
         + "".join(ENVELOPE) +
         "\nhtml.forcado .parch,html.forcado .parch-in{background:linear-gradient(180deg,#4A3312 0%,#3A270C 60%,#4A3312 100%)!important}"
         "\nhtml.forcado .parch-txt,html.forcado .parch-txt p{color:#FFF3CF!important}"
         "\nhtml.forcado{--gold-btn:linear-gradient(180deg,#8F6020 0%,#7A4E18 46%,#5E390E 100%)}")
def separar(sel):
    partes, nivel, a = [], 0, ""
    for c in sel:
        nivel += (c in "([") - (c in ")]")
        if c == "," and nivel == 0: partes.append(a.strip()); a = ""
        else: a += c
    return partes + [a.strip()]
def ouro_solido(doc):
    def css(x):
        s = re.sub(r"/\*.*?\*/", "", x.group(2), flags=re.S)
        ouro, tinta = [], []
        for sel, corpo in re.findall(r"([^{}]+)\{([^{}]*background-clip:text[^{}]*)\}", s):
            for p in separar(sel):
                p = "html.escuro" + p[4:] if re.match(r"html(?![\w-])", p) else "html.escuro " + p
                (tinta if "var(--ink)" in corpo else ouro).append(p)
        fim = ""
        for lista, cor in ((ouro, "#FFD978"), (tinta, "var(--ink)")):
            if lista: fim += "\n" + ",".join(dict.fromkeys(lista)) + "{background-image:none!important;color:%s!important;-webkit-text-fill-color:%s!important}" % (cor, cor)
        bot = [("html.forcado " + p) for sel, corpo in re.findall(r"([^{}]+)\{([^{}]*background:var\(--gold-btn[^{}]*)\}", s) for p in separar(sel)]
        if bot: fim += EXTRA + "\n" + ",".join(dict.fromkeys(bot)) + "{color:#FFF3CF!important;text-shadow:none!important}"
        if bot: fim += "\nhtml.forcado .btn-primary:disabled{color:rgba(251,235,216,.38)!important}\nhtml.forcado .sh-fin .btn-primary,html.forcado .pix-card .btn-primary,html.forcado .na-acesso .btn-primary{background:var(--gold-btn)!important;color:#FFF3CF!important}"
        if ".nt .env-pocket" in s and "html body .nt .env-pocket" not in s: fim += "".join(envelope(".nt .env "))  # Carta Natalina
        return x.group(1) + x.group(2) + fim + "\n" + x.group(3)
    doc = re.sub(r"(<style>)(.*?)(</style>)", css, doc, flags=re.S)
    return doc.replace("<style>", DETECTA + "<style>", 1)
doc = ouro_solido(doc)
# Código embaralhado (28/11): o JavaScript e o CSS saem compactados pelo esbuild, para dificultar quem copia o site.
# Para ler ou mudar o código, use sempre os arquivos desta pasta (fonte/). Sem esbuild, sai sem compactar (com aviso).
import re, shutil, subprocess
def achar_esbuild():
    for c in (os.environ.get("ESBUILD"), shutil.which("esbuild"), "/opt/npm-tools/node_modules/esbuild/bin/esbuild",
              os.path.join(raiz, "node_modules", "esbuild", "bin", "esbuild")):
        if c and os.path.exists(c): return c
esb = achar_esbuild()
def compactar(codigo, tipo):
    r = subprocess.run([esb, "--minify", "--loader=" + tipo, "--charset=utf8", "--legal-comments=none", "--log-level=error"],
                       input=codigo.encode("utf-8"), capture_output=True)
    if r.returncode != 0: raise SystemExit("esbuild falhou: " + r.stderr.decode("utf-8", "replace"))
    return r.stdout.decode("utf-8").strip()
if esb:
    doc = re.sub(r"(<script>)(.*?)(</script>)", lambda x: x.group(1) + compactar(x.group(2), "js").replace("</script", "<\\/script") + x.group(3), doc, flags=re.S)
    doc = re.sub(r"(<style>)(.*?)(</style>)", lambda x: x.group(1) + compactar(x.group(2), "css") + x.group(3), doc, flags=re.S)
else:
    print("AVISO: esbuild não encontrado; o site saiu sem compactar")
open(os.path.join(raiz, "public", "index.html"), "w", encoding="utf-8").write(doc)
print("public/index.html montado:", len(doc), "caracteres")

# 17/12: carta de Natal (página própria, aberta pelo site por cima da tela; só carrega para quem abre uma carta de Natal)
n = ouro_solido(open(os.path.join(aqui, "natal_tpl.html"), encoding="utf-8").read())
if esb:
    n = re.sub(r"(<script>)(.*?)(</script>)", lambda x: x.group(1) + compactar(x.group(2), "js").replace("</script", "<\\/script") + x.group(3), n, flags=re.S)
    n = re.sub(r"(<style>)(.*?)(</style>)", lambda x: x.group(1) + compactar(x.group(2), "css") + x.group(3), n, flags=re.S)
os.makedirs(os.path.join(raiz, "public", "natal"), exist_ok=True)
open(os.path.join(raiz, "public", "natal", "carta.html"), "w", encoding="utf-8").write(n)
print("public/natal/carta.html montado:", len(n), "caracteres")

# 22/12: música de Natal ("Noite Feliz") sozinha, para a Estética Natalina da carta do site (carregada só quando a carta tem esse adicional)
n0 = open(os.path.join(aqui, "natal_tpl.html"), encoding="utf-8").read()
m = re.search(r"const Musica = \(\(\) => \{.*?\n\}\)\(\);", n0, flags=re.S)
if not m: raise SystemExit("montar: não achei a Musica no natal_tpl.html")
mus = m.group(0).replace("const Musica = ", "window.MusicaNatal = ", 1)
mus = "\n".join(l for l in mus.split("\n") if not l.startswith("  document.addEventListener('visibilitychange'"))  # quem para e volta é a carta do site
if esb: mus = compactar(mus, "js")
open(os.path.join(raiz, "public", "natal", "musica.js"), "w", encoding="utf-8").write(mus)
print("public/natal/musica.js montado:", len(mus), "caracteres")

# 26/12: carta de Ano Novo (mesma ideia da carta de Natal: página própria, aberta pelo site por cima da tela)
n = ouro_solido(open(os.path.join(aqui, "ano_tpl.html"), encoding="utf-8").read())
if esb:
    n = re.sub(r"(<script>)(.*?)(</script>)", lambda x: x.group(1) + compactar(x.group(2), "js").replace("</script", "<\\/script") + x.group(3), n, flags=re.S)
    n = re.sub(r"(<style>)(.*?)(</style>)", lambda x: x.group(1) + compactar(x.group(2), "css") + x.group(3), n, flags=re.S)
os.makedirs(os.path.join(raiz, "public", "ano"), exist_ok=True)
open(os.path.join(raiz, "public", "ano", "carta.html"), "w", encoding="utf-8").write(n)
print("public/ano/carta.html montado:", len(n), "caracteres")

# 01/01 (pedido do dono): a mesma página, com todos os efeitos e sem nada escrito de virada de ano (cartas novas, campo sv)
sys.path.insert(0, aqui)
from fogos import sem_virada
n, sobra = sem_virada(open(os.path.join(aqui, "ano_tpl.html"), encoding="utf-8").read())
if sobra: raise SystemExit("montar: a página fogos.html ainda fala de virada de ano: " + " | ".join(sobra))
n = ouro_solido(n)
if esb:
    n = re.sub(r"(<script>)(.*?)(</script>)", lambda x: x.group(1) + compactar(x.group(2), "js").replace("</script", "<\\/script") + x.group(3), n, flags=re.S)
    n = re.sub(r"(<style>)(.*?)(</style>)", lambda x: x.group(1) + compactar(x.group(2), "css") + x.group(3), n, flags=re.S)
open(os.path.join(raiz, "public", "ano", "fogos.html"), "w", encoding="utf-8").write(n)
print("public/ano/fogos.html montado:", len(n), "caracteres")

# 26/12: música da virada sozinha, para a Estética Ano Novo da carta do site (carregada só quando a carta tem esse adicional)
n0 = open(os.path.join(aqui, "ano_tpl.html"), encoding="utf-8").read()
m = re.search(r"const Musica = \(\(\) => \{.*?\n\}\)\(\);", n0, flags=re.S)
if not m: raise SystemExit("montar: não achei a Musica no ano_tpl.html")
mus = m.group(0).replace("const Musica = ", "window.MusicaAno = ", 1)
mus = "\n".join(l for l in mus.split("\n") if not l.startswith("  document.addEventListener('visibilitychange'"))
if esb: mus = compactar(mus, "js")
open(os.path.join(raiz, "public", "ano", "musica.js"), "w", encoding="utf-8").write(mus)
print("public/ano/musica.js montado:", len(mus), "caracteres")

# 29/12: abertura "Chave do coração" (carregada só quando a carta tem esse adicional ou no exemplo)
ch = open(os.path.join(aqui, "chave.js"), encoding="utf-8").read()
if esb: ch = compactar(ch, "js")
os.makedirs(os.path.join(raiz, "public", "abertura"), exist_ok=True)
open(os.path.join(raiz, "public", "abertura", "chave.js"), "w", encoding="utf-8").write(ch)
print("public/abertura/chave.js montado:", len(ch), "caracteres")
