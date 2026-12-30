/* ---------- projéteis ---------- */
var bullets=[],eBullets=[];
var bulletGeo=new THREE.BoxGeometry(0.16,0.16,2.6);
var bulletMat=new THREE.MeshBasicMaterial({color:0xffe28a});
var eBulletMat=new THREE.MeshBasicMaterial({color:0xff6a4e});
for(var bl=0;bl<60;bl++){
  var bm=new THREE.Mesh(bulletGeo,bulletMat);bm.visible=false;scene.add(bm);
  bullets.push({m:bm,v:new THREE.Vector3(),life:0});
}
for(var eb=0;eb<80;eb++){
  var em=new THREE.Mesh(bulletGeo,eBulletMat);em.visible=false;scene.add(em);
  eBullets.push({m:em,v:new THREE.Vector3(),life:0});
}
function fireBullet(pool,from,dir,speed,life){
  for(var i=0;i<pool.length;i++){
    var b=pool[i];if(b.life>0)continue;
    b.life=life;b.m.visible=true;b.m.position.copy(from);
    b.v.copy(dir).multiplyScalar(speed);
    b.m.lookAt(from.clone().add(dir));
    return;
  }
}

/* ---------- mísseis teleguiados ---------- */
var missiles=[];
(function makeMissiles(){
  var bodyGeo=new THREE.CylinderGeometry(0.22,0.28,2.6,10);bodyGeo.rotateX(Math.PI/2);
  var tipGeo=new THREE.ConeGeometry(0.22,0.8,10);tipGeo.rotateX(-Math.PI/2);tipGeo.translate(0,0,1.6);
  var finGeo=new THREE.BoxGeometry(1.1,0.07,0.7);finGeo.translate(0,0,-1.05);
  var finGeo2=new THREE.BoxGeometry(0.07,1.1,0.7);finGeo2.translate(0,0,-1.05);
  var mMat=new THREE.MeshStandardMaterial({color:0xd8dee6,roughness:0.3,metalness:0.7});
  var tMat=new THREE.MeshStandardMaterial({color:0xd33a26,roughness:0.4,metalness:0.5,emissive:new THREE.Color(0xd33a26),emissiveIntensity:0.3});
  for(var mi=0;mi<6;mi++){
    var g=new THREE.Group();
    var b1=new THREE.Mesh(bodyGeo,mMat);b1.castShadow=true;g.add(b1);
    var b2=new THREE.Mesh(tipGeo,tMat);g.add(b2);
    g.add(new THREE.Mesh(finGeo,tMat));g.add(new THREE.Mesh(finGeo2,tMat));
    var ol=new THREE.Mesh(bodyGeo,outlineMat);ol.scale.setScalar(1.06);g.add(ol);
    g.userData.ol=ol;
    var fg=glowSprite(0xffa63a,2.2,0.9);fg.position.z=-1.6;g.add(fg);
    g.visible=false;scene.add(g);
    missiles.push({m:g,v:new THREE.Vector3(),target:null,life:0,trailT:0,turn:0});
  }
})();
function missileTarget(){
  var best=null,bd=1e18;
  for(var i=0;i<enemies.length;i++){
    var e=enemies[i],d=e.position.distanceToSquared(player.position);
    if(d<bd){bd=d;best=e;}
  }
  return best;
}
function fireMissile(){
  if(!playing||gameOver||sunEggSeqging||!CFG_MODO.armas)return;
  var tgt=missileTarget();
  var sunTgt=sunEggArmed&&!sunEggSeqging?sunAimTarget():null;
  if(!tgt&&!sunTgt){floater('Sem alvo travado — mire num inimigo','#FFD75E');return;}
  if(sunTgt)tgt=sunTgt;
  for(var i=0;i<missiles.length;i++){
    var ms=missiles[i];if(ms.life>0)continue;
    ms.life=9;ms.target=tgt;
    ms.v.set(-Math.sin(yaw)*6+Math.sign(tgt.position.x-player.position.x)*3,Math.sin(pitch)*6,-Math.cos(yaw)*6).normalize().multiplyScalar(Math.max(speed+22,60));
    ms.m.visible=true;
    ms.m.position.copy(player.position);
    ms.m.position.y-=2.5;
    ms.m.position.x+=Math.sign(tgt.position.x-player.position.x)*3;
    ms.trailT=0;
    beep(300,0.5,'sawtooth',0.13,1400);
    noiseBurst(0.35,0.2,1600);
    floater('Míssil lançado — alvo travado!','#FFB03A');
    return;
  }
  floater('Recarregando mísseis...','#FFD75E');
}
var _mv=new THREE.Vector3(),_mv2=new THREE.Vector3();
function updateMissiles(dt){
  for(var i=0;i<missiles.length;i++){
    var ms=missiles[i];if(ms.life<=0)continue;
    ms.life-=dt;
    var tgt=ms.target;
    if(tgt&&tgt.userData&&tgt.userData.isSun){
      if(ms.life<=0||ms.m.position.distanceToSquared(sunSprite.position)<90000){
        if(ms.m.position.distanceToSquared(sunSprite.position)<90000){
          spawnBurst(sunSprite.position,9,0xffb968,10,0.7,8,0);
          sunEggRegister(12);
        }
        ms.life=0;ms.m.visible=false;ms.target=null;continue;
      }
      _mv.copy(sunSprite.position).sub(ms.m.position).normalize();_mv2.copy(ms.v).normalize();
      if(_mv2.angleTo(_mv)>0.0001)_mv2.lerp(_mv,clamp(2.6*dt/Math.max(_mv2.angleTo(_mv),0.01),0,1)).normalize();
      ms.v.copy(_mv2).multiplyScalar(Math.min(ms.v.length()+150*dt,180));
      ms.m.position.addScaledVector(ms.v,dt);ms.m.lookAt(_mv.copy(ms.m.position).add(ms.v));
      ms.trailT-=dt;if(ms.trailT<=0){ms.trailT=0.02;var tpS=trailPool[trailIdx%trailPool.length];trailIdx++;tpS.s.position.copy(ms.m.position);tpS.s.visible=true;tpS.s.material.color.set(0xe8ddc8);tpS.life=tpS.max=0.7;tpS.s.material.opacity=0.4;tpS.s.scale.set(1.1,1.1,1);}
      continue;
    }
    if(tgt&&enemies.indexOf(tgt)===-1)tgt=null;
    if(ms.life<=0||!tgt){
      if(tgt&&ms.m.position.distanceToSquared(tgt.position)<170){
        explodeAt(tgt.position,true);
        score+=200;kills++;floater('Míssil certeiro! +200','#FFD75E');
        scene.remove(tgt);enemies.splice(enemies.indexOf(tgt),1);
      }else if(tgt){
        explodeAt(ms.m.position,false);
      }else{
        explodeAt(ms.m.position,false);
      }
      ms.life=0;ms.m.visible=false;ms.target=null;continue;
    }
    _mv.copy(tgt.position).sub(ms.m.position);
    var dist=_mv.length();_mv.normalize();
    _mv2.copy(ms.v).normalize();
    var ang=_mv2.angleTo(_mv);
    var maxTurn=2.6*dt;
    if(ang>0.0001){
      _mv2.lerp(_mv,clamp(maxTurn/Math.max(ang,0.01),0,1)).normalize();
    }
    var spd=Math.min(ms.v.length()+150*dt,180);
    ms.v.copy(_mv2).multiplyScalar(spd);
    ms.m.position.addScaledVector(ms.v,dt);
    ms.m.lookAt(_mv.copy(ms.m.position).add(ms.v));
    ms.trailT-=dt;
    if(ms.trailT<=0){
      ms.trailT=0.02;
      var tp=trailPool[trailIdx%trailPool.length];trailIdx++;
      tp.s.position.copy(ms.m.position);tp.s.visible=true;
      tp.s.material.color.set(0xe8ddc8);
      tp.life=tp.max=0.7;tp.s.material.opacity=0.4;tp.s.scale.set(1.1,1.1,1);
    }
    if(ms.m.position.distanceToSquared(tgt.position)<170){
      explodeAt(tgt.position,true);
      score+=200;kills++;floater('Míssil certeiro! +200','#FFD75E');
      scene.remove(tgt);enemies.splice(enemies.indexOf(tgt),1);
      ms.life=0;ms.m.visible=false;ms.target=null;
    }
  }
}

/* ---------- inimigos ---------- */
var enemies=[];
var eggJetMaterials=new WeakMap(),eggOwnedMaterials=[];
function eggCloneJetMaterial(orig){
  if(!orig||!orig.isMaterial)return orig||null;
  if(orig.userData&&orig.userData.eggOwned)return orig;
  if(eggJetMaterials.has(orig))return eggJetMaterials.get(orig);
  var cloned=orig.clone();cloned.userData=Object.assign({},orig.userData,{eggOwned:true});
  cloned.transparent=true;cloned.depthWrite=false;cloned.side=THREE.DoubleSide;
  eggJetMaterials.set(orig,cloned);eggOwnedMaterials.push(cloned);return cloned;
}
function eggReleaseMaterials(){eggOwnedMaterials.forEach(function(m){m.dispose();});eggOwnedMaterials=[];eggJetMaterials=new WeakMap();}
function killEnemy(e,byMissile){
  explodeAt(e.position,true);
  score+=byMissile?200:150;kills++;
  var idx=enemies.indexOf(e);
  if(idx>=0)enemies.splice(idx,1);
  scene.remove(e);
}
function spawnPositionSafe(x,y,z){
  // A montanha pode ocupar parte do vale; o ponto precisa ficar fora do cone de colisão.
  var p={x:x,y:y,z:z};
  for(var attempt=0;attempt<10;attempt++){
    if(!resolveCollisions(p,7))return p;
    // Recua para o centro do vale, onde os quarteirões ficam mais afastados.
    p.x*=0.55;
    p.z-=80;
  }
  p.x=0;return p;
}
function spawnEnemy(){
  var e=makeJet(0xd88a6a,0xff5a2a,true);
  var r=Math.random();
  var mode=r<0.42?'chase':(r<0.72?'headon':'patrol');
  e.position.set(clamp(player.position.x+rand(-160,160),-225,225),0,player.position.z-rand(600,850));
  e.position.y=clamp(player.position.y+rand(-42,55),16,185);
  var _safe=spawnPositionSafe(e.position.x,e.position.y,e.position.z);
  e.position.x=_safe.x;e.position.y=_safe.y;e.position.z=_safe.z;
  var u=e.userData;
  u.mode=mode;u.hp=3;u.fireT=rand(0.9,2.2);u.wob=rand(0,10);
  u.cd=1.2;u.evadeT=0;u.passed=false;
  u.vel=new THREE.Vector3(0,0,mode==='headon'?38:-26);
  u.rol=0;u.pit=0;
  u.outlines.forEach(function(o){o.visible=inkOn;});
  e.traverse(function(n){if(n.name==='skelMark')n.visible=!!skelOn;if(n.isMesh&&n.material&&n.material.isMeshStandardMaterial)n.material.wireframe=!!skelOn;});
  scene.add(e);enemies.push(e);
  return e;
}

