
(function(){
"use strict";
var container=document.getElementById('game');
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function lerp(a,b,t){return a+(b-a)*t;}
function rand(a,b){return a+Math.random()*(b-a);}

/* ---------- renderer / cena ---------- */
var renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.setSize(window.innerWidth,window.innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.18;
renderer.outputEncoding=THREE.sRGBEncoding;
container.appendChild(renderer.domElement);

var scene=new THREE.Scene();
scene.fog=new THREE.FogExp2((typeof CFG_MAPA!=='undefined'&&CFG_MAPA)?CFG_MAPA.ceu:0xbcd9ee,(typeof CFG_MAPA!=='undefined'&&CFG_MAPA)?CFG_MAPA.nevoa:0.00135);
var camera=new THREE.PerspectiveCamera(68,window.innerWidth/window.innerHeight,0.1,4000);
camera.position.set(0,16,26);

/* ---------- luzes ---------- */
scene.add(new THREE.HemisphereLight(0xcfe8ff,0x5a6b80,0.75));
var sun=new THREE.DirectionalLight(0xfff2d8,1.5);
sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
/* Sombras reais das malhas, com área perto do jogador e bordas suavizadas. */
sun.shadow.camera.left=-260;sun.shadow.camera.right=260;
sun.shadow.camera.top=260;sun.shadow.camera.bottom=-260;
sun.shadow.camera.near=5;sun.shadow.camera.far=1100;
sun.shadow.bias=-0.00012;sun.shadow.normalBias=0.3;
scene.add(sun);scene.add(sun.target);
var rimLight=new THREE.DirectionalLight(0x7fc4ff,0.55);
rimLight.position.set(-120,60,180);scene.add(rimLight);

/* ---------- texturas procedurais (ruído procedural) ---------- */
function canvasTex(w,h,draw,repX,repY){
  var c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  var t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repX||1,repY||1);
  t.encoding=THREE.sRGBEncoding;
  return t;
}
var snowTex=canvasTex(512,512,function(g,w,h){
  g.fillStyle='#eef4fb';g.fillRect(0,0,w,h);
  for(var i=0;i<9000;i++){
    var x=Math.random()*w,y=Math.random()*h,r=rand(0.6,3.2);
    g.fillStyle=Math.random()<0.5?'rgba(255,255,255,0.8)':'rgba(160,185,215,0.35)';
    g.beginPath();g.arc(x,y,r,0,7);g.fill();
  }
  for(var j=0;j<40;j++){ /* brilho de gelo */
    g.fillStyle='rgba(190,225,255,0.5)';
    g.fillRect(Math.random()*w,Math.random()*h,rand(4,20),1.4);
  }
},26,26);
// Textura de grama separada da neve, repetível ao reciclar o terreno.
var grassTex=canvasTex(512,512,function(g,w,h){
  g.fillStyle='#688650';g.fillRect(0,0,w,h);
  for(var i=0;i<18000;i++){
    var x=Math.random()*w,y=Math.random()*h;
    g.fillStyle=['rgba(43,75,34,.25)','rgba(164,178,103,.24)','rgba(79,108,47,.38)','rgba(194,184,120,.12)'][i%4];
    g.fillRect(x,y,rand(0.6,2.2),rand(2,7));
  }
},26,26);
var facadeTex=canvasTex(256,256,function(g,w,h){
  var grad=g.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#a7b4c2');grad.addColorStop(0.7,'#7e90a4');grad.addColorStop(1,'#5d6f83');
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  for(var i=0;i<2600;i++){
    g.fillStyle=Math.random()<0.5?'rgba(255,255,255,0.05)':'rgba(20,35,55,0.06)';
    g.fillRect(Math.random()*w,Math.random()*h,rand(1,3),rand(1,3));
  }
  g.fillStyle='rgba(30,45,65,0.35)';
  for(var px=0;px<=w;px+=32)g.fillRect(px,0,1.5,h);
  var rows=18,cols=8,fw=w/cols,fh=h/rows;
  for(var r=0;r<rows;r++){
    g.fillStyle='rgba(25,40,60,0.28)';g.fillRect(0,r*fh+fh-2,w,2);
    for(var c=0;c<cols;c++){
      var x=c*fw+4,y=r*fh+4,ww=fw-8,hh=fh-9,lit=Math.random();
      var wg;
      if(lit<0.34){ wg=g.createLinearGradient(0,y,0,y+hh); wg.addColorStop(0,'#ffe9a8'); wg.addColorStop(1,'#ffb85e'); }
      else if(lit<0.48){ wg=g.createLinearGradient(0,y,ww,y+hh); wg.addColorStop(0,'#bfe2ff'); wg.addColorStop(1,'#6d93bd'); }
      else if(lit<0.58){ wg='#cfe8ff'; }
      else { wg='#22344c'; }
      g.fillStyle=wg;g.fillRect(x,y,ww,hh);
      g.fillStyle='rgba(255,255,255,0.55)';g.fillRect(x,y+hh-2,ww,2);
      g.fillStyle='rgba(15,25,40,0.5)';g.fillRect(x+ww/2-0.75,y,1.5,hh);
    }
  }
  var gr2=g.createLinearGradient(0,h*0.8,0,h);
  gr2.addColorStop(0,'rgba(20,35,55,0)');gr2.addColorStop(1,'rgba(20,35,55,0.4)');
  g.fillStyle=gr2;g.fillRect(0,h*0.8,w,h*0.2);
},1,3);
var glowTex=canvasTex(128,128,function(g,w,h){
  var r=g.createRadialGradient(64,64,2,64,64,62);
  r.addColorStop(0,'rgba(255,255,255,1)');
  r.addColorStop(0.35,'rgba(255,255,255,0.45)');
  r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle=r;g.fillRect(0,0,w,h);
});
function glowSprite(color,scale,opacity){
  var m=new THREE.SpriteMaterial({map:glowTex,color:color,transparent:true,opacity:opacity==null?0.85:opacity,blending:THREE.AdditiveBlending,depthWrite:false});
  var s=new THREE.Sprite(m);s.scale.set(scale,scale,1);return s;
}

/* ---------- céu + sol (resplendor / bloom suave) ---------- */
var sky=new THREE.Mesh(new THREE.SphereGeometry(1800,24,16),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x3f7fc4)},mid:{value:new THREE.Color(0x9fc8ee)},bot:{value:new THREE.Color(0xe8f3fe)}},
  vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform vec3 top;uniform vec3 mid;uniform vec3 bot;varying vec3 vP;void main(){float h=normalize(vP).y;vec3 c=h>0.12?mix(mid,top,smoothstep(0.12,0.65,h)):mix(bot,mid,smoothstep(-0.08,0.12,h));gl_FragColor=vec4(c,1.0);}'
}));
scene.add(sky);
var sunSprite=glowSprite(0xfff3c4,320,0.95);sunSprite.userData.isSun=true;scene.add(sunSprite);

/* ---------- água: reflexo plano + dispersão + ondulação procedural ---------- */
var waterUniforms={time:{value:0},sunDir:{value:new THREE.Vector3(-0.35,0.55,-0.6).normalize()},tRefl:{value:null},uReflMatrix:{value:new THREE.Matrix4()},uReflOn:{value:0},uDry:{value:0}};
var waterMat=new THREE.ShaderMaterial({
  uniforms:waterUniforms,transparent:true,side:THREE.DoubleSide,fog:false,
  vertexShader:'varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}',
  fragmentShader:[
    'uniform float time;uniform vec3 sunDir;uniform sampler2D tRefl;uniform mat4 uReflMatrix;uniform float uReflOn;uniform float uDry;varying vec3 vW;',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'float riverCenter(float z){return sin(z*0.013)*26.0+sin(z*0.004+1.7)*12.0;}',
    'void main(){',
    ' float cen=riverCenter(vW.z);',
    ' float dn=abs(vW.x-cen)/68.0;',
    ' float depth=smoothstep(1.0,0.12,dn);',
    ' vec2 p=vW.xz*0.14;',
    ' float n=noise(p+vec2(time*0.35,time*0.55))*0.6+noise(p*2.7-vec2(time*0.7,time*0.3))*0.4;',
    ' vec3 V=normalize(cameraPosition-vW);',
    ' float fres=pow(1.0-max(dot(V,vec3(0.0,1.0,0.0)),0.0),2.0);',
    ' vec3 shallowCol=vec3(0.42,0.68,0.72);',
    ' vec3 deepCol=vec3(0.015,0.10,0.20);',
    ' vec3 skyRef=mix(vec3(0.62,0.78,0.92),vec3(0.30,0.55,0.82),fres);',
    ' vec3 col=mix(shallowCol,deepCol,depth);',
    ' col=mix(col,skyRef,0.30+0.55*fres*depth+0.18*fres);',
    ' float caustic=pow(noise(p*3.2+vec2(time*0.9,-time*0.7)),2.0);',
    ' col+=vec3(0.45,0.75,0.85)*caustic*(1.0-depth)*0.55;',
    ' vec3 N=normalize(vec3((n-0.5)*0.55,1.0,(noise(p*1.7+7.0)-0.5)*0.55));',
    ' vec3 L=normalize(sunDir+vec3((n-0.5)*0.25,0.0,(n-0.5)*0.25));',
    ' float spec=pow(max(dot(reflect(-L,N),V),0.0),110.0);',
    ' col+=vec3(1.0,0.92,0.72)*spec*1.7;',
    ' float sparkle=smoothstep(0.82,0.98,noise(p*6.0+vec2(time*1.4,-time*1.1)));',
    ' col+=vec3(0.7,0.85,1.0)*sparkle*0.25;',
    ' float bankLight=smoothstep(0.50,0.92,dn)*(1.0-smoothstep(0.94,1.0,dn));',
    ' float streak=noise(vec2(vW.x*1.8,vW.z*0.045+time*0.6));',
    ' col+=vec3(1.0,0.72,0.38)*bankLight*smoothstep(0.45,0.85,streak)*0.38;',
    ' float foam=smoothstep(0.90,0.985,dn)*(0.55+0.45*noise(p*5.0+vec2(0.0,time*1.3)));',
    ' col=mix(col,vec3(0.93,0.97,1.0),foam*0.75);',
    ' if(uReflOn>0.5){',
    '  vec4 rp=uReflMatrix*vec4(vW,1.0);',
    '  vec2 ruv=rp.xy/max(rp.w,0.0001);',
    '  ruv+=(vec2(noise(p*2.0+vec2(time*0.8,0.0)),noise(p*2.3-vec2(0.0,time*0.7)))-0.5)*0.06;',
    '  vec3 refl=texture2D(tRefl,clamp(ruv,0.002,0.998)).rgb;',
    '  refl=pow(max(refl,vec3(0.0)),vec3(0.82))*1.06;',
    '  float rf=clamp(0.16+0.78*fres,0.0,0.85)*mix(0.4,1.0,depth)*(1.0-smoothstep(0.93,1.02,dn));',
    '  col=mix(col,refl,rf);',
    ' }',
    ' float d=distance(cameraPosition,vW);',
    ' float f=1.0-exp(-0.00135*0.00135*d*d*1.442695);',
    ' col=mix(col,vec3(0.737,0.851,0.933),clamp(f,0.0,1.0));',
    ' float alpha=mix(0.74,0.97,depth)*(1.0-uDry);',
    ' gl_FragColor=vec4(col,alpha);}'
  ].join('\n')
});
var riverbedMat=new THREE.MeshStandardMaterial({color:0x14333d,roughness:1,metalness:0,side:THREE.DoubleSide});
var eggRiverbedHomeColor=riverbedMat.color.clone();
var waterMeshes=[],bedMeshes=[],roadMeshes=[];

/* ---------- terreno nevado ---------- */
var groundMat=new THREE.MeshStandardMaterial({map:snowTex,color:0xffffff,roughness:0.92,metalness:0.0});
// Durante a cena, abre o recorte do rio no plano do solo para revelar o leito abaixo.
var eggRiverCut={value:0};
groundMat.onBeforeCompile=function(shader){
  shader.uniforms.eggRiverCut=eggRiverCut;
  shader.vertexShader='varying vec3 eggWorldPos;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\neggWorldPos=(modelMatrix * vec4(transformed,1.0)).xyz;');
  shader.fragmentShader='uniform float eggRiverCut; varying vec3 eggWorldPos;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(eggRiverCut>0.5){float center=sin(eggWorldPos.z*0.013)*26.0+sin(eggWorldPos.z*0.004+1.7)*12.0;if(abs(eggWorldPos.x-center)<74.0)discard;}');
};
groundMat.color.setHex((typeof CFG_MAPA!=='undefined'&&CFG_MAPA)?CFG_MAPA.chao:0xffffff);
var ground=new THREE.Mesh(new THREE.PlaneGeometry(1600,4200,1,1),groundMat);
ground.rotation.x=-Math.PI/2;ground.position.y=0;ground.receiveShadow=true;scene.add(ground);
var clouds=new THREE.Group();
var cloudMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.9,metalness:0,transparent:true,opacity:0.88,emissive:new THREE.Color(0x8899aa),emissiveIntensity:0.12});
var cloudHaloMat=new THREE.SpriteMaterial({map:glowTex,color:0xffffff,transparent:true,opacity:0.30,depthWrite:false});
for(var cli=0;cli<14;cli++){
  var cg=new THREE.Group();
  var puffs=5+Math.floor(Math.random()*3);
  for(var cpi=0;cpi<puffs;cpi++){
    var pr=rand(10,26);
    var pm=new THREE.Mesh(new THREE.SphereGeometry(pr,10,8),cloudMat);
    pm.position.set(rand(-38,38),rand(-4,7),rand(-14,14));
    pm.scale.set(1.35,0.62,1);
    cg.add(pm);
  }
  var halo=new THREE.Sprite(cloudHaloMat);
  halo.name='cloudHalo';halo.visible=false;
  halo.scale.set(rand(120,180),rand(34,50),1);
  cg.add(halo);
  cg.position.set(rand(-700,700),rand(235,320),-rand(200,1900));
  cg.userData.baseX=cg.position.x;
  clouds.add(cg);
}
scene.add(clouds);
scene.traverse(function(n){n.frustumCulled=false;});

/* ---------- ruído simples p/ escultura ---------- */
function fbm(x,y){
  return Math.sin(x*1.7+y*0.6)*0.5+Math.sin(y*2.3-x*0.8)*0.3+Math.sin((x+y)*3.7)*0.2;
}
function sculpt(geo,amp,freq){
  var pos=geo.attributes.position,v=new THREE.Vector3();
  for(var i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    var n=fbm(v.x*freq+v.y*freq,v.z*freq)+fbm(v.z*freq*2.1,v.x*freq*1.3);
    var len=Math.max(0.001,v.length());
    v.multiplyScalar(1+n*amp/len*0.12);
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();return geo;
}

/* ---------- montanhas nevadas (malha esculpida) ---------- */
// Cordilheiras nevadas: faces rochosas, cristas e neve nas superfícies inclinadas.
function makeMountain(r,hgt,seed){
  var geo=new THREE.ConeGeometry(r,hgt,60,20);
  var pos=geo.attributes.position,v=new THREE.Vector3();
  for(var i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i);
    var height=clamp(v.y/hgt+0.5,0,1),ang=Math.atan2(v.z,v.x);
    var baseRadius=Math.hypot(v.x,v.z);
    if(baseRadius>0.001){
      var coarse=fbm(Math.cos(ang)*2.1+seed,Math.sin(ang)*2.1+v.y*0.021+seed);
      var fine=fbm(Math.cos(ang)*6+seed,v.y*0.045+seed);
      var crests=Math.pow(Math.abs(Math.sin(ang*4+seed*0.7)),7);
      var erosion=Math.abs(Math.sin(ang*11+seed+height*4));
      var scale=clamp(1+0.18*coarse+0.09*fine+0.25*crests-0.09*erosion,0.55,1.45);
      v.x*=scale;v.z*=scale;
      // As irregularidades diminuem no cume para manter um pico único e nítido.
      v.y+=hgt*(1-height)*0.012*Math.sin(ang*7+seed+height*10);
    }
    pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  var nrm=geo.attributes.normal,colors=[];
  var snow=new THREE.Color(0xf2f7ff),rock=new THREE.Color(0x647184),dark=new THREE.Color(0x364454),tmp=new THREE.Color();
  for(var j=0;j<pos.count;j++){
    v.fromBufferAttribute(pos,j);
    var t=clamp(v.y/hgt+0.5,0,1),slope=clamp(nrm.getY(j),0,1);
    var grain=fbm(v.x*0.035+seed,v.z*0.035+seed*2);
    var snowAmount=clamp((t-0.18)*1.25+(slope-0.32)*0.85+grain*0.23,0,0.95);
    tmp.copy(dark).lerp(rock,clamp(0.48+grain*0.3,0,1)).lerp(snow,snowAmount);
    colors.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  var m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.96,metalness:0.02,flatShading:true}));
  m.castShadow=true;m.receiveShadow=true;m.userData.ownGeo=true;return m;
}

/* ---------- mapas e modos ---------- */
var MAPAS={
  rio:{nome:'Rio Nevado',cidade:1,arvores:80,pontes:true,montanhas:5,rio:true,offset:0,ceu:0xbcd9ee,nevoa:0.00135,chao:0xffffff,tempo:0.15,pontos:0},
  litoral:{nome:'Cidade Alta',cidade:1,arvores:35,pontes:false,montanhas:1,rio:false,offset:0,ceu:0xa8d8e8,nevoa:0.00105,chao:0xe8d9b0,tempo:0.18,pontos:6},
  campo:{nome:'Campo Aberto',cidade:0,rio:false,offset:0,arvores:55,pontes:false,montanhas:4,ceu:0xbfe3f2,nevoa:0.0010,chao:0x9fbf7a,tempo:0.58,pontos:0},
  floresta:{nome:'Floresta',cidade:0,rio:false,offset:0,arvores:240,pontes:false,montanhas:3,ceu:0xa9c8b8,nevoa:0.0018,chao:0x6f9a5e,tempo:0.35,pontos:0}
};
var MODOS={
  missao:{nome:'MISSÃO',inimigos:true,armas:true,obstaculos:true,dano:true},
  sobrevivencia:{nome:'SOBREVIVÊNCIA',inimigos:true,armas:true,obstaculos:true,dano:true},
  desvio:{nome:'DESVIO',inimigos:false,armas:false,obstaculos:true,dano:true},
  passeio:{nome:'PASSEIO LIVRE',inimigos:false,armas:false,obstaculos:false,dano:false}
};
var mapaAtual='rio',modoAtual='missao',CFG_MAPA=MAPAS.rio,CFG_MODO=MODOS.missao;
var modoTempo=0,modoObstaculos=0,modoProximoObstaculo=90;
function aplicarMapaModoHUD(){
  var alvo=document.getElementById('modoname');
  if(alvo)alvo.textContent=CFG_MODO.nome;
}
/* ---------- cidade: prédios instanciados + telhados de neve + contato (AO) ---------- */
var SEG_LEN=420,NSEG=5,WORLD_LEN=SEG_LEN*NSEG;
var segments=[];
var buildingGeo=new THREE.BoxGeometry(1,1,1);
buildingGeo.translate(0,0.5,0);
var roofGeo=new THREE.BoxGeometry(1.06,0.16,1.06);
roofGeo.translate(0,0.08,0);
var aoGeo=new THREE.CircleGeometry(0.85,20);
aoGeo.rotateX(-Math.PI/2);
var aoMat=new THREE.MeshBasicMaterial({color:0x1a2c44,transparent:true,opacity:0.34,depthWrite:false});
var treeGeo=new THREE.ConeGeometry(1,2.6,7);treeGeo.translate(0,1.6,0);
var trunkGeo=new THREE.CylinderGeometry(0.14,0.2,0.9,6);trunkGeo.translate(0,0.45,0);
var bridgeMat=new THREE.MeshStandardMaterial({color:0x8a97a8,roughness:0.8,metalness:0.3});
var roadTex=canvasTex(128,128,function(g,w,h){
  g.fillStyle='#454f5a';g.fillRect(0,0,w,h);
  for(var i=0;i<2200;i++){g.fillStyle=Math.random()<0.5?'rgba(255,255,255,0.06)':'rgba(0,0,0,0.10)';g.fillRect(Math.random()*w,Math.random()*h,2,2);}
  g.fillStyle='rgba(238,246,253,0.9)';g.fillRect(0,0,7,h);g.fillRect(w-7,0,7,h);
  g.fillStyle='#e8c65a';
  for(var y=2;y<h;y+=26)g.fillRect(w/2-2,y,4,13);
},1,1);
var roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:0.95,metalness:0.02,side:THREE.DoubleSide});
var crossMat=new THREE.MeshStandardMaterial({color:0x5a6875,map:snowTex,roughness:1});
var poleGeo=new THREE.CylinderGeometry(0.09,0.13,5.6,6);poleGeo.translate(0,2.8,0);
var lampGeo=new THREE.SphereGeometry(0.3,8,6);lampGeo.translate(0,5.6,0);
var lampMat=new THREE.MeshBasicMaterial({color:0xffd9a0});
var rockGeo=new THREE.DodecahedronGeometry(1,0);
var iceMat=new THREE.MeshStandardMaterial({color:0xdcecf7,roughness:0.55,metalness:0.05,flatShading:true});
var roofBoxGeo=new THREE.BoxGeometry(1,1,1);roofBoxGeo.translate(0,0.5,0);
var antennaGeo=new THREE.CylinderGeometry(0.06,0.09,1,5);antennaGeo.translate(0,0.5,0);
var dummy=new THREE.Object3D();
function riverXAt(lz){return Math.sin(lz*0.013)*26+Math.sin(lz*0.004+1.7)*12;}
function riverDXAt(lz){return (riverXAt(lz+2)-riverXAt(lz-2))/4;}
var allColliders=[];
function refreshColliders(){
  allColliders=[];
  for(var ci=0;ci<segments.length;ci++){
    var cc=segments[ci].userData.colliders||[];
    for(var cj=0;cj<cc.length;cj++)allColliders.push(cc[cj]);
  }
}
// Caixa de colisão que pode começar acima do solo (cabos e arcos).
function hitBox(pos,c,r){
  var low=(c.bottom===undefined?0:c.bottom),high=c.h;
  return pos.y+r>=low&&pos.y-r<=high&&Math.abs(pos.x-c.x)<c.hw+r&&Math.abs(pos.z-c.z)<c.hd+r;
}
function hitMountain(pos,c,r){
  if(pos.y+r<c.base||pos.y-r>c.top)return false;
  var y=clamp((pos.y-r-c.base)/(c.top-c.base),0,1);
  var radius=c.r*(1-y)+r;
  return Math.hypot(pos.x-c.x,pos.z-c.z)<radius;
}
function colliderAt(x,z,pad,y){
  var point={x:x,y:y===undefined?0:y,z:z};
  for(var i=0;i<allColliders.length;i++){
    var c=allColliders[i];
    if(c.mountain?hitMountain(point,c,pad||0):hitBox(point,c,pad||0))return c;
  }
  return null;
}
function resolveCollisions(pos,r){
  var hit=false;
  for(var i=0;i<allColliders.length;i++){
    var c=allColliders[i];
    if(c.mountain){
      if(!hitMountain(pos,c,r))continue;
      var dxm=pos.x-c.x,dzm=pos.z-c.z,dist=Math.hypot(dxm,dzm);
      var h=clamp((pos.y-r-c.base)/(c.top-c.base),0,1),limit=c.r*(1-h)+r;
      if(dist<0.0001){dxm=1;dzm=0;dist=1;}
      pos.x=c.x+dxm/dist*limit;pos.z=c.z+dzm/dist*limit;hit=true;
      continue;
    }
    if(!hitBox(pos,c,r))continue;
    var dx=pos.x-c.x,dz=pos.z-c.z;
    var pushX=c.hw+r-Math.abs(dx),pushZ=c.hd+r-Math.abs(dz);
    if(pushX<pushZ)pos.x=c.x+(dx>=0?1:-1)*(c.hw+r);
    else pos.z=c.z+(dz>=0?1:-1)*(c.hd+r);
    hit=true;
  }
  return hit;
}
function makeStrip(seg,off,width,y,mat,vScale){
  var N=30,positions=[],uvs=[],indices=[],i;
  for(i=0;i<=N;i++){
    var lz=-SEG_LEN+i*(SEG_LEN/N);
    var cx=riverXAt(seg.position.z+lz);
    positions.push(cx+off-width/2,y,lz,cx+off+width/2,y,lz);
    uvs.push(0,i*(SEG_LEN/N)/vScale,1,i*(SEG_LEN/N)/vScale);
    if(i<N){var a=i*2,b=a+1,c2=a+2,d=a+3;indices.push(a,c2,b,b,c2,d);}
  }
  var geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  var mesh=new THREE.Mesh(geo,mat);
  mesh.receiveShadow=true;mesh.userData.ownGeo=true;
  if(mat===waterMat)waterMeshes.push(mesh);
  else if(mat===riverbedMat)bedMeshes.push(mesh);
  else if(mat===roadMat)roadMeshes.push(mesh);
  return mesh;
}

function buildSegment(seg,seed){
  while(seg.children.length){
    var old=seg.children[0];seg.remove(old);
    [waterMeshes,bedMeshes,roadMeshes].forEach(function(list){var ix=list.indexOf(old);if(ix!==-1)list.splice(ix,1);});
    if(old.isInstancedMesh&&old.dispose)old.dispose();
    if(old.userData&&old.userData.ownGeo&&old.geometry)old.geometry.dispose();
  }
  var baseZ=seg.position.z;
  var colliders=[];seg.userData.colliders=colliders;
  var i;
  if(CFG_MAPA.rio){
    var wrib=makeStrip(seg,0,136,0.6,waterMat,10);seg.add(wrib);
    var bed=makeStrip(seg,0,150,-2.4,riverbedMat,10);seg.add(bed);
  }
  if(CFG_MAPA.cidade)[-82,82].forEach(function(off){seg.add(makeStrip(seg,off,8,0.14,roadMat,14));});
  var avenues=CFG_MAPA.cidade?[-110,-310]:[];
  var spots=[];
  for(var lz=-SEG_LEN+12;CFG_MAPA.cidade&&lz<0;lz+=rand(15,20)){
    var skipAv=false;
    avenues.forEach(function(av){if(Math.abs(lz-av)<8)skipAv=true;});
    if(skipAv)continue;
    var wz=baseZ+lz+rand(-3,3),rcx=riverXAt(wz);
    for(var sd=-1;sd<=1;sd+=2){
      var dists=[100,133,169,206];
      for(var di=0;di<4;di++){
        if(Math.random()<0.20)continue;
        var bx2=mapaAtual==='litoral'?sd*([27,61,105,154][di]+rand(-3,3)):rcx+sd*(dists[di]+rand(-3,3));
        if(Math.abs(bx2)>230)continue;
        var bh=di===0?rand(13,36):di===1?rand(20,56):di===2?rand(27,80):rand(17,48);
        if(mapaAtual==='litoral')bh=rand(45,125);
    if(mapaAtual==='litoral'&&Math.random()<0.35)continue;
        var bw=rand(10,18),bd=rand(10,18);
        spots.push({x:bx2,z:wz,w:bw,d:bd,h:bh,rb:bh>34&&Math.random()<0.6,an:bh>55&&Math.random()<0.55});
        colliders.push({x:bx2,z:wz,hw:bw/2,hd:bd/2,h:bh});
      }
    }
  }
  var bMat=new THREE.MeshStandardMaterial({map:facadeTex,bumpMap:facadeTex,bumpScale:0.25,roughness:0.78,metalness:0.10});
  var buildings=new THREE.InstancedMesh(buildingGeo,bMat,spots.length);
  var roofs=new THREE.InstancedMesh(roofGeo,new THREE.MeshStandardMaterial({color:0xf2f8ff,roughness:0.95}),spots.length);
  var aos=new THREE.InstancedMesh(aoGeo,aoMat,spots.length);
  var roofBoxes=spots.filter(function(s){return s.rb;});
  var roofBoxIM=new THREE.InstancedMesh(roofBoxGeo,new THREE.MeshStandardMaterial({color:0x7d8ea1,roughness:0.9}),Math.max(1,roofBoxes.length));
  var ants=spots.filter(function(s){return s.an;});
  var antIM=new THREE.InstancedMesh(antennaGeo,new THREE.MeshStandardMaterial({color:0x39485c,roughness:0.7,metalness:0.5}),Math.max(1,ants.length));
  var col=new THREE.Color();
  spots.forEach(function(s,i){
    dummy.position.set(s.x,0,s.z-baseZ);dummy.scale.set(s.w,s.h,s.d);dummy.rotation.set(0,rand(-0.03,0.03),0);
    dummy.updateMatrix();buildings.setMatrixAt(i,dummy.matrix);
    if(mapaAtual==='litoral')col.setHSL(rand(0.02,0.12),rand(0.25,0.5),rand(0.55,0.85));
    else col.setHSL(rand(0.52,0.62),rand(0.08,0.26),rand(0.78,1.1));
    buildings.setColorAt(i,col);
    dummy.position.set(s.x,s.h,s.z-baseZ);dummy.scale.set(s.w,1,s.d);dummy.rotation.set(0,0,0);
    dummy.updateMatrix();roofs.setMatrixAt(i,dummy.matrix);
    dummy.position.set(s.x,0.06,s.z-baseZ);dummy.scale.set(s.w*1.5,1,s.d*1.5);
    dummy.updateMatrix();aos.setMatrixAt(i,dummy.matrix);
  });
  roofBoxes.forEach(function(s,i){
    dummy.position.set(s.x,s.h+0.1,s.z-baseZ);dummy.scale.set(s.w*0.42,rand(1.6,3),s.d*0.42);dummy.rotation.set(0,0,0);
    dummy.updateMatrix();roofBoxIM.setMatrixAt(i,dummy.matrix);
  });
  roofBoxIM.count=roofBoxes.length;
  ants.forEach(function(s,i){
    dummy.position.set(s.x+s.w*0.3,s.h,s.z-baseZ);dummy.scale.set(1,rand(4,9),1);dummy.rotation.set(0,0,0);
    dummy.updateMatrix();antIM.setMatrixAt(i,dummy.matrix);
  });
  antIM.count=ants.length;
  buildings.castShadow=true;buildings.receiveShadow=true;roofs.receiveShadow=true;
  buildings.userData.eggCityBuildings=true;
  buildings.userData.eggOriginalMatrices=buildings.instanceMatrix.array.slice();
  buildings.userData.eggBuildingColor=new THREE.Color(0x8a8f96);
  roofs.userData.eggCityRoof=true;roofBoxIM.userData.eggCityRoof=true;antIM.userData.eggCityRoof=true;
  seg.add(buildings);seg.add(roofs);seg.add(aos);seg.add(roofBoxIM);seg.add(antIM);
  avenues.forEach(function(avz){
    var cs=new THREE.Mesh(new THREE.PlaneGeometry(480,9),crossMat);
    cs.rotation.x=-Math.PI/2;cs.position.set(0,0.12,avz);cs.receiveShadow=true;seg.add(cs);
  });
  avenues.forEach(function(bz){
    if(!CFG_MAPA.pontes)return;
    var bwz=baseZ+bz,bx=riverXAt(bwz),bridgeFirstChild=seg.children.length;
    var deckLen=180, deckY=9.05;
    var bridge=new THREE.Mesh(new THREE.BoxGeometry(deckLen,1.4,10.4),bridgeMat);
    bridge.position.set(bx,deckY-0.7,bz);bridge.castShadow=true;bridge.receiveShadow=true;bridge.userData.eggBridgeDeck=true;seg.add(bridge);
    // Faixas sobre o asfalto e guarda-corpos com montantes.
    var stripeMat=new THREE.MeshBasicMaterial({color:0xf2d994});
    for(var stripe=-80;stripe<=80;stripe+=14){
      var line=new THREE.Mesh(new THREE.BoxGeometry(7,0.08,0.24),stripeMat);
      line.position.set(bx+stripe,deckY+0.05,bz);seg.add(line);
    }
    var beamMat=new THREE.MeshStandardMaterial({color:0x697b8f,roughness:0.7,metalness:0.35});
    [-1,1].forEach(function(rs){
      var rail=new THREE.Mesh(new THREE.BoxGeometry(deckLen,0.45,0.45),beamMat);
      rail.position.set(bx,deckY+2.1,bz+rs*5);rail.castShadow=true;seg.add(rail);
      for(var rp=-86;rp<=86;rp+=8){
        var post=new THREE.Mesh(new THREE.BoxGeometry(0.34,2.1,0.34),beamMat);
        post.position.set(bx+rp,deckY+1.05,bz+rs*5);seg.add(post);
      }
      // Arco acima da pista e cabos verticais em cada lado.
      var arch=new THREE.Mesh(new THREE.TorusGeometry(56,0.55,8,32,Math.PI),beamMat);
      arch.position.set(bx,deckY,bz+rs*5);arch.castShadow=true;seg.add(arch);
      [-40,-30,-20,-10,0,10,20,30,40].forEach(function(off){
        var hh=Math.sqrt(56*56-off*off);
        var cable=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,hh,5),beamMat);
        cable.position.set(bx+off,deckY+hh/2,bz+rs*5);seg.add(cable);
        colliders.push({x:bx+off,z:bwz+rs*5,hw:0.3,hd:0.3,bottom:deckY,h:deckY+hh});
      });
      // Aproxima a curva do arco com pequenas caixas, sem bloquear o espaço por baixo.
      for(var arcStep=0;arcStep<32;arcStep++){
        var a0=Math.PI*arcStep/32,a1=Math.PI*(arcStep+1)/32;
        var x0=bx+56*Math.cos(a0),x1=bx+56*Math.cos(a1);
        var y0=deckY+56*Math.sin(a0),y1=deckY+56*Math.sin(a1);
        colliders.push({x:(x0+x1)/2,z:bwz+rs*5,hw:Math.abs(x1-x0)/2+0.6,hd:0.65,bottom:Math.min(y0,y1)-0.6,h:Math.max(y0,y1)+0.6});
      }
    });
    [-50,0,50].forEach(function(off){
      var pillar=new THREE.Mesh(new THREE.BoxGeometry(4.5,9,5),bridgeMat);
      pillar.userData.eggBridgeSupport=true;
      pillar.position.set(bx+off,4.5,bz);pillar.castShadow=true;seg.add(pillar);
      var footing=new THREE.Mesh(new THREE.BoxGeometry(7,1.5,7),beamMat);
      footing.userData.eggBridgeSupport=true;
      footing.position.set(bx+off,0.5,bz);seg.add(footing);
    });
    // Rampas dão acesso contínuo entre as ruas e o tabuleiro.
    [-1,1].forEach(function(side){
      var ramp=new THREE.Mesh(new THREE.BoxGeometry(25,0.75,10.4),bridgeMat);
      ramp.position.set(bx+side*102.5,4.5,bz);
      ramp.rotation.z=-side*Math.atan2(deckY,25);ramp.castShadow=true;ramp.receiveShadow=true;seg.add(ramp);
    });
    colliders.push({x:bx,z:bwz,hw:90,hd:5.4,h:deckY+2.3});
    for(var bridgeIndex=bridgeFirstChild;bridgeIndex<seg.children.length;bridgeIndex++)seg.children[bridgeIndex].userData.eggBridgePart=true;
  });
  var lampPts=[];
  for(var lz2=-SEG_LEN+10;CFG_MAPA.cidade&&lz2<0;lz2+=24){
    [-88,88].forEach(function(off){
      var lwz=baseZ+lz2;
      lampPts.push({x:riverXAt(lwz)+off,z:lwz});
    });
  }
  var poles=new THREE.InstancedMesh(poleGeo,new THREE.MeshStandardMaterial({color:0x2f3c4c,roughness:0.6,metalness:0.6}),lampPts.length);
  var heads=new THREE.InstancedMesh(lampGeo,lampMat,lampPts.length);
  var glowPos=new Float32Array(lampPts.length*3);
  lampPts.forEach(function(p,i){
    dummy.position.set(p.x,0,p.z-baseZ);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);
    dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);heads.setMatrixAt(i,dummy.matrix);
    glowPos[i*3]=p.x;glowPos[i*3+1]=5.6;glowPos[i*3+2]=p.z-baseZ;
  });
  var glowGeo=new THREE.BufferGeometry();
  glowGeo.setAttribute('position',new THREE.BufferAttribute(glowPos,3));
  var glowPts=new THREE.Points(glowGeo,new THREE.PointsMaterial({map:glowTex,color:0xffc98a,size:3.2,transparent:true,opacity:0.75,depthWrite:false,blending:THREE.AdditiveBlending}));
  glowPts.userData.ownGeo=true;
  seg.add(poles);seg.add(heads);seg.add(glowPts);
  var NT=CFG_MAPA.arvores;
  // Árvore em dois andares irregulares, translúcida ao vidro do céu e com variação de tom.
  var treeGeo2=new THREE.ConeGeometry(0.72,1.5,7);
  var treeMat=new THREE.MeshStandardMaterial({color:0x2e5d4b,roughness:0.95,flatShading:true});
  var trunkMat=new THREE.MeshStandardMaterial({color:0x6b4a30,roughness:1,flatShading:true});
  var trees=new THREE.InstancedMesh(treeGeo,treeMat,NT);
  var trees2=new THREE.InstancedMesh(treeGeo2,treeMat,NT);
  var trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,NT);
  var tcol=new THREE.Color();
  for(i=0;i<NT;i++){
    var tz=rand(-SEG_LEN,0),twz=baseZ+tz;
    var toff=CFG_MAPA.arvores>150?rand(88,232):(Math.random()<0.5?rand(90,96):rand(112,215));
    var tx=riverXAt(twz)+(Math.random()<0.5?-1:1)*toff;
    tx=clamp(tx,-245,245);
    var sc=mapaAtual==='floresta'?rand(3.2,7):(mapaAtual==='campo'?rand(2.4,4.8):rand(0.8,1.9));
    if(CFG_MAPA.rio===false&&!CFG_MAPA.cidade)tx=clamp(rand(-240,240),-245,245);
    var lean=rand(-0.05,0.05);
    dummy.position.set(tx,0,tz);dummy.scale.set(sc,sc,sc);dummy.rotation.set(lean,rand(0,6),lean);
    dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
    dummy.position.set(tx,sc*0.5,tz);dummy.scale.set(sc,sc*1.15,sc);dummy.rotation.set(lean,rand(0,6),lean);
    dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);
    dummy.position.set(tx+rand(-0.4,0.4),sc*3.1,tz);dummy.scale.set(sc*0.75,sc,sc*0.75);dummy.rotation.set(lean,rand(0,6),lean);
    dummy.updateMatrix();trees2.setMatrixAt(i,dummy.matrix);
    tcol.setHSL(rand(0.28,0.38),rand(0.3,0.5),rand(0.22,0.38));trees.setColorAt(i,tcol);trees2.setColorAt(i,tcol);
    if(CFG_MODO.obstaculos)colliders.push({x:tx,z:twz,hw:sc*0.75,hd:sc*0.75,h:sc*3.4});
  }
  trees.castShadow=true;trees.receiveShadow=true;trees2.castShadow=true;trees2.receiveShadow=true;trunks.castShadow=true;trunks.receiveShadow=true;seg.add(trees);seg.add(trees2);seg.add(trunks);
  var NR=CFG_MAPA.rio?44:0;
  var rocks=new THREE.InstancedMesh(rockGeo,iceMat,NR);
  for(i=0;i<NR;i++){
    var rz=rand(-SEG_LEN,0),rwz=baseZ+rz;
    var rx2=riverXAt(rwz)+(Math.random()<0.5?-1:1)*rand(67,73);
    var rs=rand(1.4,4.2);
    dummy.position.set(rx2,0.3,rz);dummy.scale.set(rs,rs*0.45,rs);dummy.rotation.set(rand(0,3),rand(0,3),rand(0,3));
    dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
  }
  rocks.castShadow=true;rocks.receiveShadow=true;seg.add(rocks);
  var nMont=CFG_MAPA.montanhas;
  for(i=0;i<nMont;i++){
    var side=i%2?1:-1;
    var mz=rand(-SEG_LEN+40,-30);
    var mountainRadius=rand(95,155);
    var mountainHeight=rand(100,225);
    var m=makeMountain(mountainRadius,mountainHeight,seed*10+i+baseZ*0.01);
    // Deixa uma faixa livre entre o limite dos prédios e a base irregular da montanha.
    var mountainCenter=330+mountainRadius*1.65+rand(0,90);
    m.position.set(side*mountainCenter,mountainHeight/2,mz);
    m.rotation.y=rand(0,6.28);
    seg.add(m);
    // Cone aproximado cobre o mesmo centro, base e altura da montanha.
    if(CFG_MODO.obstaculos)colliders.push({mountain:true,x:m.position.x,z:baseZ+mz,r:mountainRadius*1.12,base:0,top:mountainHeight});
  }
  if(mapaAtual==='campo'){
    var farmMat=new THREE.MeshStandardMaterial({color:0xb5543f,roughness:0.9,flatShading:true});
    var roofMat=new THREE.MeshStandardMaterial({color:0x6e4a35,roughness:0.95,flatShading:true});
    var siloMat=new THREE.MeshStandardMaterial({color:0xcac0a8,roughness:0.6,metalness:0.35});
    var woodMat=new THREE.MeshStandardMaterial({color:0x5d4630,roughness:1});
    var winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
    for(var farm=0;farm<3;farm++){
      var fz=rand(-SEG_LEN+35,-35), fx=(farm%2?1:-1)*rand(120,215);
      var barn=new THREE.Mesh(new THREE.BoxGeometry(20,12,28),farmMat);barn.position.set(fx,6,fz);barn.castShadow=true;barn.receiveShadow=true;seg.add(barn);
      // Telhado triangular com duas águas
      var roofShape=new THREE.Shape();roofShape.moveTo(-13,0);roofShape.lineTo(13,0);roofShape.lineTo(0,7);roofShape.closePath();
      var roofGeoFarm=new THREE.ExtrudeGeometry(roofShape,{depth:30,bevelEnabled:false});roofGeoFarm.translate(0,0,-15);
      var roof=new THREE.Mesh(roofGeoFarm,roofMat);roof.position.set(fx,12,fz);roof.castShadow=true;seg.add(roof);
      var door=new THREE.Mesh(new THREE.BoxGeometry(5,7,0.4),woodMat);door.position.set(fx,3.5,fz+14.2);seg.add(door);
      [-6,6].forEach(function(wx){var win=new THREE.Mesh(new THREE.BoxGeometry(3,2.5,0.3),winMat);win.position.set(fx+wx,7,fz+14.15);seg.add(win);});
      var chim=new THREE.Mesh(new THREE.BoxGeometry(2.4,5,2.4),farmMat);chim.position.set(fx+8,17,fz-6);seg.add(chim);
      var silo=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,22,12),siloMat);silo.position.set(fx+26,11,fz);silo.castShadow=true;seg.add(silo);
      var dome=new THREE.Mesh(new THREE.SphereGeometry(3.8,12,8),siloMat);dome.position.set(fx+26,22,fz);seg.add(dome);
      // Torre de água e cercas
      var tower=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,14,6),woodMat);tower.position.set(fx-20,7,fz+8);seg.add(tower);
      var tank=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,4,10),siloMat);tank.position.set(fx-20,15.5,fz+8);seg.add(tank);
      for(var fence=-24;fence<=24;fence+=8){var post2=new THREE.Mesh(new THREE.BoxGeometry(0.5,2.2,0.5),woodMat);post2.position.set(fx+fence,1.1,fz+18);seg.add(post2);}
      var rail2=new THREE.Mesh(new THREE.BoxGeometry(52,0.3,0.3),woodMat);rail2.position.set(fx,1.7,fz+18);seg.add(rail2);
      if(CFG_MODO.obstaculos){colliders.push({x:fx,z:baseZ+fz,hw:10,hd:14,h:19});colliders.push({x:fx+26,z:baseZ+fz,hw:3.6,hd:3.6,h:25});}
    }
  }
  if(modoAtual==='desvio'){
    var obstMat=new THREE.MeshStandardMaterial({color:0xd8b13a,roughness:0.65,metalness:0.25});
    for(var ob=0;ob<6;ob++){
      var obz=rand(-SEG_LEN+30,-40),obx=rand(-170,170),oby=rand(28,95);
      var obg=new THREE.Group();
      var obMesh=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.8,oby,8),obstMat);obMesh.position.y=oby/2;obMesh.castShadow=true;obg.add(obMesh);
      var obTop=new THREE.Mesh(new THREE.SphereGeometry(4,10,8),obstMat);obTop.position.y=oby+3;obTop.castShadow=true;obg.add(obTop);
      obg.position.set(obx,0,obz);seg.add(obg);
      colliders.push({x:obx,z:baseZ+obz,hw:4.5,hd:4.5,bottom:0,h:oby+7});
    }
  }
  var markPts=[];
  spots.forEach(function(s){markPts.push({x:s.x,y:s.h+0.4,z:s.z-baseZ});});
  avenues.forEach(function(bz){
    var bwz2=baseZ+bz,bx2=riverXAt(bwz2);
    [-70,-38,0,38,70].forEach(function(off){markPts.push({x:bx2+off,y:9.4,z:bz});});
    [-38,0,38].forEach(function(off){markPts.push({x:bx2+off,y:7.6,z:bz});});
  });
  lampPts.forEach(function(p){markPts.push({x:p.x,y:5.6,z:p.z-baseZ});});
  var markGeo=new THREE.SphereGeometry(0.55,6,5);
  var marks=new THREE.InstancedMesh(markGeo,jointMat,markPts.length);
  marks.name='skelMark';marks.visible=false;marks.userData.ownGeo=true;
  markPts.forEach(function(p,i2){
    dummy.position.set(p.x,p.y,p.z);dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);
    dummy.updateMatrix();marks.setMatrixAt(i2,dummy.matrix);
  });
  seg.add(marks);
  try{applySkelTo(seg,skelOn);}catch(e){}
}
for(var si=0;si<NSEG;si++){
  var sg=new THREE.Group();
  sg.position.z=200-si*SEG_LEN;
  buildSegment(sg,si+1);
  scene.add(sg);segments.push(sg);
}
refreshColliders();
function nearestAvenue(z){
  var best=90,dist=Infinity;
  segments.forEach(function(seg){[-110,-310].forEach(function(localZ){
    var candidate=seg.position.z+localZ,d=Math.abs(candidate-z);
    if(d<dist){best=candidate;dist=d;}
  });});
  return best;
}
var cars=[];
(function makeCars(){
  var bodyGeo=new THREE.BoxGeometry(1.8,0.55,4.1);bodyGeo.translate(0,0.55,0);
  var cabGeo=new THREE.BoxGeometry(1.6,0.5,2);cabGeo.translate(0,1.05,-0.25);
  var snowGeo2=new THREE.BoxGeometry(1.85,0.12,4.15);snowGeo2.translate(0,0.88,0);
  var wheelGeo=new THREE.CylinderGeometry(0.34,0.34,0.25,10);wheelGeo.rotateZ(Math.PI/2);
  var wheelMat=new THREE.MeshStandardMaterial({color:0x14181e,roughness:1});
  var glassMat=new THREE.MeshStandardMaterial({color:0x9fd4ee,roughness:0.15,metalness:0.4});
  var carColors=[0xb6452f,0x2f6db3,0xd8dee6,0x3c4654,0xc7a23a,0x5d7a52,0x7a4a86,0xe8e8e8];
  function makeCarMesh(ci){
    var g=new THREE.Group();
    var bm=new THREE.MeshStandardMaterial({color:carColors[ci%carColors.length],roughness:0.35,metalness:0.55});
    var body=new THREE.Mesh(bodyGeo,bm);body.castShadow=true;g.add(body);
    var cab=new THREE.Mesh(cabGeo,glassMat);g.add(cab);
    var sn=new THREE.Mesh(snowGeo2,new THREE.MeshStandardMaterial({color:0xf2f8ff,roughness:0.95}));g.add(sn);
    [[-0.85,1.35],[0.85,1.35],[-0.85,-1.35],[0.85,-1.35]].forEach(function(wp){
      var wh=new THREE.Mesh(wheelGeo,wheelMat);wh.position.set(wp[0],0.34,wp[1]);g.add(wh);
    });
    [-0.55,0.55].forEach(function(hx){
      var hl=glowSprite(0xffe6b0,1.1,0.85);hl.position.set(hx,0.62,2.15);g.add(hl);
      var tl=glowSprite(0xff4a3a,0.8,0.8);tl.position.set(hx,0.62,-2.15);g.add(tl);
    });
    scene.add(g);return g;
  }
  for(var ci2=0;ci2<16;ci2++){
    var mesh=makeCarMesh(ci2);
    if(ci2<10){
      var side2=ci2%2?1:-1,dir2=Math.random()<0.5?1:-1;
      cars.push({mesh:mesh,axis:'z',side:side2,dir:dir2,lane:dir2>0?2:-2,speed:rand(9,16),z:rand(-500,100)});
    }else{
      var dir3=Math.random()<0.5?1:-1;
      cars.push({mesh:mesh,axis:'x',dir:dir3,lane:dir3>0?2.2:-2.2,speed:rand(10,17),x:rand(-240,240),avOff:ci2%2?0:420});
    }
  }
})();
function updateCars(dt){
  var eggCarStop=sunEggSeqging;
  for(var i=0;i<cars.length;i++){
    var c=cars[i];
    if(eggCarStop)c.speed*=Math.pow(0.002,dt);
    if(c.speed<0.01)c.speed=0;
    if(c.axis==='z'){
      c.z+=c.dir*c.speed*dt;
      if(c.z>player.position.z+340)c.z-=680;
      if(c.z<player.position.z-340)c.z+=680;
      var roadOffset=c.side*82+c.lane;
      // Nas interseções as faixas acompanham a rampa e o tabuleiro da ponte.
      var crossZ=nearestAvenue(c.z), dzRoad=Math.abs(c.z-crossZ);
      var dxRoad=Math.abs(riverXAt(c.z)+roadOffset-riverXAt(crossZ));
      var roadHeight=dxRoad<=90?9.05:(dxRoad<115?9.05*(115-dxRoad)/25:0.15);
      var join=clamp((8-dzRoad)/4,0,1);
      c.mesh.position.set(riverXAt(c.z)+roadOffset,lerp(0.15,roadHeight,join),c.z);
      c.mesh.rotation.y=Math.atan2(riverDXAt(c.z),c.dir);
    }else{
      c.x+=c.dir*c.speed*dt;
      if(c.x>255)c.x=-255;if(c.x<-255)c.x=255;
      var avZ=nearestAvenue(player.position.z-c.avOff);
      var bridgeX=riverXAt(avZ),dxBridge=Math.abs(c.x-bridgeX);
      var carY=dxBridge<=90?9.05:(dxBridge<115?9.05*(115-dxBridge)/25:0.15);
      c.mesh.position.set(c.x,carY,avZ+c.lane);
      c.mesh.rotation.y=c.dir>0?Math.PI/2:-Math.PI/2;
    }
  }
}

/* montanhas distantes ao fundo */
var farMounts=[];
for(var fi=0;fi<7;fi++){
  var fm=makeMountain(rand(220,380),rand(180,340),fi*3.3);
  fm.position.set(rand(-900,900),0,-1400-rand(0,300));
  scene.add(fm);farMounts.push(fm);
}

/* ---------- materiais especiais do caça ---------- */
function rimMaterial(color){
  return new THREE.ShaderMaterial({
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.FrontSide,
    uniforms:{c:{value:new THREE.Color(color)},p:{value:2.6}},
    vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 wp=modelMatrix*vec4(position,1.0);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}',
    fragmentShader:'uniform vec3 c;uniform float p;varying vec3 vN;varying vec3 vW;void main(){vec3 V=normalize(cameraPosition-vW);float f=pow(1.0-abs(dot(normalize(vN),V)),p);gl_FragColor=vec4(c*f*0.9,f*0.85);}'
  });
}
var outlineMat=new THREE.MeshBasicMaterial({color:0x0a1420,side:THREE.BackSide});
var jointMat=new THREE.MeshBasicMaterial({color:0xffd75e});

/* malha esculpida do caça, com esqueleto de grupos articulados */
function makeJet(bodyColor,trimColor,isEnemy){
  var g=new THREE.Group();
  var bodyMat=new THREE.MeshStandardMaterial({color:bodyColor,roughness:0.34,metalness:0.68});
  /* dispersão interna: luz embrulha (wrap) via segunda luz quente de baixo */
  bodyMat.emissive=new THREE.Color(bodyColor);bodyMat.emissiveIntensity=0.06;
  var darkMat=new THREE.MeshStandardMaterial({color:0x2c3a4a,roughness:0.5,metalness:0.6});
  var trimMat=new THREE.MeshStandardMaterial({color:trimColor,roughness:0.4,metalness:0.5,emissive:new THREE.Color(trimColor),emissiveIntensity:0.25});
  var canMat=new THREE.MeshPhysicalMaterial({color:0x9fdcff,roughness:0.08,metalness:0.1,transparent:true,opacity:0.88,emissive:0x2266aa,emissiveIntensity:0.35});
  var joints=[],outlines=[],glows=[];

  function part(geo,mat,x,y,z,parent){
    var m=new THREE.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);
    m.castShadow=true;m.receiveShadow=true;
    if(parent&&parent.userData&&parent.userData.isJoint)m.userData.isPart=true;
    var ol=new THREE.Mesh(geo,outlineMat);ol.scale.setScalar(1.045);ol.castShadow=false;
    m.add(ol);outlines.push(ol);
    (parent||g).add(m);return m;
  }
  var jointGeo=new THREE.SphereGeometry(0.34,10,8);
  function joint(x,y,z){
    var j=new THREE.Group();j.position.set(x,y,z);j.userData.isJoint=true;g.add(j);
    var s=new THREE.Mesh(jointGeo,jointMat);s.name='skelMark';s.visible=false;j.add(s);
    joints.push(j);return j;
  }

  /* fuselagem esculpida */
  var fusGeo=sculpt(new THREE.SphereGeometry(1,26,18),0.5,1.6);
  fusGeo.scale(0.95,0.92,4.3);
  var fus=part(fusGeo,bodyMat,0,0,0.4);
  fus.userData.main=true;
  var rim=new THREE.Mesh(fusGeo,rimMaterial(isEnemy?0xff7a3c:0x6fd2ff));
  rim.scale.setScalar(1.012);rim.position.copy(fus.position);g.add(rim);glows.push(rim);

  var noseGeo=new THREE.ConeGeometry(0.82,3.4,20);
  var nose=part(noseGeo,bodyMat,0,0.02,-4.6);nose.rotation.x=-Math.PI/2;
  var noseRim=new THREE.Mesh(noseGeo,rim.material);noseRim.rotation.x=-Math.PI/2;noseRim.position.copy(nose.position);noseRim.scale.setScalar(0.99);g.add(noseRim);glows.push(noseRim);

  /* cockpit */
  var canGeo=new THREE.SphereGeometry(0.72,20,14);canGeo.scale(0.78,0.62,1.9);
  part(canGeo,canMat,0,0.62,-1.5);

  /* asas no esqueleto */
  var wingRootL=joint(-0.5,0,1.1),wingRootR=joint(0.5,0,1.1);
  var wingGeo=new THREE.BoxGeometry(4.4,0.16,2.1);wingGeo.translate(-2.2,0,0.25);
  var wingGeoR=new THREE.BoxGeometry(4.4,0.16,2.1);wingGeoR.translate(2.2,0,0.25);
  var wl=part(wingGeo,bodyMat,0,0,0,wingRootL);wl.rotation.y=0.32;
  var wr=part(wingGeoR,bodyMat,0,0,0,wingRootR);wr.rotation.y=-0.32;
  part(new THREE.BoxGeometry(0.5,0.5,1.6),trimMat,-4.55,0.1,1.55,wingRootL);
  part(new THREE.BoxGeometry(0.5,0.5,1.6),trimMat,4.55,0.1,1.55,wingRootR);

  /* cauda */
  var tailRoot=joint(0,0.15,3.6);
  var twGeo=new THREE.BoxGeometry(3.6,0.14,1.3);twGeo.translate(0,0,0.4);
  part(twGeo,bodyMat,0,0,0,tailRoot);
  var fin=part(new THREE.BoxGeometry(0.16,2.1,1.7),trimMat,0,1.15,0.4,tailRoot);fin.rotation.x=0.18;

  /* bocas de ar + motores */
  part(new THREE.BoxGeometry(1.1,0.9,2.4),darkMat,-1.05,-0.25,0.6);
  part(new THREE.BoxGeometry(1.1,0.9,2.4),darkMat,1.05,-0.25,0.6);
  [-0.62,0.62].forEach(function(ex){
    var eg=new THREE.CylinderGeometry(0.42,0.5,2.2,14);eg.rotateX(Math.PI/2);
    part(eg,darkMat,ex,-0.05,3.3);
    var glowDisc=new THREE.Mesh(new THREE.CircleGeometry(0.4,16),new THREE.MeshBasicMaterial({color:isEnemy?0xff5a2a:0xffb03a}));
    glowDisc.position.set(ex,-0.05,4.42);glowDisc.rotation.y=Math.PI;g.add(glowDisc);
    var spr=glowSprite(isEnemy?0xff6a30:0xffb64e,2.6,0.8);spr.position.set(ex,-0.05,4.7);g.add(spr);glows.push(spr);
  });
  /* luzes de navegação */
  var nl=glowSprite(0xff3b30,1.4,0.9);nl.position.set(-4.7,0.15,1.6);g.add(nl);glows.push(nl);
  var nr=glowSprite(0x35ff7a,1.4,0.9);nr.position.set(4.7,0.15,1.6);g.add(nr);glows.push(nr);

  g.userData={joints:joints,outlines:outlines,glows:glows,wingL:wingRootL,wingR:wingRootR,tail:tailRoot,bodyMat:bodyMat};
  return g;
}

var player=makeJet(0xb9c9d9,0x2e9bff,false);
player.position.set(0,88,0);scene.add(player);

/* A sombra do caça vem diretamente das peças 3D iluminadas pelo sol. */

/* ---------- névoa volumétrica: camadas translúcidas ---------- */
var fogPlanes=[];
var fogMat=new THREE.MeshBasicMaterial({color:0xdcecf9,transparent:true,opacity:0.10,depthWrite:false,side:THREE.DoubleSide});
for(var fpi=0;fpi<10;fpi++){
  var fp=new THREE.Mesh(new THREE.PlaneGeometry(700,26),fogMat);
  fp.position.set(rand(-150,150),rand(6,42),-rand(100,1400));
  scene.add(fp);fogPlanes.push(fp);
}

/* ---------- partículas: neve ao redor ---------- */
var SNOW_N=1300;
var snowGeo=new THREE.BufferGeometry();
var snowPos=new Float32Array(SNOW_N*3),snowVel=new Float32Array(SNOW_N*2);
for(var sn=0;sn<SNOW_N;sn++){
  snowPos[sn*3]=rand(-180,180);snowPos[sn*3+1]=rand(0,160);snowPos[sn*3+2]=rand(-260,40);
  snowVel[sn*2]=rand(1,3.4);snowVel[sn*2+1]=rand(-0.5,0.5);
}
snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));
var snowPts=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xffffff,size:0.85,transparent:true,opacity:0.85,map:glowTex,depthWrite:false}));
scene.add(snowPts);

/* explosões e rastros (pool de sprites) */
var burstPool=[];
for(var bi=0;bi<260;bi++){
  var bs=glowSprite(0xffa63a,1,true);bs.visible=false;scene.add(bs);
  burstPool.push({s:bs,v:new THREE.Vector3(),life:0,max:1,grow:1,drag:0.92});
}
function spawnBurst(pos,count,color,speed,life,size,grav){
  var c=0;
  for(var i=0;i<burstPool.length&&c<count;i++){
    var b=burstPool[i];if(b.life>0)continue;
    b.life=b.max=life*rand(0.6,1.25);
    b.s.visible=true;b.s.material.color.set(color);
    b.s.position.copy(pos);
    b.v.set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(speed*rand(0.3,1));
    b.grow=size*rand(1.6,3.2);b.grav=grav||0;
    b.s.material.opacity=0.95;
    b.s.scale.set(size*0.5,size*0.5,1);
    c++;
  }
}
function nearestBurst(){for(var i=0;i<burstPool.length;i++)if(burstPool[i].life<=0)return burstPool[i];return burstPool[0];}

/* rastro de fumaça do motor */
var trailPool=[];
for(var ti=0;ti<90;ti++){
  var tsp=glowSprite(0xcfe0ee,1.4,0.35);tsp.material.blending=THREE.NormalBlending;tsp.visible=false;scene.add(tsp);
  trailPool.push({s:tsp,life:0,max:1});
}
var trailIdx=0,trailAcc=0;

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
    playSfx('missile',0.95,1);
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

/* ---------- áudio: amostras reais (arquivos) + motor/UI por código ---------- */
var AC=null,engineOsc=null,engineGain=null,engineFilt=null,soundOn=true;
var SFX={};
function sfxRegister(name,mp3,ogg){
  var a=document.createElement('audio');a.preload='auto';a.src=mp3;
  // usa ogg onde o navegador suporta (melhor compressão); mp3 é o fallback universal
  if(a.canPlayType&&a.canPlayType('audio/ogg; codecs="vorbis"')==='probably')a.src=ogg;
  a.volume=1;SFX[name]=a;
}
try{
  sfxRegister('shotPlayer','audio/shot-player.mp3','audio/shot-player.ogg');
  sfxRegister('shotEnemy','audio/shot-enemy.mp3','audio/shot-enemy.ogg');
  sfxRegister('explosion','audio/explosion.mp3','audio/explosion.ogg');
  sfxRegister('explosionBig','audio/explosion-big.mp3','audio/explosion-big.ogg');
  sfxRegister('missile','audio/missile.mp3','audio/missile.ogg');
}catch(e){SFX={};}
function playSfx(name,vol,rate){
  if(!soundOn)return;
  var a=SFX[name];if(!a)return;
  // tiro pode repetir rápido: reinicia o mesmo elemento (corta o anterior, como no som de canhão)
  try{
    a.pause();a.currentTime=0;
    if(rate)a.playbackRate=rate;
    a.volume=Math.max(0,Math.min(1,vol==null?1:vol));
    var pr=a.play();if(pr&&pr.catch)pr.catch(function(){});
  }catch(e){}
}
function initAudio(){
  if(AC)return;
  try{
    AC=new (window.AudioContext||window.webkitAudioContext)();
    engineOsc=AC.createOscillator();engineOsc.type='sawtooth';engineOsc.frequency.value=68;
    engineFilt=AC.createBiquadFilter();engineFilt.type='lowpass';engineFilt.frequency.value=420;
    engineGain=AC.createGain();engineGain.gain.value=0.0;
    engineOsc.connect(engineFilt);engineFilt.connect(engineGain);engineGain.connect(AC.destination);
    engineOsc.start();
  }catch(e){AC=null;}
}
function beep(freq,dur,type,vol,slide){
  if(!AC||!soundOn)return;
  var o=AC.createOscillator(),g=AC.createGain();
  o.type=type||'square';o.frequency.setValueAtTime(freq,AC.currentTime);
  if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),AC.currentTime+dur);
  g.gain.setValueAtTime(vol||0.12,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
  o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur+0.02);
}
function noiseBurst(dur,vol,freq){
  if(!AC||!soundOn)return;
  var len=Math.floor(AC.sampleRate*dur);
  var buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);
  for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);
  var src=AC.createBufferSource();src.buffer=buf;
  var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=freq||900;
  var g=AC.createGain();g.gain.value=vol;
  src.connect(f);f.connect(g);g.connect(AC.destination);src.start();
}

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

/* ---------- shader Ultra (definitivo, desligado por padrão) ---------- */
var ultraOn=false,ultraRT=null,ultraScene=null,ultraCam=null,ultraMat=null;
(function initUltra(){
  try{
    ultraRT=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
    ultraScene=new THREE.Scene();
    ultraCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    ultraMat=new THREE.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{tSrc:{value:null},tRes:{value:new THREE.Vector2(1,1)},tTime:{value:0},tAmt:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader:[
        'uniform sampler2D tSrc;uniform vec2 tRes;uniform float tTime;uniform float tAmt;varying vec2 vUv;',
        'float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}',
        'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
        'vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}',
        'void main(){',
        ' vec2 uv=vUv;',
        ' vec2 px=1.0/tRes;',
        ' vec3 col=texture2D(tSrc,uv).rgb;',
        ' vec3 sharp=col*1.62-(texture2D(tSrc,uv+vec2(px.x*1.5,0.0)).rgb+texture2D(tSrc,uv-vec2(px.x*1.5,0.0)).rgb+texture2D(tSrc,uv+vec2(0.0,px.y*1.5)).rgb+texture2D(tSrc,uv-vec2(0.0,px.y*1.5)).rgb)*0.155;',
        ' col=mix(col,sharp,0.75);',
        ' float l=lum(col);',
        ' vec3 shad=vec3(0.055,0.075,0.115);',
        ' col=mix(shad,col,smoothstep(0.0,0.55,l));',
        ' float hi=smoothstep(0.72,1.15,l);',
        ' col=mix(col,vec3(1.04,0.98,0.90),hi*0.32);',
        ' float satAvg=lum(col);',
        ' col=mix(vec3(satAvg),col,1.13);',
        ' float m=pow(max(l,0.0),0.92);',
        ' col.r*=1.0+0.075*m;col.g*=1.0+0.015*m;col.b*=1.0-0.055*m;',
        ' float gr=(hash(uv*tRes+fract(tTime)*371.0)-0.5);',
        ' col+=gr*0.028*(0.35+0.65*(1.0-l));',
        ' float vig=1.0-0.30*pow(distance(uv,vec2(0.5))*1.25,2.6);',
        ' col*=mix(1.0,vig,0.85);',
        ' col=texture2D(tSrc,uv).rgb*(1.0-tAmt)+col*tAmt;',
        ' gl_FragColor=vec4(col,1.0);}'
      ].join('\n')
    });
    var quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),ultraMat);
    quad.frustumCulled=false;
    ultraScene.add(quad);
  }catch(err){ultraRT=null;}
})();
var reflRT=null,reflCam=new THREE.PerspectiveCamera(68,1,0.5,4000),reflTexMatrix=new THREE.Matrix4();
var _reflDir=new THREE.Vector3(),_reflUp=new THREE.Vector3(),_reflTgt=new THREE.Vector3();
try{reflRT=new THREE.WebGLRenderTarget(384,384,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});waterUniforms.tRefl.value=reflRT.texture;}catch(e){reflRT=null;}
function setReflVisible(list,v){for(var ri2=0;ri2<list.length;ri2++)list[ri2].visible=v;}
function renderReflection(){
  if(!reflRT)return;
  reflCam.fov=camera.fov;reflCam.aspect=camera.aspect;reflCam.near=0.5;reflCam.far=camera.far;
  reflCam.updateProjectionMatrix();
  reflCam.position.set(camera.position.x,1.2-camera.position.y,camera.position.z);
  _reflUp.set(0,1,0).applyQuaternion(camera.quaternion);_reflUp.y*=-1;
  reflCam.up.copy(_reflUp);
  camera.getWorldDirection(_reflDir);
  _reflTgt.set(camera.position.x+_reflDir.x*12,1.2-(camera.position.y+_reflDir.y*12),camera.position.z+_reflDir.z*12);
  reflCam.lookAt(_reflTgt);
  reflCam.updateMatrixWorld();
  setReflVisible(waterMeshes,false);setReflVisible(bedMeshes,waterUniforms.uDry.value>=0.999?true:false);setReflVisible(roadMeshes,false);
  ground.visible=false;
  renderer.setRenderTarget(reflRT);
  renderer.render(scene,reflCam);
  renderer.setRenderTarget(null);
  setReflVisible(waterMeshes,waterUniforms.uDry.value<0.999);setReflVisible(bedMeshes,true);setReflVisible(roadMeshes,true);
  ground.visible=true;
  reflTexMatrix.set(0.5,0,0,0.5,0,0.5,0,0.5,0,0,0.5,0.5,0,0,0,1);
  reflTexMatrix.multiply(reflCam.projectionMatrix);
  reflTexMatrix.multiply(reflCam.matrixWorldInverse);
  waterUniforms.uReflMatrix.value.copy(reflTexMatrix);
}
function renderFrame(){
  if(aegisOn&&aegisRT&&aegisMat){
    renderReflection();
    var _prevTone=renderer.toneMapping;
    renderer.toneMapping=THREE.NoToneMapping;
    if(renderer.outputColorSpace!==undefined&&THREE.SRGBColorSpace!==undefined)renderer.outputColorSpace=THREE.SRGBColorSpace;else if(renderer.outputEncoding!==undefined&&THREE.sRGBEncoding!==undefined)renderer.outputEncoding=THREE.sRGBEncoding;
    renderer.setRenderTarget(aegisRT);
    renderer.render(scene,camera);
    renderer.toneMapping=_prevTone;
    var _W=renderer.domElement.width,_H=renderer.domElement.height;
    function _blit(mat,srcRT,sx,sy,desRT){mat.uniforms.tSrc.value=srcRT.texture;mat.uniforms.tRes.value.set(sx,sy);aegisQuadRef.material=mat;renderer.setRenderTarget(desRT);renderer.render(aegisScene,aegisCam);}
    function _blur(srcRT,sx,sy,dstRT,amt){aegisBlurMat.uniforms.tDir.value.set(1,0);aegisBlurMat.uniforms.tAmt.value=amt;_blit(aegisBlurMat,srcRT,sx,sy,dstRT);aegisBlurMat.uniforms.tDir.value.set(0,1);_blit(aegisBlurMat,dstRT,sx,sy,dstRT);}
    aegisDownMat.uniforms.tThresh.value=0.95;aegisDownMat.uniforms.tBright.value=1.0;
    _blit(aegisDownMat,aegisRT,_W,_H,aegisHalf);_blur(aegisHalf,Math.max(2,_W>>1),Math.max(2,_H>>1),aegisHalf,1.0);_blur(aegisHalf,Math.max(2,_W>>1),Math.max(2,_H>>1),aegisHalf,1.0);
    _blit(aegisDownMat,aegisHalf,Math.max(2,_W>>1),Math.max(2,_H>>1),aegisQ);_blur(aegisQ,Math.max(2,_W>>2),Math.max(2,_H>>2),aegisQ,1.35);
    aegisMat.uniforms.tSrc.value=aegisRT.texture;
    aegisMat.uniforms.tBloom1.value=aegisHalf.texture;
    aegisMat.uniforms.tBloom2.value=aegisQ.texture;
    aegisMat.uniforms.tRes.value.set(_W,_H);
    aegisMat.uniforms.tTime.value=elapsed;
    aegisMat.uniforms.tAmt.value=clamp(aegisMat.uniforms.tAmt.value+0.03,0,1);
    aegisQuadRef.material=aegisMat;
    renderer.setRenderTarget(null);
    renderer.render(aegisScene,aegisCam);
  }else if(ultraOn&&ultraRT){
    ultraMat.uniforms.tSrc.value=ultraRT.texture;
    ultraMat.uniforms.tRes.value.set(renderer.domElement.width,renderer.domElement.height);
    ultraMat.uniforms.tTime.value=elapsed;
    ultraMat.uniforms.tAmt.value=clamp(ultraMat.uniforms.tAmt.value+0.03,0,1);
    renderReflection();
    renderer.setRenderTarget(ultraRT);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(ultraScene,ultraCam);
  }else{
    if(ultraMat)ultraMat.uniforms.tAmt.value=0;
    renderer.setRenderTarget(null);
    renderer.render(scene,camera);
  }
}
var aegisOn=false,aegisRT=null,aegisHalf=null,aegisQ=null,aegisScene=null,aegisCam=null,aegisMat=null,aegisDownMat=null,aegisBlurMat=null,aegisQuadRef=null;
(function initAegis(){
  try{
    var w0=Math.max(2,renderer&&renderer.domElement?renderer.domElement.width:2),h0=Math.max(2,renderer&&renderer.domElement?renderer.domElement.height:2);
    var rtOpt={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:true};
    aegisRT=new THREE.WebGLRenderTarget(w0,h0,rtOpt);
    aegisHalf=new THREE.WebGLRenderTarget(Math.max(2,w0>>1),Math.max(2,h0>>1),rtOpt);
    aegisQ=new THREE.WebGLRenderTarget(Math.max(2,w0>>2),Math.max(2,h0>>2),rtOpt);
    aegisScene=new THREE.Scene();aegisCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    var qGeo=new THREE.PlaneGeometry(2,2);
    aegisDownMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tSrc:{value:null},tRes:{value:new THREE.Vector2(1,1)},tThresh:{value:0.82},tBright:{value:1.15}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'uniform sampler2D tSrc;uniform vec2 tRes;uniform float tThresh;uniform float tBright;varying vec2 vUv;float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}void main(){vec2 px=1.0/tRes;vec3 c=vec3(0.0);for(int ix=-1;ix<=1;ix++)for(int iy=-1;iy<=1;iy++){vec3 s=texture2D(tSrc,vUv+vec2(float(ix),float(iy))*px).rgb;float k=smoothstep(tThresh,tThresh+0.85,lum(s));c+=s*k;}gl_FragColor=vec4(c*tBright/9.0,1.0);}'});
    aegisBlurMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tSrc:{value:null},tRes:{value:new THREE.Vector2(1,1)},tDir:{value:new THREE.Vector2(1,0)},tAmt:{value:1.0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'uniform sampler2D tSrc;uniform vec2 tRes;uniform vec2 tDir;uniform float tAmt;varying vec2 vUv;void main(){vec2 px=tDir/tRes;vec3 c=texture2D(tSrc,vUv).rgb*0.227;float w1=0.194,w2=0.121,w3=0.054;float o1=1.38461538,o2=3.23076923,o3=5.65384615;c+=(texture2D(tSrc,vUv+px*o1).rgb+texture2D(tSrc,vUv-px*o1).rgb)*w1;c+=(texture2D(tSrc,vUv+px*o2).rgb+texture2D(tSrc,vUv-px*o2).rgb)*w2;c+=(texture2D(tSrc,vUv+px*o3).rgb+texture2D(tSrc,vUv-px*o3).rgb)*w3;gl_FragColor=vec4(c*tAmt,1.0);}'});
    var qMesh=new THREE.Mesh(qGeo,aegisBlurMat);qMesh.frustumCulled=false;aegisScene.add(qMesh);aegisQuadRef=qMesh;
    aegisMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
      uniforms:{tSrc:{value:null},tBloom1:{value:null},tBloom2:{value:null},tRes:{value:new THREE.Vector2(1,1)},tTime:{value:0},tAmt:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader:[
        'uniform sampler2D tSrc;uniform sampler2D tBloom1;uniform sampler2D tBloom2;uniform vec2 tRes;uniform float tTime;uniform float tAmt;varying vec2 vUv;',
        'float lum(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}',
        'float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}',
        'vec3 aces(vec3 x){x*=1.30;return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}',
        'vec3 sampleScene(vec2 uv){vec2 d=uv-vec2(0.5);float r2=dot(d,d);vec2 off=d*(0.0022+r2*0.030);vec3 c;c.r=texture2D(tSrc,uv+off).r;c.g=texture2D(tSrc,uv).g;c.b=texture2D(tSrc,uv-off).b;return c;}',
        'void main(){',
        ' vec2 uv=vUv;vec2 px=1.0/tRes;',
        ' vec3 col=sampleScene(uv);',
        ' vec3 b1=texture2D(tBloom1,uv).rgb;vec3 b2=texture2D(tBloom2,uv).rgb;',
        ' float l0=lum(col);float b0=lum(b1+b2);float haze=smoothstep(0.15,0.75,l0)*smoothstep(0.02,0.65,b0);',
        ' col=mix(col,col*vec3(0.86,0.96,1.12)+vec3(0.012,0.035,0.075),haze*0.55);',
        ' col+=b1*0.35+b2*0.60;',
        ' vec3 n=texture2D(tSrc,uv+vec2(0.0,px.y)).rgb;vec3 so=texture2D(tSrc,uv-vec2(0.0,px.y)).rgb;vec3 e=texture2D(tSrc,uv+vec2(px.x,0.0)).rgb;vec3 w=texture2D(tSrc,uv-vec2(px.x,0.0)).rgb;',
        ' col=mix(col,col*1.55-(n+so+e+w)*0.1125,0.78);',
        ' float l=lum(col);',
        ' col=mix(vec3(0.020,0.045,0.085),col,smoothstep(-0.03,0.50,l));',
        ' float hi=smoothstep(0.72,1.25,l);col=mix(col,vec3(1.06,1.00,0.91),hi*0.30);',
        ' col=mix(vec3(l),col,1.17);',
        ' float m=pow(max(l,0.0),0.88);col.r*=1.0+0.085*m;col.g*=1.0+0.018*m;col.b*=1.0-0.062*m;',
        ' if(b0>0.001){vec2 sd=uv-vec2(0.5);float dist=length(sd);float streak=pow(clamp(1.0-dist,0.0,1.0),2.6);col+=vec3(0.55,0.72,1.0)*streak*b0*0.55;}',
        ' float vign=pow(clamp(1.0-distance(uv,vec2(0.5))*0.95,0.0,1.0),2.0);col*=mix(1.0,0.72+0.28*vign,0.9);',
        ' float gr=(hash(uv*tRes+fract(tTime)*391.0)-0.5);col+=gr*0.020*(0.30+0.70*(1.0-l));',
        ' vec3 fin=aces(max(col,vec3(0.0)));',
        ' gl_FragColor=vec4(mix(texture2D(tSrc,uv).rgb,fin,tAmt),1.0);}'
      ].join('\n')});
    var aq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),aegisMat);aq.frustumCulled=false;aegisScene.add(aq);
  }catch(e){aegisRT=null;}
})();
function setAegis(on){
  aegisOn=!!on&&!!aegisRT;
  if(!aegisOn&&renderer){try{renderer.setRenderTarget(null);}catch(err){}}
  if(el.secretbtn)el.secretbtn.classList.toggle('on',aegisOn);
  if(waterUniforms)waterUniforms.uReflOn.value=(aegisOn||ultraOn)&&reflRT?1:0;
  if(aegisOn&&aegisRT)aegisRT.setSize(renderer.domElement.width,renderer.domElement.height);
  floater(aegisOn?'Égide ligado — modo máximo':'Égide desligado');
  if(aegisOn)beep(240,0.5,'sine',0.12,960);
}
window.__secretFx=function(unlocked){ if(unlocked)setAegis(false); };
if(el.secretbtn)el.secretbtn.addEventListener('click',function(){setAegis(!aegisOn);});

document.getElementById('tglUltra').addEventListener('click',function(){
  var b=document.getElementById('tglUltra');
  var on=!b.classList.contains('on');
  b.classList.toggle('on',on);
  ultraOn=on;
  if(waterUniforms)waterUniforms.uReflOn.value=((on||aegisOn)&&reflRT)?1:0;
  clouds.traverse(function(n){if(n.name==='cloudHalo')n.visible=on;});
  cloudMat.opacity=on?0.97:0.88;
  cloudMat.emissiveIntensity=on?0.22:0.12;
  sunSprite.scale.set(on?380:320,on?380:320,1);
  scene.fog.density=on?CFG_MAPA.nevoa*0.78:CFG_MAPA.nevoa;
  renderer.toneMappingExposure=on?1.28:1.18;
  if(on&&ultraRT)ultraRT.setSize(renderer.domElement.width,renderer.domElement.height);
  floater(on?'Ultra ligado — reflexo real na água + nuvens cinema':'Ultra desligado');
});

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
})();
