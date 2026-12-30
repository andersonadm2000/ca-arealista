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

