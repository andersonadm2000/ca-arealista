/* ---------- dano / explosão ---------- */
function explodeAt(pos,big){
  spawnBurst(pos,big?46:22,0xffb03a,big?26:16,0.9,3.2,4);
  spawnBurst(pos,big?30:14,0xff5a2a,big?18:10,1.4,4.5,2);
  spawnBurst(pos,16,0x8a97a8,big?12:8,2.2,6,1);
  var s=glowSprite(0xffd75e,big?34:18,0.95);s.position.copy(pos);scene.add(s);
  burstPool.push({s:s,v:new THREE.Vector3(),life:0.35,max:0.35,grow:big?90:50,drag:0.8,grav:0,isFlash:true});
  playSfx(big?'explosionBig':'explosion',big?1:0.85,0.97+Math.random()*0.06);
  shake=Math.min(1.4,shake+(big?0.7:0.3));
}
function damage(amount){
  if(gameOver||!playing||sunEggSeqging||spawnProtection>0||!CFG_MODO.dano)return;
  hull-=amount;dmgFlash=1;shake=Math.min(1.2,shake+0.25);
  if(hull<=0){hull=0;endGame();}
}

function endGame(){
  if(sunEggSeqging){
    /* O easter egg só mostra a tela final quando a animação termina. */
    playing=false;
    return;
  }
  gameOver=true;playing=false;
  explodeAt(player.position,true);
  player.visible=false;
  if(engineGain)engineGain.gain.value=0;
  el.endsummary.innerHTML=(sunEggWorldGrey?'O sol se apagou. A cidade virou cinzas.<br>':'')+'Pontuação: <b>'+score+'</b> &nbsp;•&nbsp; Abates: <b>'+kills+'</b><br><span style="font-size:14px;opacity:.85">'+CFG_MAPA.nome+' • '+CFG_MODO.nome+' • '+Math.round(modoTempo)+'s de voo</span>';
  setTimeout(function(){if(gameOver&&!sunEggSeqging)el.endscreen.classList.remove('hidden');},900);
}

function sunScreenPos(){
  if(!sunSprite.visible)return null;
  var v3=sunSprite.position.clone().project(camera);
  if(v3.z>1||v3.z<-1)return null;
  var worldRadius=sunSprite.scale.x*0.5;
  var dist=Math.max(1,sunSprite.position.distanceTo(camera.position));
  var radius=worldRadius/(dist*Math.tan(THREE.MathUtils.degToRad(camera.fov*0.5)))*innerHeight*0.5;
  return {x:(v3.x*0.5+0.5)*innerWidth,y:(-v3.y*0.5+0.5)*innerHeight,r:Math.max(12,radius)};
}
function sunAimTarget(){
  var ss=sunScreenPos();
  if(!ss)return null;
  var d=Math.hypot(innerWidth*0.5-ss.x,innerHeight*0.5-ss.y);
  return d<Math.max(24,ss.r*0.85)?sunSprite:null;
}
function sunEggGreyWorld(){sunEggWorldGrey=true;document.body.classList.add('sun-ash');}
function showSunEggEnd(){
  if(sunEggEndShown)return;sunEggEndShown=true;
  gameOver=true;playing=false;player.visible=false;document.body.classList.remove('sun-cinematic');
  if(engineGain)engineGain.gain.value=0;
  el.endsummary.innerHTML='O sol se apagou. A cidade virou cinzas.<br>Pontuação: <b>'+score+'</b> &nbsp;•&nbsp; Abates: <b>'+kills+'</b><br><span style="font-size:14px;opacity:.85">'+CFG_MAPA.nome+' • '+CFG_MODO.nome+' • '+Math.round(modoTempo)+'s de voo</span>';
  el.endscreen.classList.remove('hidden');
}
function startSunEggSequence(){
  if(!sunEggArmed||sunEggSeqging||gameOver||!playing)return;
  var ss=sunScreenPos();
  sunEggSeqging=true;sunEggSeqT=0;sunEggWorldGrey=false;
  eggCityProgress=-1;eggBridgeProgress=-1;eggBridgePieces=[];
  firing=false;touchFiring=false;player.visible=false;
  document.body.classList.add('sun-cinematic');
  if(engineGain)engineGain.gain.value=0;
  if(ss){sunEggFlash.style.setProperty('--sun-x',ss.x+'px');sunEggFlash.style.setProperty('--sun-y',ss.y+'px');}
  sunEggFlash.style.opacity='0';
  sunEggTarget.copy(player.position).add(new THREE.Vector3(0,0,-180));
  if(!sunSprite.userData.eggBaseScale)sunSprite.userData.eggBaseScale=sunSprite.scale.x;
  eggExplosionDone=false;eggCameraLook.copy(sunSprite.position);eggPrepareEnemyJets();eggResetCarSpeeds();eggPrepareCars();eggPrepareBridges();eggPrepareRiverDebris();eggMakeAsh();waterUniforms.uDry.value=0;riverbedMat.color.copy(eggRiverbedHomeColor);waterMeshes.forEach(function(m){m.visible=true;});
  beep(65,2.1,'sawtooth',0.22,42);noiseBurst(0.65,0.4,420);
}
function resetGame(){
  eggCleanup();
  enemies.forEach(function(e){scene.remove(e);});
  enemies=[];
  bullets.forEach(function(b){b.life=0;b.m.visible=false;});
  missiles.forEach(function(m){m.life=0;m.m.visible=false;m.target=null;});
  eBullets.forEach(function(b){b.life=0;b.m.visible=false;});
  burstPool.forEach(function(b){b.life=0;b.s.visible=false;});
  player.visible=true;
  player.position.set(0,88,0);player.rotation.set(0,0,0);
  yaw=0;pitch=0;rollVis=0;speed=52;throttle=0.55;
  hull=100;score=0;kills=0;combo=0;spawnT=2.5;spawnProtection=4;shake=0;dmgFlash=0;gameOver=false;
  modoTempo=0;modoObstaculos=0;modoProximoObstaculo=90;
  sunEggSeqging=false;sunEggWorldGrey=false;sunEggSeqT=0;sunEggEndShown=false;sunEggHits=0;eggCityProgress=-1;eggBridgeProgress=-1;eggBridgePieces=[];
  document.body.style.removeProperty('--egg-grey');document.body.style.removeProperty('--egg-bright');
  eggResetCarSpeeds();waterUniforms.uDry.value=0;riverbedMat.color.copy(eggRiverbedHomeColor);waterMeshes.forEach(function(m){m.visible=true;});bedMeshes.forEach(function(m){m.visible=true;});
  if(sunSprite.userData.eggBaseScale)sunSprite.scale.set(sunSprite.userData.eggBaseScale,sunSprite.userData.eggBaseScale,1);
  sunSprite.material.color.set(0xfff3c4);sunSprite.material.opacity=0.95;
  sunEggFlash.style.opacity='0';document.body.classList.remove('sun-cinematic');
  sunSprite.visible=true;
  sunEggArmed=(mapaAtual==='rio');
  document.body.classList.remove('sun-ash');
  el.endscreen.classList.add('hidden');
  scene.fog.color.setHex(CFG_MAPA.ceu);scene.fog.density=CFG_MAPA.nevoa;
  renderer.toneMappingExposure=1.18;
  sun.intensity=1.5;sun.color.setHex(0xfff2d8);
  groundMat.color.setHex(CFG_MAPA.chao);
  groundMat.map=CFG_MAPA.rio?snowTex:grassTex;groundMat.needsUpdate=true;
  ground.position.z=0;
  snowPts.visible=!!CFG_MAPA.rio;
  cars.forEach(function(c){c.mesh.visible=!!CFG_MAPA.cidade;});
  scene.fog.color.setHex(CFG_MAPA.ceu);scene.fog.density=CFG_MAPA.nevoa;
  aplicarMapaModoHUD();
  camPos.set(0,96,30);
  for(var ri=0;ri<segments.length;ri++){ segments[ri].position.z=200-ri*SEG_LEN; buildSegment(segments[ri],ri+1); }
  refreshColliders();
  updateHUD();
}

/* ---------- tiro do jogador ---------- */
var tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3(),tmpV3=new THREE.Vector3();
function playerShoot(dt){
  fireCd-=dt;
  if(!CFG_MODO.armas||!firing||fireCd>0||sunEggSeqging)return;
  fireCd=0.12;muzzle=1;
  /* Segredo: só conta quando a mira está no sol e o jogador está atirando. */
  if(sunEggArmed&&!sunEggSeqging&&playing&&!gameOver){
    var sunScr=sunScreenPos();
    /* A mira visível está no centro, não em __aimX/__aimY da assistência. */
    if(sunScr&&Math.hypot(innerWidth*0.5-sunScr.x,innerHeight*0.5-sunScr.y)<Math.max(24,sunScr.r*0.85))sunEggRegister(2);
  }
  [-4.2,4.2].forEach(function(off){
    tmpV.set(off,0.05,1.4);
    player.localToWorld(tmpV);
    tmpV2.copy(fwd);
    fireBullet(bullets,tmpV,tmpV2,300,1.6);
  });
  playSfx('shotPlayer',0.9,0.96+Math.random()*0.08);
}

