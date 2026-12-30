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
