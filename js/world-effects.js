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

