/* ---------- entrada ---------- */
window.addEventListener('keydown',function(e){
  keys[e.key.toLowerCase()]=true;
  if(e.key===' ')e.preventDefault();
  if((e.key.toLowerCase()==='m'||e.key==='Enter')&&!e.repeat){fireMissile();secretTick('M');}
});
window.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});

function playBump(){noiseBurst(0.18,0.22,500);beep(140,0.15,'sawtooth',0.09,60);}
window.__aimX=null;window.__aimY=null;
var joyCenter={x:0,y:0};
function joyPos(e){
  var r=el.joyzone.getBoundingClientRect();
  joyCenter.x=r.left+r.width/2;joyCenter.y=r.top+r.height/2;
  var dx=(e.clientX-joyCenter.x),dy=(e.clientY-joyCenter.y);
  var max=r.width/2-8,len=Math.hypot(dx,dy);
  if(len>max){dx=dx/len*max;dy=dy/len*max;}
  el.joyknob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';
  inX=dx/max;inY=-dy/max; /* cima = sobe */
  window.__aimX=joyCenter.x+inX*innerWidth*0.32;
  window.__aimY=joyCenter.y-inY*innerHeight*0.3;
}
el.joyzone.addEventListener('pointerdown',function(e){joyActive=true;joyId=e.pointerId;el.joyzone.setPointerCapture(e.pointerId);joyPos(e);});
el.joyzone.addEventListener('pointermove',function(e){if(joyActive&&e.pointerId===joyId)joyPos(e);});
function joyEnd(e){if(e.pointerId===joyId){joyActive=false;inX=0;inY=0;el.joyknob.style.transform='translate(-50%,-50%)';}}
el.joyzone.addEventListener('pointerup',joyEnd);
el.joyzone.addEventListener('pointercancel',joyEnd);

function holdBtn(elm,on,off){
  elm.addEventListener('pointerdown',function(e){e.preventDefault();on();});
  ['pointerup','pointercancel','pointerleave'].forEach(function(ev){elm.addEventListener(ev,function(){off();});});
}
holdBtn(el.firebtn,function(){touchFiring=true;},function(){touchFiring=false;});
holdBtn(el.missilebtn,function(){fireMissile();secretTick('M');},function(){});
holdBtn(document.getElementById('thrUp'),function(){throttle=clamp(throttle+0.18,0.15,1);},function(){});
holdBtn(document.getElementById('thrDn'),function(){throttle=clamp(throttle-0.18,0.15,1);},function(){});
/* Acelerômetro em tela horizontal: inclinar para frente/trás sobe/desce; para os lados, vira. */
function tiltSetBtn(on,label){
  if(!el.tiltbtn)return;
  el.tiltbtn.classList.toggle('on',on);el.tiltbtn.setAttribute('aria-pressed',String(on));
  var sp=el.tiltbtn.querySelector('span');if(sp&&label)sp.textContent=label;
}
function tiltStop(reason){
  tiltOn=false;tiltX=0;tiltY=0;tiltBase=null;clearTimeout(tiltTimer);tiltTimer=null;document.body.classList.remove('tilt-on');
  if(tiltHandler){window.removeEventListener('deviceorientation',tiltHandler);tiltHandler=null;}
  tiltSetBtn(false,'Acelerômetro');if(reason)floater(reason,'#FFD75E');
}
function tiltLevel(g,b,clockwise){
  /* Converte os ângulos brutos do aparelho para “nível” da tela deitada.
     clock = +1 se a tela está girada no sentido horário; -1 no anti-horário. */
  var turn=clockwise>0?1:-1;
  return {x:turn*b,y:-turn*g};
}
function tiltSmooth(v,target){
  /* 1 = começo rápido, 0 = bem suave. */
  return v+(target-v)*0.28;
}
function tiltStart(){
  if(typeof DeviceOrientationEvent==='undefined'){floater('Este aparelho não tem acelerômetro','#FF9A6A');return;}
  tiltBase=null;tiltCalibration=null;tiltX=0;tiltY=0;
  tiltHandler=function(ev){
    if(!Number.isFinite(ev.gamma)||!Number.isFinite(ev.beta))return;
    var angle=0;
    if(screen.orientation&&typeof screen.orientation.angle==='number')angle=screen.orientation.angle;
    else if(typeof window.orientation==='number')angle=window.orientation;
    angle=((angle%360)+360)%360;
    var clockwise=(angle===90||angle===270)?(angle===90?1:-1):(window.innerWidth>=window.innerHeight?1:-1);
    /* Em paisagem giramos os eixos brutos. Em retrato mantemos os eixos do sistema,
       para o acelerômetro não quebrar se o usuário virar a tela durante o jogo. */
    var landscape=(angle===90||angle===270)||window.innerWidth>window.innerHeight;
    var level=landscape?tiltLevel(ev.gamma,ev.beta,clockwise):{x:ev.gamma,y:ev.beta};
    if(!tiltBase||tiltBase.orientation!==angle||tiltBase.landscape!==landscape){
      if(!tiltCalibration||tiltCalibration.angle!==angle||tiltCalibration.landscape!==landscape){
        tiltCalibration={angle:angle,landscape:landscape,n:0,sx:0,cx:0,sy:0,cy:0};
        tiltBase=null;tiltX=0;tiltY=0;
        tiltSetBtn(true,'Calibrando…');
      }
      var cal=tiltCalibration,rad=Math.PI/180;
      cal.sx+=Math.sin(level.x*rad);cal.cx+=Math.cos(level.x*rad);
      cal.sy+=Math.sin(level.y*rad);cal.cy+=Math.cos(level.y*rad);cal.n++;
      if(cal.n>=8){
        tiltBase={x:Math.atan2(cal.sx,cal.cx)/rad,y:Math.atan2(cal.sy,cal.cy)/rad,orientation:angle,landscape:landscape};
        tiltCalibration=null;clearTimeout(tiltTimer);tiltTimer=null;
        tiltSetBtn(true,landscape?'Acelerômetro • Horizontal':'Acelerômetro • Vertical');
      }
      return;
    }
    var dx=((level.x-tiltBase.x+180)%360+360)%360-180;
    var dy=((level.y-tiltBase.y+180)%360+360)%360-180;
    var targetX=clamp(dx/20,-1,1);
    var targetY=clamp(-dy/20,-1,1);
    if(Math.abs(targetX)<0.04)targetX=0;
    if(Math.abs(targetY)<0.04)targetY=0;
    tiltX=tiltSmooth(tiltX,targetX);
    tiltY=tiltSmooth(tiltY,targetY);
  };
  window.addEventListener('deviceorientation',tiltHandler);
  tiltOn=true;document.body.classList.add('tilt-on');
  tiltSetBtn(true,'Acelerômetro • Horizontal');
  floater('Deite o celular e segure parado para calibrar','#7CFFB2');
  tiltTimer=setTimeout(function(){if(tiltOn&&!tiltBase)tiltStop('Sensor indisponível. Use o joystick.');},4000);
}
if(el.tiltbtn)el.tiltbtn.addEventListener('click',function(){
  if(tiltOn){tiltStop('Acelerômetro desligado');return;}
  if(el.tiltbtn.classList.contains('armed'))return;
  var request;try{request=(typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function')?DeviceOrientationEvent.requestPermission():Promise.resolve('granted');}catch(err){floater('Não deu para ativar o sensor','#FF9A6A');return;}
  el.tiltbtn.classList.add('armed');
  request.then(function(state){
    el.tiltbtn.classList.remove('armed');
    if(state==='granted')tiltStart();else floater('Permissão do sensor negada','#FF9A6A');
  }).catch(function(){el.tiltbtn.classList.remove('armed');floater('Não deu para ativar o sensor','#FF9A6A');});
});

/* toggles de efeitos */
var inkOn=true,bloomOn=true,skelOn=false;
function bindToggle(id,initial,fn){
  var b=document.getElementById(id);
  b.addEventListener('click',function(){
    var on=!b.classList.contains('on');
    b.classList.toggle('on',on);fn(on);
  });
}
function applyInk(on){
  inkOn=on;
  [player].concat(enemies).forEach(function(j){
    j.userData.outlines.forEach(function(o){o.visible=on;});
  });
  missiles.forEach(function(m){m.m.userData.ol.visible=on;});
}
function applyBloom(on){
  bloomOn=on;
  [player].concat(enemies).forEach(function(j){
    j.userData.glows.forEach(function(o){o.visible=on;});
  });
  sunSprite.visible=!sunEggWorldGrey;
}
function applySkelTo(root,on){
  if(!root||!root.traverse)return;
  root.traverse(function(n){
    if(n.name==='skelMark'){n.visible=!!on;return;}
    if(n.userData&&n.userData.isPart){n.visible=true;}
    if(n.isMesh&&n.material){
      var mats=Array.isArray(n.material)?n.material:[n.material];
      for(var mi=0;mi<mats.length;mi++){
        var mt=mats[mi];
        if(mt===outlineMat||mt===jointMat)continue;
        if(mt.isShaderMaterial||mt.isMeshBasicMaterial)continue;
        mt.wireframe=!!on;
      }
    }
  });
}
function applySkel(on){
  skelOn=on;
  applySkelTo(player,on);
  enemies.forEach(function(e){applySkelTo(e,on);});
  missiles.forEach(function(m){applySkelTo(m.m,on);});
  segments.forEach(function(sg){applySkelTo(sg,on);});
  farMounts.forEach(function(fm){applySkelTo(fm,on);});
  cars.forEach(function(c){applySkelTo(c.mesh,on);});
  clouds.traverse(function(n){if(n.isMesh&&n.material===cloudMat)n.material.wireframe=!!on;});
}
var _secretSeq=['S','S','M','M','M','B'], _secretPos=0,_secretUnlocked=false;
function secretTick(kind){
  if(_secretUnlocked)return;
  if(kind===_secretSeq[_secretPos])_secretPos++;
  else _secretPos=(kind===_secretSeq[0])?1:0;
  if(_secretPos===_secretSeq.length){
    _secretUnlocked=true;
    document.getElementById('secretbtn').style.display='inline-flex';
    floater('Botão secreto liberado','#C9A7FF');
  }
}
bindToggle('tglInk',true,applyInk);
bindToggle('tglBloom',true,function(on){applyBloom(on);secretTick('B');});
bindToggle('tglSkel',false,function(on){applySkel(on);secretTick('S');});
bindToggle('tglSound',true,function(on){soundOn=on;if(!on)Object.keys(SFX).forEach(function(k){try{SFX[k].pause();SFX[k].currentTime=0;}catch(e){}});if(engineGain)engineGain.gain.value=on&&playing?0.05:0;});

