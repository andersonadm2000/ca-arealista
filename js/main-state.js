/* ---------- estado do jogo ---------- */
var playing=false,gameOver=false;
var sunEggArmed=false,sunEggHits=0,sunEggSeqging=false,sunEggWorldGrey=false,sunEggSeqT=0,sunEggEndShown=false;
var sunEggFlash=document.getElementById('sunEggFlash'),sunEggTarget=new THREE.Vector3();
var eggBuildingMatrix=new THREE.Matrix4(),eggBuildingScale=new THREE.Matrix4(),eggCityProgress=-1,eggBridgeProgress=-1;
var eggBridgePieces=[];
function eggSmooth(t){t=clamp(t,0,1);return t*t*(3-2*t);}
function eggStage(t,a,b){return eggSmooth((t-a)/(b-a));}
function updateEggCity(progress){
  if(progress-eggCityProgress<0.05&&progress<1)return;
  eggCityProgress=progress;
  segments.forEach(function(seg){seg.children.forEach(function(obj){
    if(obj.userData.eggCityRoof){obj.visible=progress<0.3;return;}
    if(!obj.userData.eggCityBuildings)return;
    var original=obj.userData.eggOriginalMatrices;
    for(var n=0;n<obj.count;n++){
      var local=clamp(progress*1.35-(n%7)*0.055,0,1);
      var ruin=0.05+(n%5)*0.025;
      eggBuildingMatrix.fromArray(original,n*16);
      eggBuildingScale.makeScale(1,1-local*(1-ruin),1);
      eggBuildingMatrix.multiply(eggBuildingScale);obj.setMatrixAt(n,eggBuildingMatrix);
      if(obj.instanceColor){
        obj.getColorAt(n,obj.userData.eggBuildingColor);
        obj.setColorAt(n,obj.userData.eggBuildingColor.lerp(new THREE.Color(0x666a70),progress*0.8));
      }
    }
    obj.instanceMatrix.needsUpdate=true;if(obj.instanceColor)obj.instanceColor.needsUpdate=true;
  });});
}
function eggRegisterBridge(obj,group){
  if(!obj.visible)return;
  obj.userData.eggHome={position:obj.position.clone(),rotation:obj.rotation.clone(),scale:obj.scale.clone()};
  obj.userData.eggStart=(obj.userData.eggBridgeSupport?0.23:0.08)+Math.random()*0.25;
  if(obj.isMesh&&obj.material){if(!obj.userData.eggTemporary)eggRestoreNodes.push({node:obj,material:obj.material,visible:obj.visible,home:obj.userData.eggHome});obj.material=Array.isArray(obj.material)?obj.material.map(eggCloneJetMaterial):eggCloneJetMaterial(obj.material);}
  eggBridgePieces.push(obj);
}
var eggTempPieces=[],eggAsh=[],eggAshGeometry=null,eggAshMaterial=null,eggAshPoints=null,eggRestoreNodes=[],eggRiverDebris=[],eggRiverWrecks=[];
var eggAshEmission=0,eggCameraLook=new THREE.Vector3(),eggExplosionDone=false;
function eggPrepareBridges(){
  eggBridgePieces=[];eggBridgeProgress=-1;
  segments.forEach(function(seg){
    /* Trabalha numa cópia pois os pedaços são adicionados ao segmento. */
    seg.children.slice().forEach(function(obj){
      if(!obj.userData.eggBridgePart)return;
      if(obj.userData.eggBridgeDeck){
        eggRestoreNodes.push({node:obj,material:obj.material,visible:obj.visible});obj.visible=false;
        for(var i=0;i<8;i++){
          var piece=new THREE.Mesh(new THREE.BoxGeometry(22.4,1.4,10.4),eggCloneJetMaterial(obj.material));
          piece.position.copy(obj.position);piece.position.x+=-78.75+i*22.5;
          piece.castShadow=true;piece.receiveShadow=true;piece.userData.eggTemporary=true;
          seg.add(piece);eggTempPieces.push(piece);eggRegisterBridge(piece,0);
        }
      }else eggRegisterBridge(obj,0);
    });
  });
}
function updateEggBridges(progress){
  if(progress-eggBridgeProgress<0.015&&progress<1)return;
  eggBridgeProgress=progress;
  eggBridgePieces.forEach(function(obj,index){
    var home=obj.userData.eggHome;if(!home)return;
    var local=eggSmooth((progress-obj.userData.eggStart)/0.5);
    var sign=(index%2?1:-1);
    obj.position.copy(home.position);obj.position.y-=local*Math.max(1,home.position.y+1.4);
    obj.position.x+=local*sign*(obj.userData.eggBridgeSupport?3:6);obj.position.z+=local*sign*2;
    obj.rotation.copy(home.rotation);obj.rotation.z+=local*sign*0.58;obj.rotation.x+=local*sign*0.28;
    var mats=Array.isArray(obj.material)?obj.material:[obj.material];
    mats.forEach(function(m){if(!m||!m.userData||!m.userData.eggOwned)return;
      if(!m.userData.eggColor&&m.color)m.userData.eggColor=m.color.clone();
      if(m.color&&m.userData.eggColor)m.color.copy(m.userData.eggColor).lerp(eggAshColor,Math.min(1,progress*1.7));
      m.opacity=1-progress*0.3;
    });
    if(local>=0.995&&!obj.userData.eggBridgeSupport&&!obj.userData.eggTemporary&&index%3===0)obj.visible=false;
  });
}
var eggAshColor=new THREE.Color(0x777777);
function eggPrepareEnemyJets(){
  enemies.forEach(function(e){
    e.userData.eggHomePosition=e.position.clone();e.userData.eggHomeRotation=e.rotation.clone();
    e.traverse(function(n){
      if(n.isSprite||n.isMesh){
        if(!n.material)return;eggRestoreNodes.push({node:n,material:n.material,visible:n.visible});
        n.material=Array.isArray(n.material)?n.material.map(eggCloneJetMaterial):eggCloneJetMaterial(n.material);
        var mats=Array.isArray(n.material)?n.material:[n.material];
        mats.forEach(function(m){if(!m||!m.userData||!m.userData.eggOwned)return;
          if(m.color&&!m.userData.eggColor)m.userData.eggColor=m.color.clone();
          m.userData.eggOpacity=m.opacity;
          m.userData.eggEmissive=m.emissiveIntensity||0;
        });
      }
    });
  });
}
function updateEggEnemyJets(progress){
  enemies.forEach(function(e,idx){
    var local=eggSmooth(progress*1.25-(idx%4)*0.055);
    var home=e.userData.eggHomePosition,rotation=e.userData.eggHomeRotation;
    if(!home||!rotation)return;
    e.position.copy(home);e.position.y-=local*14;e.position.x+=(idx%2?1:-1)*local*8;e.position.z+=local*9;
    e.rotation.copy(rotation);e.rotation.x+=local*0.28;e.rotation.z+=(idx%2?1:-1)*local*0.5;
    e.traverse(function(n){if(!(n.isSprite||n.isMesh)||!n.material)return;
      var mats=Array.isArray(n.material)?n.material:[n.material];
      mats.forEach(function(m){if(!m||!m.userData||!m.userData.eggOwned)return;
        if(m.color&&m.userData.eggColor)m.color.copy(m.userData.eggColor).lerp(eggAshColor,eggStage(local,0,0.6));
        m.opacity=m.userData.eggOpacity*(1-eggStage(local,0.32,1));
        if(m.emissiveIntensity!==undefined)m.emissiveIntensity=m.userData.eggEmissive*(1-local);
      });
    });
    if(local>=0.999)e.visible=false;
  });
}
function eggMakeAsh(){
  eggAsh=[];eggAshGeometry=new THREE.BufferGeometry();
  var xyz=new Float32Array(180*3);eggAshGeometry.setAttribute('position',new THREE.BufferAttribute(xyz,3));
  eggAshGeometry.setDrawRange(0,0);
  eggAshMaterial=new THREE.PointsMaterial({color:0x929292,map:glowTex,size:9,transparent:true,opacity:0.52,depthWrite:false,blending:THREE.NormalBlending});
  eggAshPoints=new THREE.Points(eggAshGeometry,eggAshMaterial);eggAshPoints.frustumCulled=false;scene.add(eggAshPoints);
}
function eggAshEmit(v,count){
  if(!eggAshGeometry)return;
  for(var i=0;i<count&&eggAsh.length<180;i++)eggAsh.push({p:v.clone().add(new THREE.Vector3(rand(-5,5),rand(-2,5),rand(-5,5))),v:new THREE.Vector3(rand(-4,4),rand(3,12),rand(-4,4)),life:rand(1.3,2.8),max:2.8});
}
function eggUpdateAsh(dt,p){
  if(!eggAshGeometry)return;
  eggAshEmission-=dt;
  if(p>0.12&&p<0.86&&eggAshEmission<=0){
    eggAshEmission=0.18;
    enemies.forEach(function(e){if(e.visible)eggAshEmit(e.position,2);});
    cars.forEach(function(c){if(c.mesh.visible)eggAshEmit(c.mesh.position,1);});
    var active=eggBridgePieces.filter(function(o){return o.visible&&o.userData.eggStart<p;});
    for(var k=0;k<Math.min(3,active.length);k++){
      var q=active[Math.floor(Math.random()*active.length)];q.getWorldPosition(tmpV3);eggAshEmit(tmpV3,2);
    }
    eggAshEmit(tmpV3.set(player.position.x+rand(-130,130),rand(8,50),player.position.z-rand(60,280)),2);
  }
  var data=eggAshGeometry.attributes.position.array;
  for(var j=eggAsh.length-1;j>=0;j--){
    var a=eggAsh[j];a.life-=dt;if(a.life<=0){eggAsh.splice(j,1);continue;}
    a.p.addScaledVector(a.v,dt);a.v.y*=Math.pow(0.7,dt);a.v.x*=Math.pow(0.8,dt);
  }
  eggAsh.forEach(function(a,i){data[i*3]=a.p.x;data[i*3+1]=a.p.y;data[i*3+2]=a.p.z;});
  eggAshGeometry.setDrawRange(0,eggAsh.length);eggAshGeometry.attributes.position.needsUpdate=true;
  eggAshMaterial.opacity=0.48*(1-eggStage(p,0.86,1)*0.45);
}
function eggPrepareCars(){
  cars.forEach(function(c,cIdx){
    if(!c.mesh.visible)return;
    c.mesh.traverse(function(n){
      if(!n.isLight&&!(n.isSprite||n.isMesh)||!n.material)return;
      eggRestoreNodes.push({node:n,material:n.material,visible:n.visible});
      n.material=Array.isArray(n.material)?n.material.map(eggCloneJetMaterial):eggCloneJetMaterial(n.material);
      var mats=Array.isArray(n.material)?n.material:[n.material];
      mats.forEach(function(m){if(!m||!m.userData||!m.userData.eggOwned)return;
        if(m.color&&!m.userData.eggColor)m.userData.eggColor=m.color.clone();
        m.userData.eggOpacity=m.opacity;m.userData.eggEmissive=m.emissiveIntensity||0;
      });
    });
    c.eggPhase=(cIdx%5)*0.012;
    c.eggBridgeHome=(c.mesh.position.y>4&&Math.abs(c.mesh.position.x-riverXAt(c.mesh.position.z))<73)?{position:c.mesh.position.clone(),rotation:c.mesh.rotation.clone(),drift:(cIdx%2?1:-1)*4,tilt:(cIdx%2?1:-1)*0.5}:null;
  });
}
function updateEggCars(progress){
  if(progress<=0)return;
  cars.forEach(function(c){
    var local=eggSmooth(progress*1.12-(c.eggPhase||0));
    if(c.eggBridgeHome){var fall=eggStage(progress,0.24,0.82);c.mesh.position.copy(c.eggBridgeHome.position);c.mesh.position.y+=( -2.0-c.eggBridgeHome.position.y)*fall;c.mesh.position.x+=fall*c.eggBridgeHome.drift;c.mesh.rotation.copy(c.eggBridgeHome.rotation);c.mesh.rotation.z=fall*c.eggBridgeHome.tilt;}
    if(local<=0)return;
    c.mesh.traverse(function(n){
      if(!(n.isSprite||n.isMesh)||!n.material)return;
      var mats=Array.isArray(n.material)?n.material:[n.material];
      mats.forEach(function(m){if(!m||!m.userData||!m.userData.eggOwned)return;
        if(m.color&&m.userData.eggColor)m.color.copy(m.userData.eggColor).lerp(eggAshColor,eggStage(local,0,0.85));
        m.opacity=m.userData.eggOpacity*(1-eggStage(local,0.45,1)*0.88);
        if(m.emissiveIntensity!==undefined)m.emissiveIntensity=m.userData.eggEmissive*(1-local);
      });
    });
  });
}
function eggResetCarSpeeds(){cars.forEach(function(c){if(c.eggBaseSpeed===undefined)c.eggBaseSpeed=c.speed;c.speed=c.eggBaseSpeed;c.eggBridgeHome=null;});}
function eggPrepareRiverDebris(){
  // Pequenos blocos de entulho e cinza no fundo; só aparecem com a secagem.
  var geo=new THREE.DodecahedronGeometry(1,0),mat=new THREE.MeshStandardMaterial({color:0x6b6865,roughness:1,flatShading:true});
  var im=new THREE.InstancedMesh(geo,mat,100),d=new THREE.Object3D();
  for(var i=0;i<100;i++){
    var z=player.position.z-rand(10,950),x=riverXAt(z)+rand(-62,62);
    d.position.set(x,-2.05,z);d.rotation.set(rand(0,2),rand(0,6.28),rand(0,2));d.scale.set(rand(0.6,3),rand(0.2,1.2),rand(0.6,3));d.updateMatrix();im.setMatrixAt(i,d.matrix);
  }
  im.instanceMatrix.needsUpdate=true;im.visible=false;im.frustumCulled=false;scene.add(im);eggRiverDebris.push(im);
  // Alguns carros vistos na ponte caem até o leito ao mesmo tempo que os vãos.
  segments.forEach(function(seg){seg.children.forEach(function(deck){
    if(!deck.userData.eggBridgeDeck)return;
    for(var k=0;k<2;k++){
      var body=new THREE.Mesh(new THREE.BoxGeometry(2,0.7,4.5),new THREE.MeshStandardMaterial({color:0x777777,roughness:1}));
      var cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,0.6,2),body.material);cab.position.set(0,0.65,-0.2);body.add(cab);
      body.position.set(deck.position.x+(k?24:-25),deck.position.y+1,deck.position.z+(k?2:-2));
      body.rotation.y=Math.PI/2;body.userData.eggHomePosition=body.position.clone();body.userData.eggPhase=k*0.11;
      seg.add(body);eggRiverWrecks.push(body);
    }
  });});
}
function updateEggRiverDebris(p){
  eggRiverDebris.forEach(function(o){o.visible=p>0.5;});
  eggRiverWrecks.forEach(function(o,i){var q=eggStage(p,0.30+o.userData.eggPhase,0.80+o.userData.eggPhase);o.position.copy(o.userData.eggHomePosition);o.position.y+=( -1.9-o.userData.eggHomePosition.y)*q;o.position.x+=(i%2?1:-1)*3*q;o.rotation.z=(i%2?1:-1)*0.7*q;});
}
function updateEggRiver(p){
  waterUniforms.uDry.value=p;eggRiverCut.value=1;
  updateEggRiverDebris(p);
  var dryColor=new THREE.Color(0x555250);
  riverbedMat.color.copy(eggRiverbedHomeColor).lerp(dryColor,eggStage(p,0.05,0.9));
  riverbedMat.roughness=1;
  bedMeshes.forEach(function(m){m.visible=true;});
  if(p>=0.999)waterMeshes.forEach(function(m){m.visible=false;});else waterMeshes.forEach(function(m){m.visible=true;});
}
function eggCleanup(){
  eggRiverCut.value=0;
  eggRiverDebris.forEach(function(o){if(o.parent)o.parent.remove(o);o.geometry.dispose();o.material.dispose();});eggRiverDebris=[];
  eggRiverWrecks.forEach(function(o){if(o.parent)o.parent.remove(o);o.geometry.dispose();o.children.forEach(function(c){if(c.geometry)c.geometry.dispose();});o.material.dispose();});eggRiverWrecks=[];
  eggRestoreNodes.forEach(function(r){r.node.material=r.material;r.node.visible=r.visible;if(r.home){r.node.position.copy(r.home.position);r.node.rotation.copy(r.home.rotation);r.node.scale.copy(r.home.scale);}});eggRestoreNodes=[];
  eggTempPieces.forEach(function(o){if(o.parent)o.parent.remove(o);if(o.geometry)o.geometry.dispose();});eggTempPieces=[];eggBridgePieces=[];
  if(eggAshPoints)scene.remove(eggAshPoints);if(eggAshGeometry)eggAshGeometry.dispose();if(eggAshMaterial)eggAshMaterial.dispose();
  eggAshPoints=null;eggAshGeometry=null;eggAshMaterial=null;eggAsh=[];eggReleaseMaterials();
}
function updateEggSun(p){
  var heat=eggStage(p,0,0.35),fade=eggStage(p,0.25,0.72);
  var sc=sunSprite.scale.x*(1+heat*2.8);
  if(!sunSprite.userData.eggBaseScale)sunSprite.userData.eggBaseScale=sunSprite.scale.x;
  sc=sunSprite.userData.eggBaseScale*(1+heat*3.2);
  sunSprite.scale.set(sc,sc,1);
  var col=new THREE.Color(0xfff3c4);col.lerp(new THREE.Color(0xff8a4a),heat).lerp(new THREE.Color(0x5f554d),fade);
  sunSprite.material.color.copy(col);sunSprite.material.opacity=(1-fade)*0.98;
  if(fade>=1)sunSprite.visible=false;
}
function updateEggWorld(p){
  var grey=eggStage(p,0.18,0.78);var bright=1-grey*0.3;
  document.body.style.setProperty('--egg-grey',String(grey));document.body.style.setProperty('--egg-bright',String(bright));
  if(grey>0||sunEggWorldGrey){document.body.classList.add('sun-ash');}
  var fogC=new THREE.Color(CFG_MAPA.ceu).lerp(new THREE.Color(0x767b82),grey);
  scene.fog.color.copy(fogC);scene.fog.density=CFG_MAPA.nevoa+grey*0.0016;
  renderer.toneMappingExposure=1.18-grey*0.46;
  sun.intensity=lerp(1.5,0.22,grey);sun.color.setHex(0xfff2d8).lerp(new THREE.Color(0xbfc5ca),grey);
  var gcol=new THREE.Color(CFG_MAPA.chao).lerp(new THREE.Color(0x777777),grey*0.85);groundMat.color.copy(gcol);
  if(grey>0.55)snowPts.visible=false;
}
function sunEggRegister(amount){
  if(!sunEggArmed||sunEggSeqging||!playing||gameOver)return;
  sunEggHits+=amount;if(sunEggHits>=60)startSunEggSequence();
}
var hull=100,score=0,kills=0,combo=0;
var speed=52,throttle=0.55;
var yaw=0,pitch=0,rollVis=0;
var steerX=0,steerY=0,inX=0,inY=0,joyActive=false,joyId=null;
var tiltOn=false,tiltX=0,tiltY=0,tiltBase=null,tiltHandler=null,tiltTimer=null,tiltCalibration=null;
var keys={},firing=false,touchFiring=false,fireCd=0;
var spawnT=1.2,elapsed=0,dmgFlash=0,shake=0,muzzle=0,spawnProtection=0;
var camPos=new THREE.Vector3(0,96,30);
var fwd=new THREE.Vector3(0,0,-1);

var el={};
['score','kills','hullnum','hullfill','speed','alt','vignette','speedlines','lock','crosshair','hitmarker','floaters','startscreen','endscreen','endsummary','joyzone','joyknob','firebtn','missilebtn','tglUltra','fps','showhudbtn','secretbtn','modoname','modotimer','tiltbtn'].forEach(function(id){el[id]=document.getElementById(id);});

function floater(txt,color){
  var d=document.createElement('div');d.className='floater';d.textContent=txt;if(color)d.style.color=color;
  el.floaters.appendChild(d);
  setTimeout(function(){if(d.parentNode)d.parentNode.removeChild(d);},1150);
}
var fpsFrames=0,fpsLastT=performance.now(),fpsVal=0;
function updateFPS(now){
  fpsFrames++;
  if(now-fpsLastT>=500){
    fpsVal=Math.round(fpsFrames*1000/(now-fpsLastT));
    fpsFrames=0;fpsLastT=now;
    if(el.fps)el.fps.textContent=fpsVal;
  }
}
var hudFase=1, ultimoToqueHUD=null;
function applyHudFase(){
  document.body.classList.toggle('hud-fase2',hudFase===2);
  document.body.classList.toggle('hud-hidden',hudFase===3);
  if(el.showhudbtn){el.showhudbtn.classList.toggle('on',hudFase!==1);el.showhudbtn.setAttribute('aria-label',hudFase===1?'Ocultar controles de toque':'Ocultar todo o HUD');}
  ultimoToqueHUD=null;
}
function cycleHudFase(){hudFase=hudFase>=3?1:hudFase+1;applyHudFase();}
if(el.showhudbtn)el.showhudbtn.addEventListener('click',cycleHudFase);
window.addEventListener('keydown',function(ev){if(ev.key.toLowerCase()==='h'&&!ev.repeat&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey)cycleHudFase();});
document.getElementById('game').addEventListener('pointerup',function(ev){
  if(hudFase!==3)return;
  var agora=performance.now();
  if(ultimoToqueHUD && agora-ultimoToqueHUD.t<450 && Math.hypot(ev.clientX-ultimoToqueHUD.x,ev.clientY-ultimoToqueHUD.y)<45){
    hudFase=1;applyHudFase();
  }else{ultimoToqueHUD={t:agora,x:ev.clientX,y:ev.clientY};}
});

function updateHUD(){
  el.score.textContent=score;el.kills.textContent=kills;
  el.hullnum.textContent=Math.max(0,Math.round(hull))+'%';
  el.hullfill.style.width=clamp(hull,0,100)+'%';
  el.hullfill.style.background=hull>45?'linear-gradient(90deg,#37e08b,#b6ff5e)':(hull>18?'linear-gradient(90deg,#ffb03a,#ffd75e)':'linear-gradient(90deg,#ff5a4e,#ff3b30)');
  if(el.modotimer)el.modotimer.textContent=(modoAtual==='desvio'?(' • '+Math.round(modoTempo)+'s'):(' • '+Math.round(modoTempo)+'s'));
  el.speed.textContent=Math.round(speed*7.2);
  el.alt.textContent=Math.max(0,Math.round(player.position.y*3));
}

