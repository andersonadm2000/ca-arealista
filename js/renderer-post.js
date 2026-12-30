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

