import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { forecourt as F, forecourtSideSegments, plazaBorder, podiumRiser, stairEdge, sunPlaza } from './forecourt-layout.js';
import { campusAxis, height } from './campus-data.js';
import { surfaceMaterial } from './realism.js';

export function buildMainForecourt({T,emit,block,worldSolid,granite}) {
  const stone=surfaceMaterial(T,'paving',{color:0xa9aaa8,roughness:.92});
  const riser=surfaceMaterial(T,'stone',{color:0x909397,roughness:.94});
  const edgeStone=surfaceMaterial(T,'stone',{color:0xb2b0aa,roughness:.94});
  const parking=surfaceMaterial(T,'paving',{color:0xa7a49d,roughness:.93});
  const tileTone=surfaceMaterial(T,'paving',{color:0xb5b3af,roughness:.91});
  const sideStone=surfaceMaterial(T,'stone',{color:0xb5b5ab,roughness:.94});
  const numberOfPoints=144;
  const xs=Array.from({length:numberOfPoints+1},(_,i)=>F.halfWidth*(2*i/numberOfPoints-1));
  const render=(g,m,cast=false)=>emit(g,m,cast,false);

  function strip(first,second,material,flipped=false) {
    const positions=[],uv=[],index=[];
    for(let i=0;i<first.length;i++) {
      positions.push(...first[i],...second[i]);
      uv.push(i/(first.length-1),0,i/(first.length-1),1);
      if(i+1===first.length)continue;
      const k=i*2;
      if(flipped)index.push(k,k+1,k+2,k+1,k+3,k+2);
      else index.push(k,k+2,k+1,k+1,k+2,k+3);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(index);geometry.computeVertexNormals();
    render(geometry,material);
  }
  const arc=(step,y,shift=0)=>xs.map(x=>[x,y,stairEdge(x,step)+shift]);
  const line=(z,y)=>xs.map(x=>[x,y,z]);
  strip(line(F.north,F.pavingStart),line(F.landing,F.upper),parking,true);
  strip(line(F.landing,F.upper),arc(0,F.upper),parking,true);
  for(let i=0;i<F.count;i++){
    const top=F.upper-F.riser*i,bottom=top-F.riser;
    strip(arc(i,top),arc(i,bottom),riser,true);
    strip(arc(i,bottom),arc(i+1,bottom),i%4===1?tileTone:stone,true);
    strip(arc(i,top+.001, -.044),arc(i,top+.001),edgeStone,true);
  }
  for(const side of [-1,1]){
    const x=side*F.halfWidth;
    for(const [start,end,first,last] of forecourtSideSegments()){
      const count=Math.ceil((end-start)/(first===last?1.7:.3));
      const top=[],base=[];
      for(let i=0;i<=count;i++){
        const t=i/count,z=start+(end-start)*t,y=first+(last-first)*t;
        const p=campusAxis.at(z,x);
        top.push([x,y,z]);
        base.push([x,Math.min(y,height(p.x,p.z)-.055),z]);
        if(i===0)continue;
        const previous=top[i-1],ground=Math.min(base[i-1][1],base[i][1]);
        const wallHeight=Math.min(previous[1],y)-ground;
        if(wallHeight>.20)worldSolid(x,ground,(previous[2]+z)/2,.08,wallHeight,z-previous[2]);
      }
      strip(top,base,sideStone,side<0);
      strip(top.map(([x,y,z])=>[x-side*.19,y+.002,z]),top.map(([x,y,z])=>[x,y+.002,z]),edgeStone,side<0);
    }
  }
  const plan=[...arc(F.count,F.lower).map(([x,,z])=>[x,z]),...plazaBorder.slice(1),
    ...plazaBorder.slice(1,-1).reverse().map(([x,z])=>[-x,z])];
  const apron=new T.Shape(plan.map(([x,z])=>new T.Vector2(x,-z)));
  render(new T.ShapeGeometry(apron).rotateX(-Math.PI/2).translate(0,F.lower,0),stone);
  const perimeter=plan.slice(numberOfPoints);
  perimeter.push(plan[0]);
  strip(perimeter.map(([x,z])=>[x,F.lower,z]),perimeter.map(([x,z])=>[x,.025,z]),riser);

  const hedge=new T.MeshStandardMaterial({color:0x34452a,roughness:.95});
  const hedgeTop=surfaceMaterial(T,'plaster',{color:0x425635,roughness:.96});
  function slopedBox(x,z,length,width,depth,height,slope,material,radius,cast){
    const g=new RoundedBoxGeometry(width,height,length,2,radius),p=g.attributes.position;
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+p.getZ(i)*slope);
    g.computeVertexNormals();g.translate(x,height/2+depth,z);render(g,material,cast);
  }
  for(const side of [-1,1])for(const [offset,start,end] of [[5.9,.24,3.0],[13.35,2.0,5.24]]){
    const x=side*offset,ref=stairEdge(x,0),z=ref+(start+end)/2,length=end-start;
    const pitch=-(F.upper-F.lower)/(stairEdge(x,F.count)-ref);
    const base=F.upper+(z-ref)*pitch-.15;
    slopedBox(x,z,length,1.35,base,.30,pitch,riser,.05,false);
    slopedBox(x,z,length+.07,1.42,base+.23,.085,pitch,edgeStone,.024,false);
    slopedBox(x,z,length-.18,1.22,base+.31,.37,pitch,hedge,.15,true);
    slopedBox(x,z,length-.24,1.15,base+.56,.12,pitch,hedgeTop,.053,true);
    worldSolid(x,base-length*.5*Math.abs(pitch),z,1.38,.70+length*Math.abs(pitch),length);
  }

  // Raised circular pavement and its shallow granite perimeter steps.
  for(const [i,[rx,rz]] of sunPlaza.tiers.entries()){
    const y=F.lower+i*podiumRiser;
    const base=new T.CylinderGeometry(1,1,podiumRiser,128).scale(rx,1,rz);
    base.translate(0,y+podiumRiser/2,sunPlaza.z);
    render(base,riser);
    const top=new T.CircleGeometry(1,128).rotateX(-Math.PI/2).scale(rx,1,rz);
    top.translate(0,y+podiumRiser+.001,sunPlaza.z);
    render(top,granite);
  }

  const cover=surfaceMaterial(T,'metal',{color:0x737577,roughness:.8,metalness:.22});
  // Flush drain covers and the recessed lights visible in the lower paving.
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(12.9+3.35*Math.sin((i+.5)/8*Math.PI)),z=39.9+i*1.47;
    if(z<stairEdge(x,F.count)||z>51.4)continue;
    const top=new T.CircleGeometry(.135,16).rotateX(-Math.PI/2).translate(x,F.lower+.002,z);
    render(top,cover);
  }
  for(const x of [-13.8,-4.15,4.15,13.8]){
    const z=stairEdge(x,0)-.87;
    block(x,F.upper+.002,z,.34,.012,.29,cover,false,false,0);
    for(let i=-2;i<=2;i++)block(x+i*.056,F.upper+.016,z,.013,.004,.22,riser,false,false,0);
  }
  // Thin join between the forecourt apron and the start of the lake walk.
  block(0,F.lower,55.97,5.78,.12,1.28,granite,false,false,0);
}
