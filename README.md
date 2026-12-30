# Caça do Rio Nevado

Jogo 3D. O `index.html` carrega `css/` e o arquivo gerado `js/game.bundle.js`. As partes em `js/` são fontes concatenadas **na ordem original**, dentro de um único escopo; não as carregue individualmente. O Three.js permanece incorporado no HTML, como na versão anterior.

- `css/interface.css`: estilos atuais; `css/game.css`: espaço para novos estilos.
- `js/renderer.js` e `js/renderer-post.js`: renderização e shaders.
- `js/world.js`, `js/world-city.js` e `js/world-effects.js`: mapas, cidade e efeitos do mundo.
- `js/aircraft.js` e `js/weapons.js`: caça e armamentos.
- `js/physics.js`: funções de colisão.
- `js/controls.js`, `js/audio.js`, `js/effects.js`: controles, áudio e efeitos.
- `js/main-base.js`, `js/main-state.js`, `js/main.js`: utilitários, estado e loop.

Depois de editar as fontes, execute `python3 build.py` e envie **também** o `js/game.bundle.js` atualizado. Para gerar uma cópia HTML única, execute `python3 build.py --standalone`. Não edite diretamente o arquivo gerado. A lista `PARTS` em `build.py` define a ordem de carregamento; preserve-a.
