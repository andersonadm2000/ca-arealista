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

