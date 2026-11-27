export function sitePoint(x,z,yaw,u,v) {
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  return {x:x+u*cos+v*sin,z:z-u*sin+v*cos};
}

export function footprintBounds({x,z,w,d,yaw=0,polygon}) {
  if(polygon)return {
    minX:Math.min(...polygon.map(p=>p.x)),maxX:Math.max(...polygon.map(p=>p.x)),
    minZ:Math.min(...polygon.map(p=>p.z)),maxZ:Math.max(...polygon.map(p=>p.z))
  };
  const cos=Math.abs(Math.cos(yaw)),sin=Math.abs(Math.sin(yaw));
  const halfX=(w*cos+d*sin)/2,halfZ=(w*sin+d*cos)/2;
  return {minX:x-halfX,maxX:x+halfX,minZ:z-halfZ,maxZ:z+halfZ};
}

export function inFootprint(x,z,footprint,margin=0) {
  const {x:cx,z:cz,w,d,yaw=0,polygon}=footprint;
  if(polygon)return polygonDistance(x,z,polygon)<margin;
  const local=sitePoint(0,0,-yaw,x-cx,z-cz);
  return Math.abs(local.x)<w/2+margin&&Math.abs(local.z)<d/2+margin;
}

// Negative inside, positive outside. The distance also handles rounded offsets.
export function polygonDistance(x,z,polygon) {
  let inside=false,nearest=Infinity;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[j],b=polygon[i],dx=b.x-a.x,dz=b.z-a.z;
    if((a.z>z)!==(b.z>z)&&x<a.x+dx*(z-a.z)/dz)inside=!inside;
    const t=Math.min(1,Math.max(0,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));
    nearest=Math.min(nearest,Math.hypot(x-a.x-t*dx,z-a.z-t*dz));
  }
  return inside?-nearest:nearest;
}
