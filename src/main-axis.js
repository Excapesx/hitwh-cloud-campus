import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { campusAxis, mainScale, gateScale, axisLayout, displayLayout } from './campus-data.js';
import { surfaceMaterial } from './realism.js';
import { buildColonnade } from './colonnade.js';
import { buildMainForecourt } from './main-forecourt.js';
import { forecourt, podiumTop, sunPlaza } from './forecourt-layout.js';
import { buildCommemorativeDisplay } from './commemorative-display.js';

// 本地 +Z 是朝向南门的正面；两翼向 +Z 围合前庭，不再向背面伸出。
const bodySolids=[
  {x:0,z:-5,w:52.75,d:9,h:18.4},
  {x:0,z:-2.5,w:11.5,d:10,h:20.3},
  ...[-1,1].map(side=>({x:side*26.3,z:7.7,w:8.2,d:26,h:16.1})),
  {x:-26.3,z:-21.4,w:8.2,d:32.4,h:16.1},
  {x:-2.3,z:-22.3,w:8.2,d:26.6,h:16.1}
];
export const mainBuildingSolids=bodySolids.map(s=>({...s,x:s.x*mainScale.x,z:s.z*mainScale.z,w:s.w*mainScale.x,d:s.d*mainScale.z,h:s.h*mainScale.y}));

export function buildMainAxis({T,mesh,registerMesh,addCollider},entry) {
  const stone=surfaceMaterial(T,'stone',{color:0xe1e5dc,roughness:.78});
  const trim=surfaceMaterial(T,'stone',{color:0xf0eee0,roughness:.66});
  const recess=surfaceMaterial(T,'stone',{color:0xb8c4bd,roughness:.84});
  const glass=new T.MeshPhysicalMaterial({color:0x365b50,roughness:.18,metalness:.12,clearcoat:.85,clearcoatRoughness:.13});glass.userData.nightWindow=true;
  const windowGlass=[glass,...[0x4f6b60,0x2d4844].map(color=>new T.MeshPhysicalMaterial({color,roughness:.21,metalness:.1,clearcoat:.8,clearcoatRoughness:.15}))];
  windowGlass.forEach((material,i)=>{material.userData.nightWindow=true;material.userData.nightBrightness=[.85,.28,.035][i];});
  const glow=new T.MeshStandardMaterial({color:0xe4dcc2,roughness:.7});glow.userData.nightOutline=true;
  const roofRim=new T.MeshStandardMaterial({color:0xe5d5ae,roughness:.62});
  roofRim.userData={nightOutline:true,nightColor:0xffd18a,nightPower:5.6};
  const roofTile=surfaceMaterial(T,'paving',{color:0xa79d88,roughness:.88});
  roofTile.userData={nightOutline:true,nightColor:0xffa847,nightPower:1.10};
  const roofSurface=roofTile.onBeforeCompile.bind(roofTile);
  roofTile.onBeforeCompile=shader=>{
    roofSurface(shader);
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRoofUv;');
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRoofUv=uv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRoofUv;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      vec2 roofEdge=min(vRoofUv,1.-vRoofUv);
      totalEmissiveRadiance*=.035+.97*exp(-min(roofEdge.x,roofEdge.y)*16.);`);
  };
  roofTile.customProgramCacheKey=()=> 'campus-main-roof-light';
  const spireLight=new T.MeshStandardMaterial({color:0x909c94,roughness:.54});
  spireLight.userData={nightOutline:true,nightColor:0x4ad3ff,nightPower:5.1};
  stone.userData.nightFacade=true;trim.userData.nightFacade=true;
  const granite=surfaceMaterial(T,'paving',{color:0xbcbfb3,roughness:.87});
  const rock=surfaceMaterial(T,'stone',{color:0xd0b381,roughness:.97});
  const metal=surfaceMaterial(T,'metal',{color:0x6b776e,metalness:.7,roughness:.4});
  const buckets=new Map(),yaw=campusAxis.yaw;
  function emit(geometry,material,cast=true,selectable=true) {
    if(selectable)geometry.scale(mainScale.x,mainScale.y,mainScale.z);
    const geo=geometry.index?geometry.toNonIndexed():geometry;
    const key=`${material.uuid}-${cast}-${selectable}`;
    if(!buckets.has(key))buckets.set(key,{material,cast,selectable,parts:[]});
    buckets.get(key).parts.push(geo);
    if(geo!==geometry)geometry.dispose();
  }
  function block(x,y,z,w,h,d,material=stone,cast=true,selectable=true,bevel=null) {
    const radius=bevel??(Math.min(w,h,d)>.18&&Math.max(w,h,d)>3?.022:0);
    const geo=radius?new RoundedBoxGeometry(w,h,d,1,Math.min(radius,w*.1,h*.2,d*.1)):new T.BoxGeometry(w,h,d);
    geo.translate(x,y+h/2,z);emit(geo,material,cast,selectable);
  }
  function cylinder(x,y,z,r,h,material=trim,rTop=r,segments=20,selectable=true) {
    const geo=new T.CylinderGeometry(rTop,r,h,segments);geo.translate(x,y+h/2,z);emit(geo,material,true,selectable);
  }
  function worldSolid(x,y,z,w,h,d,building=false) {
    if(building){x*=mainScale.x;y*=mainScale.y;z*=mainScale.z;w*=mainScale.x;h*=mainScale.y;d*=mainScale.z;}
    const p=campusAxis.at(z,x),cos=Math.cos(yaw),sin=Math.abs(Math.sin(yaw));
    addCollider(p.x,y,p.z,Math.abs(cos)*w+sin*d,h,Math.abs(cos)*d+sin*w);
  }
  function cornice(x,y,z,w,d,selectable=true) {
    for(const [lift,expand,thick] of [[0,.25,.16],[.16,.65,.18],[.34,.9,.12]])block(x,y+lift,z,w+expand,thick,d+expand,trim,true,selectable);
    block(x,y+.46,z,w+.62,.037,d+.62,roofTile,false,selectable);
    for(const side of [-1,1]) {
      block(x,y+.457,z+side*(d+.83)/2,w+.94,.072,.114,roofRim,false,selectable);
      block(x+side*(w+.83)/2,y+.457,z,.114,.072,d+.94,roofRim,false,selectable);
    }
    if(selectable)for(let i=0;i<Math.floor(w/.65);i++)block(x+(i-(Math.floor(w/.65)-1)/2)*.65,y-.09,z+d/2+.08,.17,.15,.2,trim);
  }
  function window(x,y,z,w,h,side=0) {
    // side 0: 正反面；side ±1: 侧立面。窗框与窗格分材质合批。
    const pane=windowGlass[Math.abs(Math.floor(x*7+y*11+z*3))%3];
    if(side===0) {
      const facing=z<-8?-1:1;
      block(x,y,z,w+.16,h+.13,.1,recess);block(x,y+.075,z+facing*.065,w-.08,h-.04,.035,pane);
      for(const sign of [-1,1])block(x+sign*w/2,y-.025,z+facing*.13,.075,h+.18,.14,trim);
      block(x,y+h+.045,z+facing*.15,w+.25,.09,.22,trim);
      block(x,y-.09,z+facing*.2,w+.3,.115,.34,trim);
      block(x,y+.05,z+facing*.11,.04,h-.03,.06,recess,false);
      block(x,y+h*.48,z+facing*.12,w,.055,.07,trim,false);
    } else {
      block(x,y,z,.1,h+.13,w+.16,recess);block(x+side*.065,y+.075,z,.035,h-.04,w-.08,pane);
      for(const sign of [-1,1])block(x+side*.13,y-.025,z+sign*w/2,.14,h+.18,.075,trim);
      block(x+side*.15,y+h+.045,z,.22,.09,w+.25,trim);
      block(x+side*.2,y-.09,z,.34,.115,w+.3,trim);
      block(x+side*.12,y+h*.48,z,.07,.055,w,trim,false);
    }
  }
  function facade(x,z,w,rows,cols,h) {
    for(let row=0;row<rows;row++)for(let c=0;c<cols;c++)window(x+(c-(cols-1)/2)*(w/cols),.75+row*h/rows,z,Math.min(1.18,w/cols*.56),h/rows*.58);
  }
  function pediment(x,y,z,w,rise,selectable=true) {
    const shape=new T.Shape();shape.moveTo(-w/2,0);shape.lineTo(0,rise);shape.lineTo(w/2,0);shape.closePath();
    const geo=new T.ExtrudeGeometry(shape,{depth:.28,bevelEnabled:false});geo.translate(x,y,z);emit(geo,trim,true,selectable);
    block(x,y-.12,z+.12,w+.45,.19,.58,trim,true,selectable);
  }
  function lunette(x,y,z,w,rise) {
    const shape=new T.Shape();shape.moveTo(w/2,0);shape.absellipse(0,0,w/2,rise,0,Math.PI,false);shape.closePath();
    const geo=new T.ShapeGeometry(shape,18);geo.translate(x,y,z);emit(geo,glass);
    const points=Array.from({length:25},(_,i)=>{const a=i/24*Math.PI;return new T.Vector3(x+Math.cos(a)*w/2,y+Math.sin(a)*rise,z+.045);});
    emit(new T.TubeGeometry(new T.CatmullRomCurve3(points),24,.055,5,false),trim);
    block(x,y,z+.07,.075,rise,.08,trim);
    block(x,y-.09,z+.08,w+.2,.14,.25,trim);
    block(x,y+rise*.35,z+.075,w*.88,.055,.06,trim,false);
  }
  function column(x,y,z,h,r=.25,selectable=true) {
    block(x,y,z,r*3.1,.18,r*3.1,trim,true,selectable);
    cylinder(x,y+.18,z,r*1.35,.2,trim,r*1.16,20,selectable);
    const shaft=new T.CylinderGeometry(r*.85,r,h-.85,128,10);
    const p=shaft.attributes.position;
    for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),t=p.getY(i)/(h-.85)+.5,f=(1-.045*(.5+.5*Math.cos(a*20)))*(1+.025*Math.sin(t*Math.PI));p.setX(i,p.getX(i)*f);p.setZ(i,p.getZ(i)*f);}
    shaft.computeVertexNormals();shaft.translate(x,y+.38+(h-.85)/2,z);emit(shaft,trim,true,selectable);
    cylinder(x,y+h-.47,z,r*1.12,.23,trim,r*1.4,20,selectable);
    block(x,y+h-.24,z,r*3.2,.24,r*3.2,trim,true,selectable);
  }
  function sign(text,w,h,color='#6e5540',background=null) {
    const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=Math.round(2048*h/w);
    const ctx=canvas.getContext('2d');if(background){ctx.fillStyle=background;ctx.fillRect(0,0,canvas.width,canvas.height);}
    ctx.fillStyle=color;ctx.font=`700 ${Math.round(canvas.height*.73)}px "KaiTi","STKaiti","楷体",serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,1024,canvas.height*.53,1920);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return new T.MeshStandardMaterial({map:texture,transparent:!background,alphaTest:.02,roughness:.88,polygonOffset:true,polygonOffsetFactor:-1});
  }
  function mottoSign(w,h) {
    const canvas=document.createElement('canvas');canvas.width=4096;canvas.height=Math.round(4096*h/w);
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#a52d27';ctx.font=`600 ${Math.round(canvas.height*.72)}px "STKaiti","KaiTi","FZKai-Z03","楷体",serif`;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(86,28,22,.35)';ctx.shadowOffsetX=2;ctx.shadowOffsetY=3;ctx.shadowBlur=2;
    ctx.strokeStyle='#8f2723';ctx.lineWidth=2.5;ctx.strokeText('规格严格  功夫到家',canvas.width/2,canvas.height*.53,3800);
    ctx.fillText('规格严格  功夫到家',canvas.width/2,canvas.height*.53,3800);ctx.shadowColor='transparent';
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    return new T.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.02,roughness:.88,polygonOffset:true,polygonOffsetFactor:-1});
  }

  // 主体：浅色平屋面，横向主翼在后、两侧翼向南延伸。
  for(const s of bodySolids) {
    block(s.x,0,s.z,s.w,s.h,s.d,stone);worldSolid(s.x,0,s.z,s.w,s.h,s.d,true);
    const p=campusAxis.at(s.z*mainScale.z,s.x*mainScale.x),c=Math.cos(yaw),sin=Math.abs(Math.sin(yaw));
    entry.faces.push({x:p.x,z:p.z,w:Math.abs(c)*s.w*mainScale.x+sin*s.d*mainScale.z,d:Math.abs(c)*s.d*mainScale.z+sin*s.w*mainScale.x});
    cornice(s.x,s.h,s.z,s.w,s.d);
  }
  for(const wing of bodySolids.slice(4)){
    facade(wing.x,wing.z-wing.d/2-.07,wing.w,6,4,15.5);
    for(const side of [-1,1])for(let row=0;row<6;row++)for(let bay=0;bay<7;bay++){
      window(wing.x+side*(wing.w/2+.06),.75+row*2.53,wing.z+(bay/7-.43)*wing.d,1.12,1.45,side);
    }
  }
  for(const side of [-1,1]) {
    const x=side*26.3;
    facade(x,20.78,7,6,4,15.5);facade(side*15,-.43,16.8,6,8,16.2);
    for(const sx of [-1,1])for(let row=0;row<6;row++)for(let col=0;col<11;col++)window(x+sx*4.15,.75+row*2.56,-3.5+col*2.25,1.15,1.5,sx);
    for(let i=0;i<4;i++)column(x+(i-1.5)*1.7,8.2,21,7,.19);
    pediment(x,16.65,20.95,8.1,1.35);
    for(let i=0;i<5;i++)lunette(side*7.8+side*i*3.05,16.12,-.35,2.6,1.05);
    // 一层拱窗与顶层分段饰面，正面长翼不再使用坡屋顶。
    for(let i=0;i<8;i++)lunette(side*7.2+side*i*2.0,.85,-.31,1.5,1.4);
    for(let i=0;i<9;i++)block(side*(7.1+i*2.17),16,-.21,.13,2.4,.24,trim);
  }
  // 照片 02 可见西配楼端部的通高玻璃入口与逐层水平分隔。
  const westEntrance=-26.3;
  block(westEntrance,.22,21.08,2.75,9.35,.29,recess);
  block(westEntrance,.39,21.254,2.36,8.93,.06,glass);
  for(const dx of [-1.22,0,1.22])block(westEntrance+dx,.36,21.33,.12,9.02,.1,trim);
  for(const y of [2.67,5.1,7.37,9.39])block(westEntrance,y,21.39,2.64,.14,.23,trim);
  block(westEntrance,2.62,21.73,3.6,.22,1.63,trim);
  for(let i=0;i<4;i++)block(westEntrance,.057*i,22.86-i*.25,3.7,.12,.9,granite,false);
  facade(0,2.57,10.1,7,5,19.5);
  facade(0,-9.58,50,7,24,17.5);
  // 主楼中央巨柱、三角山花、入口雨棚与校名。
  for(const x of [-3.25,-1.1,1.1,3.25])column(x,10.15,2.96,8.9,.23);
  block(0,9.7,3.15,9.5,.42,1.08,trim);pediment(0,20.05,2.94,11.2,1.65);
  for(let n=0;n<18;n++)cylinder((n-8.5)*.47,10.13,3.67,.042,.63,trim,.06,10);
  block(0,10.76,3.67,8.6,.12,.19,trim);
  block(0,.25,3.05,6.8,3.6,.22,glass);
  for(let n=0;n<=6;n++)block((n-3)*1.05,.31,3.21,.065,3.45,.09,metal);
  block(0,2.55,3.22,6.9,.07,.09,metal);
  for(const x of [-2.62,-1.57,-.52,.52,1.57,2.62])block(x,1.3,3.3,.04,.34,.045,metal);
  block(0,4.3,5.05,15.7,.42,5.8,trim);block(0,4.65,5.05,16.1,.18,6.1,trim);
  block(0,4.81,8.08,16.1,.055,.055,glow,false);
  for(const x of [-6.9,-4.5,4.5,6.9])column(x,.45,7.2,3.85,.23);
  for(let x=-6;x<=6;x+=2)for(const z of [3.2,5.3,7.3]) {
    block(x,4.24,z,1.8,.07,1.85,recess,false);
    if(z===5.3)cylinder(x,4.18,z,.085,.025,glow,.085,16);
  }
  block(0,4.76,7.96,7.8,1.04,.13,trim);
  const name=new T.PlaneGeometry(7.55,.92);name.translate(0,5.26,8.04);emit(name,sign('哈尔滨工业大学',7.55,.92),false);
  // 台阶保持真实层次，另留两侧可平面漫游的通道。
  for(let i=0;i<6;i++)block(0,.065*i,12.5-i*.52,43-i*.3,.12,.8,granite,false);

  // 逐层收分的塔楼、角部尖饰、镂空灯笼冠与细长天线。
  block(0,20.76,-2.7,11.6,.74,10.8,stone);
  for(const [y,w,d,h,rows,cols] of [[21.5,10.6,9.8,5.6,3,5],[27.8,7.25,7.3,5.35,3,3]]) {
    block(0,y,-2.7,w,h,d,stone);
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++) {
      const xx=(col-(cols-1)/2)*(w-1.4)/cols;
      window(xx,y+.65+row*(h-1)/rows,-2.7+d/2+.08,.85,1.15);
      window(xx,y+.65+row*(h-1)/rows,-2.7-d/2-.1,.85,1.15);
    }
    for(const side of [-1,1])for(let row=0;row<rows;row++)for(let col=0;col<3;col++)window(side*(w/2+.05),y+.65+row*(h-1)/rows,-2.7+(col-1)*(d-1.5)/3,.85,1.15,side);
    cornice(0,y+h,-2.7,w,d);
    for(const xx of [-1,1])for(const zz of [-1,1]) {
      const px=xx*(w/2-.12),pz=-2.7+zz*(d/2-.1);
      cylinder(px,y+h+.45,pz,.22,.6,trim,.18,12);cylinder(px,y+h+1.05,pz,.25,.8,trim,0,12);
    }
  }
  cylinder(0,33.65,-2.7,1.55,.5,trim,1.65,12);
  cylinder(0,34.15,-2.7,1.25,2.7,recess,.65,8);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;column(Math.cos(a)*.9,34.35,-2.7+Math.sin(a)*.9,2.4,.1);}
  cylinder(0,36.85,-2.7,1.38,.25,trim,1.3,16);cylinder(0,37.1,-2.7,1.0,.75,metal,.15,16);
  cylinder(0,37.85,-2.7,.105,6.1,spireLight,.032,10);
  for(const y of [38.1,39.3,40.8,42.4])cylinder(0,y,-2.7,.18,.13,spireLight,.18,12);
  entry.top=44*mainScale.y;

  // 前庭、双湖步道、校训石广场统一使用中轴坐标。地面高于旧道路，
  // 避免旧描图的沥青与斜线小路切穿主楼—柱廊的连续铺装。
  const edging=surfaceMaterial(T,'paving',{color:0x929b8c,roughness:.9});
  function ribbon(points,width,material=granite,y=.36,closed=false) {
    const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,y,z)),closed,'centripetal');
    const n=Math.max(32,Math.ceil(curve.getLength()*3)),positions=[],uv=[],indices=[];
    for(let i=0;i<=n;i++) {
      const p=curve.getPoint(i/n),t=curve.getTangent(i/n);
      for(const side of [-1,1]){positions.push(p.x-t.z*side*width/2,y,p.z+t.x*side*width/2);uv.push((side+1)/2,i/n);}
      if(i<n){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();emit(geo,material,false,false);
  }
  function ellipse(z,rx,rz,material,y) {
    const g=new T.CircleGeometry(1,96);g.rotateX(-Math.PI/2);g.scale(rx,1,rz);g.translate(0,y,z);emit(g,material,false,false);
  }
  block(0,.03,14,41,.09,14,granite,false,false);
  buildMainForecourt({T,emit,block,worldSolid,granite});
  const stallPaint=new T.MeshStandardMaterial({color:0xe9e9d9,roughness:.91});
  const lampStone=surfaceMaterial(T,'paving',{color:0xc2bcab,roughness:.86});
  const gardenGreen=new T.MeshStandardMaterial({color:0x647c39,roughness:.96});
  const carColors=[0xd7d8cf,0x39424a,0xa5a9a2,0x865449].map(color=>new T.MeshStandardMaterial({color,roughness:.49}));
  const rubber=new T.MeshStandardMaterial({color:0x202126,roughness:.94});
  const hub=new T.MeshStandardMaterial({color:0x899092,metalness:.43,roughness:.61});
  const tailLights=new T.MeshStandardMaterial({color:0x863938,roughness:.43});
  function parkedCar(x,z,y,paint){
    block(x,y+.078,z,.76,.238,1.86,paint,true,false,.067);
    const cabin=new T.BoxGeometry(.641,.205,1.13);
    const positions=cabin.attributes.position;
    for(let i=0;i<positions.count;i++){
      if(positions.getY(i)<0)continue;
      positions.setX(i,positions.getX(i)*.84);
      positions.setZ(i,positions.getZ(i)*.65-.055);
    }
    cabin.computeVertexNormals();cabin.translate(x,y+.402,z+.04);emit(cabin,glass,true,false);
    block(x,y+.507,z+.003,.549,.034,.746,paint,true,false,.012);
    for(const side of [-1,1]){
      for(const offset of [-.57,.56]){
        const tire=new T.CylinderGeometry(.119,.119,.085,14).rotateZ(Math.PI/2);
        tire.translate(x+side*.347,y+.125,z+offset);emit(tire,rubber,true,false);
        const rim=new T.CylinderGeometry(.075,.075,.009,10).rotateZ(Math.PI/2);
        rim.translate(x+side*.393,y+.125,z+offset);emit(rim,hub,false,false);
      }
      block(x+side*.285,y+.225,z-.926,.139,.065,.024,tailLights,false,false,.01);
      block(x+side*.27,y+.228,z+.926,.155,.052,.022,stallPaint,false,false,.01);
    }
  }
  const rearPaving=surfaceMaterial(T,'paving',{color:0xa8a79a,roughness:.92});
  block(-19.1,.055,-16.15,16.6,.115,17.4,rearPaving,false,false);
  block(1.1,.057,-24.1,10.2,.12,4.4,granite,false,false);
  block(1.1,.062,-22.3,10.2,.13,1.9,granite,false,false);
  block(-18.25,.17,-14.2,10.4,.15,2.05,lampStone,false,false);
  block(-18.25,.32,-14.2,10,.045,1.64,gardenGreen,false,false);
  for(const [row,z] of [-20.2,-9.8].entries()){
    for(let i=0;i<=11;i++)block(-26+i*1.12,.174,z,.044,.014,2.45,stallPaint,false,false);
    for(const [i,bay] of (row===0?[0,3,4,7,9]:[1,2,5,8,10]).entries()){
      const x=-25.43+bay*1.12,material=carColors[(i+row)%carColors.length];
      block(x,.18,z,.76,.25,1.86,material,false,false);
      block(x,.43,z,.65,.17,.97,glass,false,false);
      block(x,.60,z,.58,.032,.62,material,false,false);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<=13;i++){
      const x=side*(4.49+i*1.12);
      block(x,forecourt.upper+.011,30.5,.033,.013,2.7,stallPaint,false,false,0);
    }
    block(side*11.2,forecourt.upper+.011,31.86,13.4,.013,.065,stallPaint,false,false,0);
    const occupiedBays=side<0?[1,2,5,8,10,11]:[0,3,5,6,9,12];
    occupiedBays.forEach((bay,index)=>{
      const x=side*(5.05+bay*1.12),z=30.47+(index%2)*.18,material=carColors[(index+(side+1))%carColors.length];
      parkedCar(x,z,forecourt.upper,material);
    });
  }
  const sunCenter=sunPlaza.z, surface=podiumTop;
  const plazaBand=surfaceMaterial(T,'paving',{color:0xb2a399,roughness:.94});
  const plazaRay=surfaceMaterial(T,'paving',{color:0x8f8079,roughness:.94});
  ellipse(sunCenter,10.65,7.50,plazaBand,surface+.006);
  for(let i=0;i<28;i++){
    const a=2*Math.PI*i/28,b=a+Math.PI/28;
    const points=[[Math.cos(a)*7.95,Math.sin(a)*6.22],
      [Math.cos(b)*10.53,Math.sin(b)*7.42],[Math.cos(b+Math.PI/28)*7.95,Math.sin(b+Math.PI/28)*6.22]];
    const ray=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)));
    emit(new T.ShapeGeometry(ray).rotateX(-Math.PI/2).translate(0,surface+.008,sunCenter),plazaRay,false,false);
  }
  ellipse(sunCenter,7.92,6.20,granite,surface+.012);
  ellipse(sunCenter,2.7,2.5,plazaRay,surface+.014);
  buildColonnade({T,emit,block,worldSolid,trim,glow,granite});
  const promenadeStart=56.1,promenadeEnd=axisLayout.plazaCenter-axisLayout.plazaZ;
  block(0,.342,(promenadeStart+promenadeEnd)/2,axisLayout.promenadeWidth,.02,promenadeEnd-promenadeStart,granite,false,false);
  for(const side of [-1,1]) {
    // 双湖中央保持三条笔直、成对的铺装带，取消斜穿中轴的旧路径。
    block(side*(axisLayout.promenadeWidth/2-.14),.365,(promenadeStart+promenadeEnd)/2,.18,.015,promenadeEnd-promenadeStart,edging,false,false);
    const approach=campusAxis.length-14*gateScale-displayLayout.plazaEnd;
    block(side*6.15,.342,displayLayout.plazaEnd+approach/2,1.6,.02,approach,granite,false,false);
    block(side*4.9,.35,displayLayout.plazaEnd+approach/2,.22,.14,approach,trim,false,false);
  }
  ellipse(axisLayout.plazaCenter,axisLayout.plazaX,axisLayout.plazaZ,trim,.35);
  ellipse(axisLayout.plazaCenter,axisLayout.plazaX-.3,axisLayout.plazaZ-.3,granite,.365);
  // 校训石南面另外留出纪念立牌的展示前场，和原椭圆广场相连。
  const displayPaving=surfaceMaterial(T,'paving',{color:0xc5ad91,roughness:.86});
  block(0,.325,displayLayout.distance,displayLayout.plazaWidth,.035,7,displayPaving,false,false);
  const gardenStart=axisLayout.plazaCenter+axisLayout.plazaZ-.9,gardenEnd=displayLayout.distance-3.4;
  if(gardenEnd>gardenStart){
    const routeWidth=axisLayout.promenadeWidth*.8;
    block(0,.326,(gardenStart+gardenEnd)/2,routeWidth,.027,gardenEnd-gardenStart,granite,false,false);
  }
  for(const side of [-1,1]) {
    block(side*(displayLayout.plazaWidth/2-.12),.365,displayLayout.distance,.18,.025,7,trim,false,false);
    ribbon([
      [side*8.2,displayLayout.distance-.2],
      [side*11.2,displayLayout.distance-4.2],
      [side*14.6,displayLayout.distance-8.8],
      [side*17.2,displayLayout.distance-13.5]
    ],.82,granite,.37);
  }
  // 广场保持连续石材，只用细窄椭圆嵌条围合石体，避免黑色车道
  // 再次横截中央步道。车行大道在广场南侧收口。
  ribbon(Array.from({length:48},(_,i)=>{const a=i/48*Math.PI*2;return [Math.sin(a)*8.6,axisLayout.plazaCenter+Math.cos(a)*7.85];}),.18,edging,.385,true);
  const stoneZ=campusAxis.motto;
  const soil=surfaceMaterial(T,'plaster',{color:0x594733,roughness:.98});
  block(0,.368,stoneZ+.13,5.42,.075,1.53,soil,false,false,.07);
  const profile=new T.Shape();
  profile.moveTo(-2.29,.04);
  profile.bezierCurveTo(-2.48,.27,-2.67,.41,-2.42,.60);
  profile.bezierCurveTo(-1.83,.98,-.78,1.01,.17,1.00);
  profile.bezierCurveTo(1.08,1.01,2.16,.97,2.43,.55);
  profile.bezierCurveTo(2.54,.38,2.64,.20,2.53,.04);
  profile.closePath();
  const stoneGeo=new T.ExtrudeGeometry(profile,{depth:.86,bevelEnabled:true,bevelSize:.105,bevelThickness:.11,bevelSegments:4,curveSegments:25});
  stoneGeo.scale(.935,.79,1).translate(0,.422,stoneZ-.48);
  emit(stoneGeo,rock,true,false);
  worldSolid(0,.37,stoneZ,4.93,.91,1.16);
  const motto=new T.PlaneGeometry(4.12,.42);
  motto.translate(.045,.78,stoneZ+.496);emit(motto,mottoSign(4.12,.42),false,false);
  const hedge=new T.MeshStandardMaterial({color:0x426035,roughness:1});
  const flowerColors=[0xeab62d,0xe6cd4f,0xc97427].map(color=>new T.MeshStandardMaterial({color,roughness:.92}));
  for(const side of [-1,1]){
    for(let i=0;i<28;i++){
      const x=side*(3.24+i*.34),z=stoneZ-1.12-Math.max(0,Math.abs(x)-6)*.15;
      const shrub=new T.IcosahedronGeometry(1,1).scale(.43,.32+.045*Math.sin(i*2.7),.47);
      shrub.translate(x,.33,z);emit(shrub,hedge,false,false);
    }
  }
  for(let i=0;i<92;i++){
    const x=-2.66+i*5.32/91,z=stoneZ+.73+.076*Math.sin(i*3.6);
    const flower=new T.IcosahedronGeometry(.045+.012*Math.sin(i*5.8),0);
    flower.translate(x,.462+.02*Math.cos(i*2.3),z);
    emit(flower,flowerColors[i%flowerColors.length],false,false);
  }
  buildCommemorativeDisplay({T,emit,block,worldSolid,trim});

  for(const {material,cast,selectable,parts} of buckets.values()) {
    const merged=mergeGeometries(parts,false);merged.rotateY(yaw);
    const object=mesh(merged,material,entry.x,0,entry.z,cast);
    if(selectable)registerMesh(object,entry);else object.userData.axisLandscape=true;
    parts.forEach(g=>g.dispose());
  }
}
