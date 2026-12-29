#!/usr/bin/env python3
"""Monta public/index.html a partir dos arquivos desta pasta.

Uso (na raiz do projeto):  python3 fonte/montar.py

carta_tpl.html .... página inteira (HTML + JS), com os marcadores {{CSS}} e {{DADOS}}
estilo-base.css ... CSS base, entra no lugar de {{CSS}}
dados.json ........ versículos, orações e textos, entram no lugar de {{DADOS}}
"""
import json, os
aqui = os.path.dirname(os.path.abspath(__file__))
raiz = os.path.dirname(aqui)
t = open(os.path.join(aqui, "carta_tpl.html"), encoding="utf-8").read()
css = open(os.path.join(aqui, "estilo-base.css"), encoding="utf-8").read()
d = json.dumps(json.load(open(os.path.join(aqui, "dados.json"), encoding="utf-8")), ensure_ascii=False).replace("</", "<\\/")
h = t.replace("{{CSS}}", css).replace("{{DADOS}}", d)
i = h.index("</style>") + len("</style>")
doc = ('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">'
       '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">' + h[:i] + "</head><body>" + h[i:] + "</body></html>")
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
n = open(os.path.join(aqui, "natal_tpl.html"), encoding="utf-8").read()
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
n = open(os.path.join(aqui, "ano_tpl.html"), encoding="utf-8").read()
if esb:
    n = re.sub(r"(<script>)(.*?)(</script>)", lambda x: x.group(1) + compactar(x.group(2), "js").replace("</script", "<\\/script") + x.group(3), n, flags=re.S)
    n = re.sub(r"(<style>)(.*?)(</style>)", lambda x: x.group(1) + compactar(x.group(2), "css") + x.group(3), n, flags=re.S)
os.makedirs(os.path.join(raiz, "public", "ano"), exist_ok=True)
open(os.path.join(raiz, "public", "ano", "carta.html"), "w", encoding="utf-8").write(n)
print("public/ano/carta.html montado:", len(n), "caracteres")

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
