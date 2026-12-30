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

## Sons reais usados

Os efeitos abaixo são amostras de som, reais ou simuladas, editadas (cortes, volumes e compressão MP3/OGG), usadas para tiro, explosão e lançamento de míssil:

- `audio/shot-player.*` — efeito de tiro de canhão, a partir de "Cannon Shot" de qubodup (Freesound, CC0/domínio público), https://freesound.org/people/qubodup/sounds/187767/
- `audio/shot-enemy.*` — estampido simulado com balões, "Gunshots 8" de aradlaw (Wikimedia Commons, domínio público), https://commons.wikimedia.org/wiki/File:Gunshots_8.ogg
- `audio/explosion.*` — explosão gravada em Nikko (Japão) por Fg2, "Explosion-LS100155.ogg" (domínio público), https://commons.wikimedia.org/wiki/File:Explosion-LS100155.ogg
- `audio/explosion-big.*` — "Explosion 10" de tcpp (domínio público), https://commons.wikimedia.org/wiki/File:Explosion_10.ogg
- `audio/missile.*` — lançamento do míssil Sea Wolf do HMS Richmond (Ministry of Defence, Open Government Licence), https://commons.wikimedia.org/wiki/File:Sea_Wolf_Missile_Firing_from_HMS_Richmond.ogv

O motor e os bipes de interface continuam sintetizados por Web Audio em `js/audio.js`.

O material do Ministério da Defesa britânico é usado sob a [Open Government Licence v1.0](http://www.nationalarchives.gov.uk/doc/open-government-licence/version/1/) e foi cortado e editado para o jogo. O HTML único gerado ainda precisa da pasta `audio` ao lado para reproduzir os efeitos.
