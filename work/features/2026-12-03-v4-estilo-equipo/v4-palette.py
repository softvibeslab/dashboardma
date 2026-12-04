#!/usr/bin/env python3
"""Mapea la paleta verde/menta de V4 al lenguaje Equipo (azul), preservando S/L.

- Mapeos exactos para tokens de marca (tabla del plan).
- Rotación de matiz [60,200)->224 para el resto de verdes, S y L intactos (contraste igual).
- Exclusiones: bloque .delivery-document de styles.css, report-print.css,
  y colores semánticos (badge accepted, message success).
"""
import colorsys
import re
import sys

ROOT = "/tmp/v4-estilo/public/onboarding-v4/"
FILES = ["styles.css", "chat.css", "context-workspace.css",
         "question-workspace.css", "ecosystem-ui.css", "attachment-viewer.css"]

EXACT = {  # fuente -> destino (tokens y fallbacks var())
    "#192e29": "#182033",  # ink
    "#68746f": "#526178",  # muted
    "#216d50": "#1d4ed8",  # accent
    "#196449": "#1d4ed8",  # accent (fallback guía)
    "#7a7f3a": "#1d4ed8",  # accent (fallback mis-áreas)
    "#164f3b": "#1a3eae",  # accent hover
    "#e8f3eb": "#eaf1fc",  # mint / selección
    "#f0f1e4": "#eaf1fc",  # green-soft fallback
    "#f7f8f4": "#f2f6fb",  # paper
    "#dfe5de": "#bfcee3",  # line
    "#d8d8d2": "#bfcee3",  # line fallback
    "#d7e1d5": "#bfcee3",  # line fallback guía
    "#6b6c64": "#526178",  # muted fallback
    "#5f6f66": "#526178",  # muted fallback
    "#5d9e7e": "#1d4ed8",  # focus ring
}
PRESERVE = {  # semánticos: no tocar
    "#eaf5ee", "#cce5d7", "#27754b",          # badge accepted
    "#e9f3e4", "#d6e5cd", "#426834",          # message éxito
}
TARGET_HUE = 224 / 360.0

def expand(h):
    h = h.lower()
    body = h[1:]
    if len(body) in (3, 4):
        body = "".join(c * 2 for c in body)
    return "#" + body

def transform(m):
    raw = m.group(0)
    full = expand(raw)
    rgb, alpha = full[1:7], full[7:9]
    if ("#" + rgb) in PRESERVE:
        return raw
    if ("#" + rgb) in EXACT:
        return EXACT["#" + rgb] + alpha
    r, g, b = (int(rgb[i:i+2], 16) / 255 for i in (0, 2, 4))
    hdeg, l, s = colorsys.rgb_to_hls(r, g, b)
    hue = hdeg * 360
    if not (60 <= hue < 200) or s == 0:
        return raw
    nr, ng, nb = colorsys.hls_to_rgb(TARGET_HUE, l, s)
    out = "#%02x%02x%02x" % (round(nr * 255), round(ng * 255), round(nb * 255))
    return out + alpha

HEX = re.compile(r"#[0-9a-fA-F]{8}|#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3,4}\b")
DELIVERY_START = "/* Delivery follows the requirements document supplied by the team. */"
DELIVERY_END = "input[type=radio]"

total = 0
for name in FILES:
    path = ROOT + name
    css = open(path, encoding="utf-8").read()
    if name == "styles.css":
        a = css.index(DELIVERY_START)
        b = css.index(DELIVERY_END, a)
        head, deliv, tail = css[:a], css[a:b], css[b:]
        n0 = 0
        def count_sub(text):
            global total
            return HEX.sub(transform, text)
        new = count_sub(head) + deliv + count_sub(tail)
    else:
        new = HEX.sub(transform, css)
    changed = sum(1 for x, y in zip(HEX.findall(css), HEX.findall(new)) if x != y)
    total += changed
    open(path, "w", encoding="utf-8").write(new)
    print(f"{name}: {changed} colores cambiados")
print(f"TOTAL: {total}")
