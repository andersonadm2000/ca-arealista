#!/usr/bin/env python3
"""Reúne os arquivos fonte na ordem original; opcionalmente gera HTML único."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
PARTS = ['js/main-base.js', 'js/renderer.js', 'js/world.js', 'js/physics.js', 'js/world-city.js', 'js/aircraft.js', 'js/world-effects.js', 'js/weapons.js', 'js/main-state.js', 'js/audio.js', 'js/controls.js', 'js/renderer-post.js', 'js/effects.js', 'js/main.js']

def main():
    game = "\n(function(){" + "".join((ROOT / f).read_text(encoding="utf-8") for f in PARTS) + "})();\n"
    (ROOT / "js/game.bundle.js").write_text(game, encoding="utf-8")
    if "--standalone" in sys.argv:
        css = (ROOT / "css/interface.css").read_text(encoding="utf-8") + "\n" + (ROOT / "css/game.css").read_text(encoding="utf-8")
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        html = html.replace('<link rel="stylesheet" href="css/interface.css">\n<link rel="stylesheet" href="css/game.css">', "<style>" + css + "</style>")
        html = html.replace('<script src="js/game.bundle.js"></script>', "<script>" + game + "</script>")
        (ROOT / "caca-rio-nevado-unico.html").write_text(html, encoding="utf-8")
    print("Jogo montado.")

if __name__ == "__main__":
    main()
