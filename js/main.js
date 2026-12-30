/* ---------- loop principal ---------- */
var last=performance.now();
function animate(now){
  requestAnimationFrame(animate);
  var dt=Math.min(0.05,(now-last)/1000);last=now;
  if(dt<=0)dt=0.016;
  elapsed+=dt;
  waterUniforms.time.value=elapsed;

  /* entrada -> alvos de voo (física favorável: suavização + autonivelamento) */
  var kx=0,ky=0;
  if(keys['arrowleft']||keys['a'])kx-=1;
  if(keys['arrowright']||keys['d'])kx+=1;
  if(keys['arrowup']||keys['w'])ky+=1;
  if(keys['arrowdown']||keys['s'])ky-=1;
  if(keys['shift'])throttle=clamp(throttle+dt*0.8,0.15,1);
  if(keys['control'])throttle=clamp(throttle-dt*0.9,0.15,1);
  firing=touchFiring||!!keys[' '];
  var hasStick=(kx!==0||ky!==0);
  var tx=!hasStick&&joyActive?inX:(hasStick?kx:(tiltOn?tiltX:kx));
  var ty=!hasStick&&joyActive?inY:(hasStick?ky:(tiltOn?tiltY:ky));
  steerX=lerp(steerX,tx,1-Math.pow(0.0015,dt));
  window.__aimX=lerp(window.__aimX||innerWidth/2,innerWidth/2+steerX*innerWidth*0.32,dt*5);
  window.__aimY=lerp(window.__aimY||innerHeight*0.42,innerHeight*0.42-steerY*innerHeight*0.3,dt*5);
  steerY=lerp(steerY,ty,1-Math.pow(0.0015,dt));

  if(playing&&!gameOver&&!sunEggSeqging){
    spawnProtection=Math.max(0,spawnProtection-dt);
    var targetYaw=steerX*0.55;
    var targetPitch=steerY*0.38-0.02;
    yaw=lerp(yaw,targetYaw,1-Math.pow(0.01,dt));
    pitch=lerp(pitch,targetPitch,1-Math.pow(0.01,dt));
    rollVis=lerp(rollVis,-steerX*1.15+(targetYaw-yaw)*2.2,1-Math.pow(0.002,dt));
    var targetSpeed=22+throttle*78;
    speed=lerp(speed,targetSpeed,1-Math.pow(0.08,dt));

    fwd.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).normalize();
    player.position.addScaledVector(fwd,speed*dt);

    /* limites do vale + colisão amigável com o solo */
    if(player.position.x<-235){player.position.x=-235;yaw=Math.abs(yaw)*0.4;}
    if(player.position.x>235){player.position.x=235;yaw=-Math.abs(yaw)*0.4;}
    if(player.position.y<9){
      player.position.y=9;
      if(pitch<0.08)pitch=lerp(pitch,0.16,dt*4);
      damage(14*dt*3);
      if(Math.random()<0.3)spawnBurst(player.position,1,0xffffff,4,0.4,1.6,3);
    }
    if(player.position.y>210){player.position.y=210;pitch=Math.min(pitch,0);}

    /* colisão real com prédios/pontes (quarteirões): empurra pra fora + dano leve */
    if(CFG_MODO.obstaculos&&resolveCollisions(player.position,5)){
      damage(7);
      playBump();
      spawnBurst(player.position,4,0xffffff,5,0.3,1.8,3);
      floater('Bateu!','#FF9A6A');
    }

    player.rotation.set(0,0,0);
    player.rotateY(-yaw);
    player.rotateX(pitch);
    player.rotateZ(rollVis);
    /* esqueleto: asas dobram com a curva */
    player.userData.wingL.rotation.z=steerX*0.35;
    player.userData.wingR.rotation.z=steerX*0.35;
    player.userData.tail.rotation.x=-steerY*0.3;

    playerShoot(dt);

    /* rastro de fumaça */
    trailAcc+=dt;
    if(trailAcc>0.045&&speed>30){
      trailAcc=0;
      var tp=trailPool[trailIdx%trailPool.length];trailIdx++;
      tmpV.set(0,0,4.6);player.localToWorld(tmpV);
      tp.s.position.copy(tmpV);tp.s.visible=true;
      tp.life=tp.max=0.85;
      tp.s.material.opacity=0.30;
      tp.s.scale.set(1.3,1.3,1);
    }

    modoTempo+=dt;
    if(modoAtual==='desvio')score=Math.floor(modoTempo*10);
    /* spawns */
    spawnT-=dt;
    if(CFG_MODO.inimigos){
      var maxE=modoAtual==='sobrevivencia'?(3+Math.floor(modoTempo/12)):(3+Math.min(4,Math.floor(elapsed/35)));
      maxE=Math.min(maxE,10);
      if(spawnT<=0&&enemies.length<maxE){spawnEnemy();spawnT=modoAtual==='sobrevivencia'?Math.max(0.7,rand(1.8,3.2)-modoTempo*0.01):rand(1.6,3.4);}
    }
  }

  /* mira que gruda: trava no inimigo mais perto de onde você mira */
  if(playing&&window.__aimX==null){window.__aimX=innerWidth/2;window.__aimY=innerHeight*0.42;}
  var aimX=window.__aimX,aimY=window.__aimY;
  var sticky=null,stickyScore=1e18,stickyScr=null;
  /* inimigos: IA por modos (intercepta, foge, patrulha) */
  for(var ei=enemies.length-1;ei>=0;ei--){
    var e=enemies[ei],u=e.userData;
    if(sunEggSeqging)continue;
    u.wob+=dt*2;u.cd-=dt;u.evadeT-=dt;
    var distP0=e.position.distanceTo(player.position);
    var evading=false;
    for(var mi2=0;mi2<missiles.length;mi2++){
      if(missiles[mi2].life>0&&missiles[mi2].target===e)evading=true;
    }
    if(playing&&distP0<170&&Math.random()<dt*4)u.evadeT=0.8;
    if(evading)u.evadeT=Math.max(u.evadeT,0.7);
    if(u.evadeT>0){
      tmpV.set(e.position.x-player.position.x,0,e.position.z-player.position.z).normalize();
      u.vel.x+=tmpV.x*90*dt;u.vel.z+=tmpV.z*90*dt;
      u.vel.y+=rand(-20,20)*dt;
      u.speed=Math.min(u.speed+30*dt,66);
    }else if(u.mode==='headon'){
      tmpV.copy(player.position).sub(e.position).normalize();
      u.vel.x=lerp(u.vel.x,tmpV.x*36,dt*1.4);
      u.vel.y=lerp(u.vel.y,tmpV.y*22,dt*1.4);
      u.vel.z=lerp(u.vel.z,36,dt*1.8);
      u.speed=Math.min(u.speed+7*dt,58);
    }else if(u.mode==='chase'){
      tmpV.copy(player.position);tmpV.x+=Math.sin(u.wob*0.6)*26;tmpV.y+=Math.sin(u.wob*0.9+1)*7;
      tmpV.sub(e.position);
      var dch=tmpV.length();tmpV.normalize();
      if(dch<90)tmpV.add(tmpV2.set(0,0,-0.9)).normalize();
      u.vel.lerp(tmpV.multiplyScalar(42),dt*1.1);
      u.speed=Math.min(u.speed+8*dt,60);
    }else{
      u.vel.x=lerp(u.vel.x,Math.sin(u.wob*0.7)*16,dt*1.2);
      u.vel.y=lerp(u.vel.y,Math.sin(u.wob)*5,dt);
      var baseDir=u.mode==='patrol'?(e.position.z>player.position.z-120?26:-26):26;
      u.vel.z=lerp(u.vel.z,baseDir,dt*1.2);
      u.speed=Math.min(u.speed+5*dt,48);
    }
    u.vel.clampLength(0,68);
    e.position.addScaledVector(u.vel,dt);
    e.position.x=clamp(e.position.x,-238,238);
    e.position.y=clamp(e.position.y,10,200);
    if(resolveCollisions(e.position,4)){
      u.vel.multiplyScalar(-0.4);
      u.vel.y+=10*dt;u.evadeT=Math.max(u.evadeT,0.8);
      if(Math.random()<0.35)spawnBurst(e.position,3,0xffd75e,6,0.3,1.8,2);
    }
    var hdg=Math.atan2(u.vel.x,u.vel.z);
    var targetYawE=Math.PI+hdg;
    var targetPitE=clamp(-u.vel.y*0.02,-0.5,0.5);
    e.rotation.set(0,0,0);
    e.rotateY(targetYawE);
    e.rotateX(targetPitE);
    u.rol=lerp(u.rol,clamp(-u.vel.x*0.03,-0.9,0.9),dt*4);
    e.rotateZ(u.rol);
    e.userData.wingL.rotation.z=Math.sin(u.wob)*0.25+u.rol*0.2;
    e.userData.wingR.rotation.z=Math.sin(u.wob)*0.25+u.rol*0.2;
    if(playing&&!sunEggSeqging&&u.cd<=0&&distP0<330&&distP0>42){
      u.cd=rand(1.15,1.85);
      tmpV.copy(player.position);
      tmpV.x+=rand(-8,8)-u.vel.x*0.22;tmpV.y+=rand(-6,6);
      tmpV.sub(e.position).normalize();
      tmpV2.copy(e.position).addScaledVector(u.vel,0.25);
      for(var bi3=0;bi3<2;bi3++){
        fireBullet(eBullets,tmpV2.clone().add(tmpV3.set(bi3?2.2:-2.2,0,0)),tmpV,150,2.6);
      }
      playSfx('shotEnemy',0.35,0.95+Math.random()*0.1);
    }
    var distP=e.position.distanceTo(player.position);
    if(playing&&distP<760){
      tmpV.copy(e.position).project(camera);
      if(tmpV.z<1){
        var sx=(tmpV.x*0.5+0.5)*innerWidth,sy=(-tmpV.y*0.5+0.5)*innerHeight;
        var sc2=Math.hypot(sx-aimX,sy-aimY)-distP*0.12;
        if(sc2<stickyScore){stickyScore=sc2;sticky=e;stickyScr={x:sx,y:sy};}
      }
    }
    if(playing&&!u.passed&&e.position.z>player.position.z&&u.vel.z>0){
      if(Math.abs(e.position.x-player.position.x)<22&&Math.abs(e.position.y-player.position.y)<16&&distP<32){
        combo++;var bonus=25+combo*10;score+=bonus;
        floater('Desvio! +'+bonus,'#7CFFB2');beep(660,0.12,'sine',0.08,990);
      }
      u.passed=true;
    }
    if(playing&&!sunEggSeqging&&distP<11){
      explodeAt(e.position,true);
      damage(26);
      scene.remove(e);enemies.splice(ei,1);continue;
    }
    var deadAI=false;
    for(var bi2=0;bi2<bullets.length;bi2++){
      var b=bullets[bi2];if(b.life<=0)continue;
      if(b.m.position.distanceToSquared(e.position)<36){
        b.life=0;b.m.visible=false;
        u.hp--;combo=0;u.evadeT=Math.max(u.evadeT,1);
        spawnBurst(b.m.position,7,0xffd75e,9,0.4,2.2,2);
        el.hitmarker.style.opacity=1;
        setTimeout(function(){el.hitmarker.style.opacity=0;},110);
        beep(1200,0.06,'square',0.06,700);
        if(u.hp<=0){killEnemy(e,false);floater('+150 ABATE!','#FFD75E');deadAI=true;}
        break;
      }
    }
    if(deadAI)continue;
    if(e.position.z>player.position.z+300||e.position.z<player.position.z-1750){
      scene.remove(e);enemies.splice(ei,1);
    }
  }
  updateMissiles(dt);
  if(sticky&&stickyScr){
    el.lock.style.display='block';
    el.lock.style.left=stickyScr.x+'px';el.lock.style.top=stickyScr.y+'px';
    el.crosshair.style.borderColor='rgba(255,120,90,.95)';
  }else{
    el.lock.style.display='none';
    el.crosshair.style.borderColor='rgba(120,255,190,.85)';
  }

  /* projéteis */
  function updBullets(pool,hitPlayer){
    for(var i=0;i<pool.length;i++){
      var b=pool[i];if(b.life<=0)continue;
      b.life-=dt;
      b.m.position.addScaledVector(b.v,dt);
      if(b.life<=0){b.m.visible=false;continue;}
      if(colliderAt(b.m.position.x,b.m.position.z,0,b.m.position.y)){
        b.life=0;b.m.visible=false;spawnBurst(b.m.position,3,0xffd75e,6,0.25,1.6,2);continue;
      }
      if(hitPlayer&&playing&&b.m.position.distanceToSquared(player.position)<30){
        b.life=0;b.m.visible=false;
        damage(9);beep(200,0.12,'sawtooth',0.09,80);
        spawnBurst(player.position,6,0xffb03a,8,0.35,2,2);
      }
    }
  }
  updBullets(bullets,false);
  updBullets(eBullets,true);

  /* ondas de partículas */
  for(var pi=0;pi<burstPool.length;pi++){
    var bp=burstPool[pi];if(bp.life<=0)continue;
    bp.life-=dt;
    if(bp.life<=0){bp.s.visible=false;continue;}
    bp.v.y-=(bp.grav||0)*dt;
    bp.v.multiplyScalar(Math.pow(bp.drag||0.94,dt*60));
    bp.s.position.addScaledVector(bp.v,dt);
    var t=bp.life/bp.max;
    var sc=bp.grow*(1.6-t*0.9);
    bp.s.scale.set(sc,sc,1);
    bp.s.material.opacity=bp.isFlash?t*0.95:Math.min(0.95,t*1.6);
    if(bp.isFlash&&bp.life<=0&&bp.s.parent===scene){scene.remove(bp.s);burstPool.splice(pi,1);pi--;}
  }
  for(var ti2=0;ti2<trailPool.length;ti2++){
    var tp2=trailPool[ti2];if(tp2.life<=0)continue;
    tp2.life-=dt;
    if(tp2.life<=0){tp2.s.visible=false;continue;}
    var tt=tp2.life/tp2.max;
    tp2.s.material.opacity=0.30*tt;
    var tsc=1.3+(1-tt)*4.2;tp2.s.scale.set(tsc,tsc,1);
  }

  /* neve: envolve o jogador */
  var sp=snowGeo.attributes.position.array;
  for(var sn2=0;sn2<SNOW_N;sn2++){
    sp[sn2*3+1]-=snowVel[sn2*2]*dt*3.2;
    sp[sn2*3]+=Math.sin(elapsed+sn2)*dt*2;
    sp[sn2*3+2]+=speed*dt*0.85;
    var wx=sp[sn2*3],wy=sp[sn2*3+1],wz=sp[sn2*3+2];
    if(wy<0)wy=170;
    if(wz>player.position.z+50)wz-=320;
    if(wz<player.position.z-300)wz+=320;
    if(wx<player.position.x-200)wx+=400;else if(wx>player.position.x+200)wx-=400;
    sp[sn2*3]=wx;sp[sn2*3+1]=wy;sp[sn2*3+2]=wz;
  }
  snowGeo.attributes.position.needsUpdate=true;

  /* mundo infinito: recicla segmentos, água, chão, céu, sol */
  var i2;
  for(i2=0;i2<segments.length;i2++){
    var sg2=segments[i2];
    if(sg2.position.z-SEG_LEN>player.position.z+260){
      sg2.position.z-=WORLD_LEN;
      buildSegment(sg2,Math.floor(Math.random()*999)+2);
      refreshColliders();
    }
  }
  updateCars(dt);
  for(i2=0;i2<clouds.children.length;i2++){
    var cl=clouds.children[i2];
    cl.position.x+=Math.sin(elapsed*0.05+i2)*dt*2;
    if(cl.position.z>player.position.z+220){
      cl.position.z-=2300;
      cl.position.x=player.position.x+rand(-700,700);
      cl.position.y=rand(230,320);
    }
  }
  
  // Movimento do plano em passos múltiplos inteiros de repetição da textura.
  // Assim o padrão permanece preso ao mundo, inclusive quando o plano é reciclado.
  var groundTile=4200/26, groundStep=groundTile*10;
  if(Math.abs(player.position.z-ground.position.z)>groundStep*0.55)ground.position.z=Math.round(player.position.z/groundStep)*groundStep;
  sky.position.copy(camera.position);
  sunSprite.position.set(player.position.x-500,330,player.position.z-1250);
  for(i2=0;i2<farMounts.length;i2++){
    var fm2=farMounts[i2];
    if(fm2.position.z>player.position.z+300)fm2.position.z-=2100;
  }
  for(i2=0;i2<fogPlanes.length;i2++){
    var fpl=fogPlanes[i2];
    fpl.position.z+=dt*3;
    fpl.position.x+=Math.sin(elapsed*0.2+i2)*dt*1.5;
    if(fpl.position.z>player.position.z+60){
      fpl.position.z=player.position.z-rand(900,1500);
      fpl.position.x=player.position.x+rand(-200,200);
      fpl.position.y=rand(6,44);
    }
  }
  /* Luz direcional com direção fixa; o volume de sombras segue o terreno. */
  sun.target.position.set(player.position.x,0,player.position.z-60);
  sun.position.set(player.position.x-260,420,player.position.z-180);
  rimLight.position.set(player.position.x-150,90,player.position.z+160);

  /* A onda parte do sol e apaga o mundo em estágios suaves. */
  if(sunEggSeqging){
    sunEggSeqT+=dt;
    var eggP=clamp(sunEggSeqT/8.5,0,1);
    updateEggSun(eggP);
    updateEggWorld(eggP);
    updateEggEnemyJets(eggStage(eggP,0.08,0.62));
    updateEggCars(eggStage(eggP,0.12,0.66));
    updateEggRiver(eggStage(eggP,0.04,0.76));
    updateEggCity(eggStage(eggP,0.18,0.88));
    updateEggBridges(eggStage(eggP,0.32,0.94));
    eggUpdateAsh(dt,eggP);
    if(sunEggSeqT>0.55&&!eggExplosionDone){eggExplosionDone=true;explodeAt(sunSprite.position,true);}
    if(sunEggSeqT<1.4){
      var white=eggSmooth(sunEggSeqT/0.85)*clamp(1-(sunEggSeqT-0.85)/0.55,0,1);
      sunEggFlash.style.opacity=String(white*0.9);
      camPos.lerp(tmpV.set(player.position.x,player.position.y+7,player.position.z+38),1-Math.pow(0.03,dt));
      eggCameraLook.lerp(sunSprite.position,1-Math.pow(0.02,dt));camera.position.copy(camPos);camera.lookAt(eggCameraLook);
    }else{
      sunEggFlash.style.opacity='0';
      camPos.lerp(tmpV.set(player.position.x,player.position.y+34,player.position.z+92),1-Math.pow(0.08,dt));
      eggCameraLook.lerp(sunEggTarget,1-Math.pow(0.08,dt));camera.position.copy(camPos);camera.lookAt(eggCameraLook);
      if(sunEggSeqT>=12)showSunEggEnd();
    }
    renderFrame();return;
  }
  /* câmera perseguição suave */
  tmpV.set(-Math.sin(yaw)*0.4,0.30,Math.cos(yaw)*0.4);
  tmpV2.copy(player.position).addScaledVector(tmpV.multiplyScalar(24),1);
  tmpV2.y=player.position.y+6.5;
  camPos.lerp(tmpV2,1-Math.pow(0.0001,dt));
  camera.position.copy(camPos);
  if(shake>0.01){
    camera.position.x+=rand(-1,1)*shake*1.3;
    camera.position.y+=rand(-1,1)*shake*1.1;
    shake*=Math.pow(0.02,dt);
  }
  tmpV3.copy(player.position).addScaledVector(fwd,42);
  tmpV3.x+=Math.sin(yaw)*2;tmpV3.y+=1.2;
  camera.lookAt(tmpV3);
  var targetFov=64+throttle*14+(speed>85?4:0);
  if(Math.abs(camera.fov-targetFov)>0.05){camera.fov=lerp(camera.fov,targetFov,dt*3);camera.updateProjectionMatrix();}

  /* efeitos de tela */
  dmgFlash=Math.max(0,dmgFlash-dt*1.6);
  el.vignette.style.opacity=dmgFlash*0.95;
  el.speedlines.style.opacity=playing?clamp((speed-78)/40,0,0.8):0;

  /* motor sonoro */
  if(AC&&engineOsc&&soundOn&&playing){
    engineOsc.frequency.value=55+throttle*85;
    engineFilt.frequency.value=300+throttle*650;
    engineGain.gain.value=0.045+throttle*0.02;
  }else if(engineGain)engineGain.gain.value=0;

  updateFPS(now);
  if(playing||gameOver)updateHUD();
  renderFrame();
}
requestAnimationFrame(animate);

/* resize */
function onResize(){
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth,window.innerHeight);
  if(ultraRT&&ultraOn)ultraRT.setSize(renderer.domElement.width,renderer.domElement.height);
  if(aegisRT){aegisRT.setSize(renderer.domElement.width,renderer.domElement.height);aegisHalf.setSize(Math.max(2,renderer.domElement.width>>1),Math.max(2,renderer.domElement.height>>1));aegisQ.setSize(Math.max(2,renderer.domElement.width>>2),Math.max(2,renderer.domElement.height>>2));}
}
window.addEventListener('resize',onResize);

/* Seleção dos mapas e modos: cada botão atualiza a configuração antes da partida. */
function selectChoice(buttons,key,selected){
  buttons.forEach(function(b){var active=b.getAttribute(key)===selected;b.classList.toggle('on',active);b.setAttribute('aria-pressed',String(active));});
}
var mapButtons=document.querySelectorAll('[data-map]'),modeButtons=document.querySelectorAll('[data-mode]');
mapButtons.forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-map');if(!MAPAS[id])return;mapaAtual=id;CFG_MAPA=MAPAS[id];selectChoice(mapButtons,'data-map',id);});});
modeButtons.forEach(function(b){b.addEventListener('click',function(){var id=b.getAttribute('data-mode');if(!MODOS[id])return;modoAtual=id;CFG_MODO=MODOS[id];selectChoice(modeButtons,'data-mode',id);});});
selectChoice(mapButtons,'data-map',mapaAtual);selectChoice(modeButtons,'data-mode',modoAtual);
document.getElementById('menubtn').addEventListener('click',function(){eggCleanup();eggResetCarSpeeds();waterUniforms.uDry.value=0;riverbedMat.color.copy(eggRiverbedHomeColor);waterMeshes.forEach(function(m){m.visible=true;});bedMeshes.forEach(function(m){m.visible=true;});eggCityProgress=-1;eggBridgeProgress=-1;eggBridgePieces=[];document.body.style.removeProperty('--egg-grey');document.body.style.removeProperty('--egg-bright');if(sunSprite.userData.eggBaseScale)sunSprite.scale.set(sunSprite.userData.eggBaseScale,sunSprite.userData.eggBaseScale,1);sunSprite.material.color.set(0xfff3c4);sunSprite.material.opacity=0.95;sunEggSeqging=false;sunEggWorldGrey=false;document.body.classList.remove('sun-ash','sun-cinematic');sunEggFlash.style.opacity='0';sunSprite.visible=true;renderer.toneMappingExposure=1.18;sun.intensity=1.5;sun.color.setHex(0xfff2d8);groundMat.color.setHex(CFG_MAPA.chao);snowPts.visible=!!CFG_MAPA.rio;scene.fog.color.setHex(CFG_MAPA.ceu);scene.fog.density=CFG_MAPA.nevoa;playing=false;gameOver=false;el.endscreen.classList.add('hidden');el.startscreen.classList.remove('hidden');if(engineGain)engineGain.gain.value=0;});
/* botões de início/reinício */
document.getElementById('startbtn').addEventListener('click',function(){
  try{initAudio();if(AC&&AC.state==='suspended')AC.resume();}catch(_){}
  try{resetGame();}catch(err){console.error(err);floater('Erro ao preparar o mapa','#FF9A6A');return;}
  el.startscreen.classList.add('hidden');
  playing=true;gameOver=false;
  try{beep(520,0.25,'sine',0.1,880);}catch(_){}
  floater('Boa viagem!','#7CFFB2');
});
document.getElementById('againbtn').addEventListener('click',function(){
  el.endscreen.classList.add('hidden');
  try{initAudio();if(AC&&AC.state==='suspended')AC.resume();}catch(_){}
  try{resetGame();}catch(err){console.error(err);el.endscreen.classList.add('hidden');el.startscreen.classList.remove('hidden');return;}
  playing=true;gameOver=false;
  floater('De novo!','#7CFFB2');
});

updateHUD();
