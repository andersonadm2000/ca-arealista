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
