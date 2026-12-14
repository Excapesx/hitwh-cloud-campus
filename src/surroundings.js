import { height, campusAxis } from './campus-data.js';
import { polygonDistance } from './footprint.js';

// A low-detail silhouette outside the mapped campus. The peninsula, ridges and
// building clusters follow the aerial references; their individual plots are approximate.
const offCampusRidges = [
  [-230,-480,72,113,116],[-301,-447,32,119,65],[-155,-457,28,94,69],
  [17,-427,31,136,78],[399,-465,50,166,116],[658,-403,45,151,121],
  [908,117,62,178,262],[-411,925,70,268,156],[385,910,51,241,180],
];

export function buildSurroundings({T,mesh}, campus, coastLine) {
  const shoreline=new T.SplineCurve([
    ...[[-415,-486],[-351,-531],[-292,-550],[-217,-564],[-143,-535],[-92,-492],
      [15,-474],[106,-459],[175,-415],[240,-408],[278,-442],[322,-431],[355,-355],
      [428,-361],[518,-403],[725,-493],[1120,-510]].reverse().map(([x,z])=>new T.Vector2(x,z)),
    ...coastLine.map(({x,z})=>new T.Vector2(x,z)),
    new T.Vector2(-717,570),new T.Vector2(-820,995),
  ]).getPoints(450);
  const land=[...shoreline.map(p=>({x:p.x,z:p.y})),{x:1120,z:995}];
  const bounds={left:-830,right:1120,back:-595,front:995};
  const smooth=T.MathUtils.smoothstep;
  function ground(x,z,local=polygonDistance(x,z,campus)) {
    const shore=-polygonDistance(x,z,land);
    let y=4.5+2.4*Math.sin(x*.021)*Math.sin(z*.016);
    for(const [u,v,peak,width,depth] of offCampusRidges){
      y+=peak*Math.exp(-(((x-u)/width)**2+((z-v)/depth)**2)*1.26);
    }
    y+=Math.min(1,y/33)*3.3*Math.sin(x*.095+z*.065)*Math.sin(z*.102-x*.034);
    y=-1.38+y*smooth(shore,-3,29);
    const campusBlend=smooth(local,-3,30);
    return T.MathUtils.lerp(height(x,z)-.24,y,campusBlend);
  }
  const water=new T.MeshStandardMaterial({color:0x255d79,roughness:.45,metalness:.16});
  water.userData.water=true;
  const openWater=new T.PlaneGeometry(5600,5600).rotateX(-Math.PI/2);
  mesh(openWater,water,0,-.66,0,false);

  const width=bounds.right-bounds.left,depth=bounds.front-bounds.back;
  const terrain=new T.PlaneGeometry(width,depth,220,194).rotateX(-Math.PI/2)
    .translate(bounds.left+width/2,0,bounds.back+depth/2);
  const points=terrain.attributes.position, color=new T.Color(), colors=new Float32Array(points.count*3);
  const outer=new Uint8Array(points.count);
  const forest=new T.Color(0x4e6539), shadow=new T.Color(0x2e5035), meadow=new T.Color(0x7c8555);
  for(let i=0;i<points.count;i++){
    const x=points.getX(i),z=points.getZ(i),local=polygonDistance(x,z,campus);
    const y=ground(x,z,local);
    outer[i]=local>-4;
    points.setY(i,y);
    const cover=.48+.18*Math.sin(x*.076+z*.049)+.15*Math.sin(x*.29-z*.31);
    color.copy(meadow).lerp(forest,smooth(y,4,39)).lerp(shadow,cover*.66).toArray(colors,i*3);
  }
  const indices=[];
  const original=terrain.index.array;
  for(let i=0;i<original.length;i+=3){
    const a=original[i],b=original[i+1],c=original[i+2];
    if((outer[a]||outer[b]||outer[c])&&Math.max(points.getY(a),points.getY(b),points.getY(c))>-.43)indices.push(a,b,c);
  }
  terrain.setIndex(indices);
  terrain.setAttribute('color',new T.BufferAttribute(colors,3));
  terrain.computeVertexNormals();
  mesh(terrain,new T.MeshStandardMaterial({vertexColors:true,roughness:.97}),0,0,0,false);

  const rectangles=[
    [240,545,-270,330,23,32,1],[555,819,-240,480,32,40,.66],
    [-174,239,333,555,24,24,.78],[-510,-207,-170,205,24,27,.67],
    [-351,-258,-311,-230,16,15,.68],
  ];
  let seed=365;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const structures=[];
  for(const [x1,x2,z1,z2,dx,dz,density] of rectangles)for(let x=x1;x<x2;x+=dx)for(let z=z1;z<z2;z+=dz){
    const u=x+(random()-.5)*dx*.31,v=z+(random()-.5)*dz*.43;
    if(random()>density||polygonDistance(u,v,land)>-9||polygonDistance(u,v,campus)<18||
       (v>316&&Math.abs(u-campusAxis.origin.x)<23))continue;
    const y=ground(u,v);
    if(y>40)continue;
    const lower=v>317||u<-245;
    const h=(lower?4.4:7.7)+random()*(lower?11:22);
    structures.push({x:u,z:v,y,h,w:dx*(.42+random()*.27),d:dz*(.24+random()*.23),tone:random()});
  }
  for(const [x,z] of [[-214,51],[-234,62],[-254,71],[-186,19]]){
    if(polygonDistance(x,z,land)<0)structures.push({x,z,y:ground(x,z),h:22+random()*7,w:10.3,d:9.7,tone:.4});
  }
  const façade=new T.MeshStandardMaterial({color:0xffffff,roughness:.87});
  const pattern=document.createElement('canvas');pattern.width=64;pattern.height=96;
  const context=pattern.getContext('2d');
  context.fillStyle='#f2eee6';context.fillRect(0,0,64,96);
  for(let row=0;row<8;row++){
    context.fillStyle='#cfcbc4';context.fillRect(0,row*12+9,64,1);
    for(let col=0;col<5;col++){
      context.fillStyle=(row+col)%4===0?'#a3a4a0':'#657784';
      context.fillRect(4+col*12,row*12+3,5,5);
    }
  }
  const façadeMap=new T.CanvasTexture(pattern);façadeMap.colorSpace=T.SRGBColorSpace;
  const buildingGeometry=new T.BoxGeometry();
  buildingGeometry.clearGroups();
  for(let side=0;side<6;side++)buildingGeometry.addGroup(side*6,6,side===2||side===3?1:0);
  façade.map=façadeMap;
  const roofs=new T.MeshStandardMaterial({color:0xffffff,roughness:.91});
  const body=new T.InstancedMesh(buildingGeometry,[façade,roofs],structures.length);
  const roof=new T.InstancedMesh(new T.BoxGeometry(),roofs,structures.length);
  const matrix=new T.Matrix4();
  const wallTones=[0xc0beb2,0xaab5b6,0xcbba9f,0xaab5b9];
  structures.forEach(({x,y,z,w,h,d,tone},i)=>{
    matrix.makeScale(w,h,d).setPosition(x,y+h/2,z);body.setMatrixAt(i,matrix);
    matrix.makeScale(w+.25,.52,d+.25).setPosition(x,y+h+.23,z);roof.setMatrixAt(i,matrix);
    body.setColorAt(i,color.setHex(wallTones[Math.floor(tone*4)]));
    roof.setColorAt(i,color.setHex(tone>.57?0x98766c:0x7e8686));
  });
  const concrete=new T.MeshStandardMaterial({color:0xa1a19a,roughness:.96});
  for(const [x,z,w,d,turn] of [[-356,-243,68,3.4,-.14],[-389,-253,2.8,27,.06],[-365,-270,37,3.0,-.12],[-358,-255,25,1.4,-.11],[-354,-262,22,1.3,-.11]]){
    mesh(new T.BoxGeometry(w,1.13,d).rotateY(turn),concrete,x,.06,z,false);
  }
  const beaconGround=ground(-226,-486);
  const whiteBeacon=new T.MeshStandardMaterial({color:0xe5e9dc,roughness:.83});
  mesh(new T.CylinderGeometry(1.65,2.1,2,12),whiteBeacon,-226,beaconGround+1,-486,false);
  mesh(new T.SphereGeometry(1.65,12,8),whiteBeacon,-226,beaconGround+2.1,-486,false);
  return [body,roof];
}
