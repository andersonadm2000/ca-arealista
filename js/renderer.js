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

