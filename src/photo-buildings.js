import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceMaterial } from './realism.js';
import { sitePoint } from './footprint.js';
import { xueziOutline } from './campus-plan.js';
import { buildResearchBuilding } from './research-buildings.js';

// Site rotation and dimensions are defined in campus-plan.js. Photo proportions
// supply the façade details within those footprints.
export const photoBuildings = {
  library: {
    detail:'浅灰色弧形窗格、挑空的凹入式玻璃门厅、通宽石阶、屋顶蓝玻璃与放射状天窗',
    view:{u:0,v:13,y:6.8,radius:46,turn:.024,lift:.035,approach:27.9},
  },
  research1: {
    detail:'西面和南面的三幅通高蓝玻璃、弧形柱廊、楼翼窄窗、顶层拱窗和三层环窗穹顶',
    view:{u:-1,v:11.5,y:11.9,radius:57,turn:.11,lift:.16,mobileFit:1.26,approach:25.8},
  },
  research2: { detail:'与一号楼相邻的长楼、底层连续拱廊、竖窄窗与阶梯式檐口' },
  wanghai: { detail:'白色四边楼翼、内院青绿色屋顶和浅色围合檐口' },
  gong: { detail:'红色圆顶与小塔、三角山花、绿色玻璃和柱廊阳台' },
  ning: {
    detail:'朝向活动中心的东立面，包含白色方形门框、圆孔雨棚、内退玻璃幕墙和侧翼窄窗',
    view:{u:-11.2,v:19.8,y:6.4,radius:24,turn:-.13,lift:-.085,mobileFit:1.16,approach:28.1},
  },
  zhi: { detail:'宁学楼东侧雨棚后方的玻璃入口' },
  incubator: { detail:'浅黄色多翼立面、白色竖饰与山花、灰石拱券基座' },
  activity: {
    detail:'面向宁学楼的红砖入口柱、浅色三层侧翼和带红色横向格栅的弧形咖啡厅',
    view:{u:1.6,v:5.7,y:5.7,radius:26.5,turn:.026,lift:.06,mobileFit:1.10,approach:21.4},
  },
  gym: { detail:'玫砖红色顶部横梁、分格饰板、白色玻璃门厅和竖向窄窗' },
  ming: { detail:'奶黄色双翼、中央弧形窗列、红色小穹顶和两翼屋顶弧架' },
  xuezi: { detail:'西侧深色玻璃入口与金字招牌、浅色外墙、北侧长条采光顶和南侧内凹庭院' },
  xueziService: { detail:'卫星影像中的两栋低层红屋顶配套建筑' },
  xueyuan: { detail:'双侧阶梯、深挑门廊、圆柱和青绿色楼梯雨棚' },
  store: {
    detail:'朝学子路的浅色石材立面、分层壁柱、玻璃门和蓝色屋顶字',
    view:{u:0,v:13.7,y:4.55,radius:22,turn:.045,lift:.085,approach:20.5},
  },
  d5A: { detail:'浅色端墙、四列拱顶窗、中央阳台和门廊' },
  d6A: { detail:'暖黄色立面、粗凿石基座、通高壁柱网格、深色窗格、三角山花与修剪绿篱' },
  d6B: { detail:'暖黄色立面、粗凿石基座、通高壁柱网格与深色窗格' },
  d9: { detail:'两条平行宿舍翼楼、内院与弧形连接部' },
  d8: { detail:'橙色端墙、白色横带、连续窗格和内凹连接翼' },
  d10: { detail:'红色双翼、通高玻璃竖带和朝海弧形门厅' },
  d11: { detail:'红色双翼、通高玻璃竖带和与 10 公寓相向的弧形门厅' },
  d12: { detail:'浅黄色双翼、深红基座、顶层拱窗和竹贤书院门厅' },
  d13A: { detail:'13 层条形宿舍楼、米白色通高竖肋和灰色窗带' },
  d13B: { detail:'13 层条形宿舍楼、米白色通高竖肋和灰色窗带' },
  d14A: { detail:'白色竖向格栅、深灰基座和抬高的平台' },
  d14B: { detail:'白色竖向格栅、深灰基座和抬高的平台' },
  d14C: { detail:'白色竖向格栅、深灰基座和抬高的平台' },
  international: { detail:'淡黄色宿舍翼楼、红棕色石材基座、顶层拱窗和侧边低楼' },
  water: { detail:'灰色低层实验厂房、浅色山墙、水平腰线和细框窗洞' },
  historyHall: { detail:'浅黄石材、两层窗列、敞廊和深色小穹顶' },
};

export function createPhotoBuildingKit({T,mesh,registerMesh,addCollider,addOutline}) {
  const materials = {
    cream:surfaceMaterial(T,'stone',{color:0xe6ddc8,roughness:.84}),
    ivory:surfaceMaterial(T,'stone',{color:0xf2ede3,roughness:.75}),
    gray:surfaceMaterial(T,'stone',{color:0x8c8c89,roughness:.87}),
    red:surfaceMaterial(T,'plaster',{color:0xa34037,roughness:.9}),
    terra:surfaceMaterial(T,'plaster',{color:0xc16c49,roughness:.91}),
    orange:surfaceMaterial(T,'plaster',{color:0xd1935c,roughness:.88}),
    brick:surfaceMaterial(T,'stone',{color:0x714b40,roughness:.91}),
    rose:surfaceMaterial(T,'plaster',{color:0xb5635f,roughness:.87}),
    roseJoint:new T.MeshStandardMaterial({color:0x8f4e4d,roughness:.93}),
    frameRed:surfaceMaterial(T,'plaster',{color:0x9c4b3f,roughness:.88}),
    roof:surfaceMaterial(T,'paving',{color:0x989084,roughness:.94}),
    darkRoof:surfaceMaterial(T,'paving',{color:0x414751,roughness:.92}),
    blue: new T.MeshPhysicalMaterial({color:0x28576c,roughness:.24,metalness:.12,clearcoat:.55}),
    green: new T.MeshPhysicalMaterial({color:0x305c57,roughness:.32,metalness:.06}),
    teal: new T.MeshStandardMaterial({color:0x4fa5a0,roughness:.38,metalness:.16}),
    xueziRed: surfaceMaterial(T,'stone',{color:0x8e4238,roughness:.88}),
    xueziCream: surfaceMaterial(T,'plaster',{color:0xf0e6d2,roughness:.82}),
    d6Yellow: surfaceMaterial(T,'plaster',{color:0xe5c994,roughness:.86}),
    d6Stone: surfaceMaterial(T,'stone',{color:0x9a7b6b,roughness:.89}),
    d6Dark: new T.MeshStandardMaterial({color:0x34373a,roughness:.68}),
    hedge: new T.MeshStandardMaterial({color:0x3b5f30,roughness:.92}),
    cypress: new T.MeshStandardMaterial({color:0x254224,roughness:.9}),
    booth: surfaceMaterial(T,'plaster',{color:0xded4b8,roughness:.82}),
    metal: new T.MeshStandardMaterial({color:0x727980,roughness:.6,metalness:.35}),
    graphite: new T.MeshStandardMaterial({color:0x41494d,roughness:.73}),
    slate: surfaceMaterial(T,'stone',{color:0x68747b,roughness:.84}),
    rust: surfaceMaterial(T,'plaster',{color:0xa64834,roughness:.86}),
  };
  for(const glass of [materials.blue,materials.green]){
    glass.userData.nightWindow=true;
    glass.userData.nightBrightness=.27;
  }
  const roofGlass=materials.blue.clone();
  roofGlass.userData={nightWindow:true,nightBrightness:.57,nightColor:0x3988e5};
  const roofLamps=[0x3e6cd3,0x429caa,0x5aa986].map(color=>{
    const lamp=new T.MeshStandardMaterial({color,roughness:.52});
    lamp.userData={nightOutline:true,nightColor:color,nightPower:2.2};
    return lamp;
  });

  return function build(entry,ground) {
    const {id,x,z,spec}=entry;
    const {yaw,w,d}=spec;
    const buckets=new Map();
    const worldPoint=(u,v)=>sitePoint(x,z,yaw,u,v);
    function emit(geometry,material) {
      if(!buckets.has(material))buckets.set(material,[]);
      const part=geometry.index?geometry.toNonIndexed():geometry;
      if(part!==geometry)geometry.dispose();
      buckets.get(material).push(part);
    }
    function bounds(u,y,v,a,h,b,angle=0) {
      const p=worldPoint(u,v),heading=yaw+angle;
      addCollider(p.x,ground+y,p.z,a,h,b,heading);
      entry.faces.push({x:p.x,z:p.z,w:a,d:b,yaw:heading,top:ground+y+h});
    }
    function box(u,y,v,a,h,b,mat=materials.ivory,solid=false,angle=0) {
      const geo=new T.BoxGeometry(a,h,b);geo.rotateY(angle);geo.translate(u,y+h/2,v);
      emit(geo,mat);
      if(solid)bounds(u,y,v,a,h,b,angle);
      entry.top=Math.max(entry.top,ground+y+h);
    }
    function drum(u,y,v,rx,rz,h,mat,top=1,open=false) {
      const geo=new T.CylinderGeometry(top,1,h,80,1,open);
      geo.scale(rx,1,rz);geo.translate(u,y+h/2,v);emit(geo,mat);
      entry.top=Math.max(entry.top,ground+y+h);
    }
    function dome(u,y,v,r,h,mat) {
      const geo=new T.SphereGeometry(1,32,12,0,Math.PI*2,0,Math.PI/2);
      geo.scale(r,h,r);geo.translate(u,y,v);emit(geo,mat);
      entry.top=Math.max(entry.top,ground+y+h);
    }
    function panel(u,y,v,width,h,glass=materials.blue,angle=0,divisions=1) {
      box(u,y-.06,v,width+.12,h+.12,.14,materials.gray,false,angle);
      box(u+Math.sin(angle)*.085,y,v+Math.cos(angle)*.085,width,h,.035,glass,false,angle);
      for(let i=1;i<divisions;i++){
        const shift=(i/divisions-.5)*width;
        box(u+Math.cos(angle)*shift+Math.sin(angle)*.12,y,v-Math.sin(angle)*shift+Math.cos(angle)*.12,.065,h,.06,materials.ivory,false,angle);
      }
    }
    function arch(u,y,v,width,h,mat=materials.blue,angle=0) {
      const radius=width/2;
      const s=new T.Shape();
      s.moveTo(-radius,0);s.lineTo(radius,0);s.lineTo(radius,h-radius);
      s.absarc(0,h-radius,radius,0,Math.PI,false);s.closePath();
      const geo=new T.ShapeGeometry(s,16);geo.rotateY(angle);geo.translate(u,y,v);emit(geo,mat);
      box(u,y-.12,v,width+.24,.12,.17,materials.ivory,false,angle);
    }
    function mass(u,v,a,b,h,wall,{base=materials.gray,rows=4,front=true,columns=Math.max(3,Math.round(a/2.65)),arches=false,stripes=false,glass=materials.blue,angle=0}={}) {
      const put=(du,y,dv,w,hh,d,mat,solid=false)=>{
        const p=sitePoint(u,v,angle,du,dv);
        box(p.x,y,p.z,w,hh,d,mat,solid,angle);
      };
      const face=(du,y,dv,w,hh,turn,arched=false)=>{
        const p=sitePoint(u,v,angle,du,dv);
        if(arched)arch(p.x,y,p.z,w,hh,glass,angle+turn);
        else panel(p.x,y,p.z,w,hh,glass,angle+turn);
      };
      put(0,0,0,a,h,b,wall,true);
      put(0,0,0,a+.13,.65,b+.13,base);
      put(0,h-.24,0,a+.35,.35,b+.35,materials.ivory);
      put(0,h+.12,0,a-.35,.09,b-.35,materials.roof);
      const pitch=(h-.85)/rows;
      for(let row=0;row<rows;row++){
        const y=.75+row*pitch;
        if(stripes&&row)put(0,y-.19,0,a+.1,.13,b+.1,materials.ivory);
        for(let i=0;i<columns;i++){
          const du=((i+.5)/columns-.5)*a*.91;
          if(front){
            const arched=arches&&row===rows-1;
            face(du,y,b/2+(arched?.085:.04),a*.55/columns,pitch*(arched?.73:.65),0,arched);
          }
          face(du,y,-b/2-.04,a*.53/columns,pitch*.62,Math.PI);
        }
        const sideColumns=Math.max(2,Math.round(b/3.4));
        for(const side of [-1,1])for(let i=0;i<sideColumns;i++){
          face(side*(a/2+.04),y,((i+.5)/sideColumns-.5)*b*.9,b*.54/sideColumns,pitch*.63,side*Math.PI/2);
        }
      }
    }
    function stairs(u,v,width,run,rise,count,material=materials.gray,base=0) {
      for(let i=0;i<count;i++){
        const depth=run*(count-i)/count;
        box(u,0,v+depth/2,width,base+rise*(i+1)/count,depth,material);
      }
    }
    function pediment(u,y,v,width,rise) {
      const geo=new T.ExtrudeGeometry(new T.Shape([
        new T.Vector2(-width/2,0),new T.Vector2(width/2,0),new T.Vector2(0,rise)
      ]),{depth:.45,bevelEnabled:false});
      geo.translate(u,y,v);emit(geo,materials.ivory);
      entry.top=Math.max(entry.top,ground+y+rise);
    }
    function lettering(text,u,y,v,width,h,color='#b29552',vertical=false,angle=0) {
      const canvas=document.createElement('canvas');
      canvas.width=vertical?96:768;canvas.height=vertical?[...text].length*96:144;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`700 ${vertical?67:110}px "Microsoft YaHei",sans-serif`;
      if(vertical){
        [...text].forEach((char,i)=>ctx.fillText(char,48,48+i*96));
      } else {
        ctx.fillText(text,384,75,734);
      }
      const texture=new T.CanvasTexture(canvas);
      texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
      const geo=new T.PlaneGeometry(width,h);geo.rotateY(angle).translate(u,y,v);
      emit(geo,new T.MeshStandardMaterial({map:texture,alphaTest:.25,roughness:.86}));
    }
    function porch(u,v,width,h,mat=materials.ivory) {
      box(u,h,v+.66,width,.35,2.7,mat);
      for(const s of [-1,1])drum(u+s*width*.39,.15,v+1.48,.3,.3,h-.15,mat);
      panel(u,.3,v+.04,width*.64,h-.48,materials.green,0,4);
      stairs(u,v+1.7,width*1.14,1.45,.35,3);
    }
    function curvedFace(point,start,end,bottom,top,material,segments) {
      const vertices=[],indices=[];
      for(let i=0;i<=segments;i++){
        const t=start+(end-start)*i/segments;
        for(const y of [bottom,top]){
          const [x,z]=point(t,y);
          vertices.push(x,y,z);
        }
        const k=i*2;
        if(i<segments)indices.push(k,k+2,k+1,k+1,k+2,k+3);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geo.setIndex(indices);geo.computeVertexNormals();
      // Keep UVs on this strip so textured stone and plaster match the rest of the kit.
      const uv=Array.from({length:segments+1},(_,i)=>[i/segments,0,i/segments,1]).flat();
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      emit(geo,material);
    }
    function beamBetween(a,b,width,mat) {
      const vector=b.clone().sub(a);
      const mid=a.clone().addScaledVector(vector,.5);
      const geo=new T.BoxGeometry(width,vector.length(),width);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize()));
      geo.translate(mid.x,mid.y,mid.z);emit(geo,mat);
    }
    function tower(fourteen) {
      const width=w*.95,depth=d*.91,podium=fourteen?4.6:2.25;
      const wall=fourteen?M.ivory:M.cream;
      const height=spec.floors*2.5, pitch=(height-podium-.4)/(spec.floors-(fourteen?2:1));
      box(0,0,0,w*.99,podium,d*.99,fourteen?M.gray:wall,true);
      box(0,podium,0,width,height-podium,depth,fourteen?M.gray:wall,true);
      for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
        const cross=Math.abs(Math.sin(angle))>.5;
        const span=cross?depth:width,face=(cross?width:depth)/2;
        const bays=cross?5:12, spacing=span/bays;
        const c=Math.cos(angle),s=Math.sin(angle);
        const pos=(u,v)=>[c*u+s*v,-s*u+c*v];
        for(let i=0;i<bays;i++){
          const u=(i+.5-bays/2)*spacing;
          const [ux,uz]=pos(u,face+.075);
          for(let y=podium+.27;y+pitch*.78<height;y+=pitch)panel(ux,y,uz,spacing*.51,pitch*.72,M.blue,angle);
          const [vx,vz]=pos(u-spacing/2,face+.08);
          box(vx,podium,vz,fourteen?.16:.24,height-podium,.37,wall,false,angle);
        }
        const [ux,uz]=pos(span/2,face+.08);
        box(ux,podium,uz,.24,height-podium,.37,wall,false,angle);
      }
      box(0,height-.15,0,width+.18,.31,depth+.18,wall);
      if(fourteen){
        box(0,.04,0,w*1.05,1.12,d*1.16,M.ivory);
        stairs(0,d*.52,w*.42,2.2,1.12,6);
        for(const s of [-1,1]){
          box(s*width*.485,height,0,.28,.91,depth,M.ivory);
          box(0,height,s*depth*.485,width,.91,.28,M.ivory);
        }
      }
      panel(0,.34,d*.496,w*.19,fourteen?2.3:1.75,M.blue,0,4);
    }

    const M=materials;
    switch(id){
      case 'library': {
        const rx=w*.49,rz=d*.46;
        const sill=4.98,lintel=7.97,roofDeck=13.8,mouth=Math.PI/7;
        const stone=M.ivory,entryZ=rz*.69,platform=3.54;
        const stoneFace=(angle,y)=>{
          const scale=.91+.09*(y-sill)/(roofDeck-sill);
          return [Math.sin(angle)*rx*scale,Math.cos(angle)*rz*scale];
        };
        drum(0,0,0,rx*.75,rz*.65,sill,M.graphite);
        curvedFace(stoneFace,mouth,Math.PI*2-mouth,sill,lintel,stone,152);
        curvedFace(stoneFace,0,Math.PI*2,lintel,roofDeck+.22,stone,176);
        const [halfMouth,frontEdge]=stoneFace(mouth,lintel);
        const lobbyW=2*halfMouth;
        for(const side of [-1,1]){
          box(side*halfMouth,platform,((frontEdge+entryZ)/2),.36,lintel-platform,frontEdge-entryZ,M.slate);
        }
        const soffit=new T.Shape([
          new T.Vector2(-halfMouth,entryZ),new T.Vector2(halfMouth,entryZ),
          ...Array.from({length:25},(_,i)=>new T.Vector2(...stoneFace(mouth-i*mouth/12,lintel))),
        ]);
        emit(new T.ShapeGeometry(soffit).rotateX(Math.PI/2).translate(0,lintel+.01,0),M.graphite);
        box(0,0,entryZ+1.75,lobbyW+3,platform,3.8,M.slate);
        box(0,platform,entryZ-.11,lobbyW+.13,lintel-platform,.62,M.graphite,true);
        panel(0,platform+.07,entryZ+.23,lobbyW-.56,lintel-platform-.28,M.blue,0,12);
        for(const y of [1.85,2.8,3.68]){
          box(0,platform+y,entryZ+.365,lobbyW-.52,.055,.10,M.graphite);
        }
        box(0,platform+.055,entryZ+.395,lobbyW*.36,2.18,.08,M.graphite);
        panel(0,platform+.09,entryZ+.46,lobbyW*.34,1.99,M.blue,0,4);
        box(0,platform+2.42,entryZ+.49,lobbyW*.39,.91,.28,stone);
        lettering('图 书 馆',0,platform+2.87,entryZ+.642,lobbyW*.34,.64,'#a78447');
        for(const side of [-1,1]){
          drum(side*lobbyW*.208,platform,entryZ+1.44,.23,.23,lintel-platform,stone);
          for(const angle of [mouth+.23,mouth+.56,mouth+.90]){
            const [u,v]=stoneFace(angle,sill);
            drum(side*u*.935,0,v*.935,.29,.29,sill,stone);
          }
        }
        const stepTop=entryZ+3.62,stepRun=10.85,stepWidth=w*.61,steps=21;
        const stepBase=1.31,stepRise=platform-stepBase;
        stairs(0,stepTop,stepWidth,stepRun,stepRise,steps,M.slate,stepBase);
        for(const side of [-1,1]){
          for(let i=0;i<steps;i++){
            const depth=stepRun*(steps-i)/steps;
            box(side*(stepWidth/2+.24),0,stepTop+depth/2,.48,stepBase+(i+1)*stepRise/steps+.64,depth,stone);
          }
          for(const lane of [.245,.46]){
            const u=side*stepWidth*lane;
            const posts=Array.from({length:6},(_,i)=>{
              const t=(1+i*3.7)/steps;
              const y=stepBase+(1-t)*stepRise;
              const v=stepTop+t*stepRun;
              box(u,y,v,.064,.87,.064,M.metal);
              return new T.Vector3(u,y+.87,v);
            });
            beamBetween(posts[0],posts.at(-1),.068,M.metal);
          }
        }

        const deck=new T.Shape();
        deck.absellipse(0,0,rx,rz*1.012,0,Math.PI*2,false);
        for(const side of [-1,1]){
          const opening=new T.Path();
          opening.absellipse(side*rx*.49,-side*rz*.16,rx*.151,rz*.186,0,Math.PI*2,true);
          deck.holes.push(opening);
          drum(side*rx*.49,roofDeck-1.15,side*rz*.16,rx*.149,rz*.184,.16,M.darkRoof);
          drum(side*rx*.49,roofDeck-1.05,side*rz*.16,rx*.151,rz*.186,1.62,M.cream,1,true);
        }
        const deckGeo=new T.ShapeGeometry(deck,60).rotateX(-Math.PI/2).translate(0,roofDeck+.08,0);
        emit(deckGeo,M.roof);
        const eyeRadius=rx*.27,roofY=roofDeck+.10;
        drum(0,roofY,0,eyeRadius+.13,eyeRadius+.13,.13,M.ivory);
        dome(0,roofY+.12,0,eyeRadius,1.34,roofGlass);
        for(let i=0;i<20;i++){
          const angle=i*Math.PI/10;
          for(let j=0;j<6;j++){
            const point=t=>new T.Vector3(Math.sin(angle)*eyeRadius*Math.cos(t),roofY+.145+1.34*Math.sin(t),Math.cos(angle)*eyeRadius*Math.cos(t));
            beamBetween(point(j*Math.PI/12),point((j+1)*Math.PI/12),.058,M.ivory);
          }
        }
        box(eyeRadius*.94,roofY+.025,eyeRadius*.75,eyeRadius*.91,.12,.83,roofGlass,false,-.65);
        for(const side of [-1,1]){
          const screen=(a)=>[Math.sin(a)*rx*.94,Math.cos(a)*rz*.91];
          const start=side<0?-.71:.043,end=side<0?-.043:.71;
          curvedFace(screen,start,end,roofY+.23,roofY+1.34,roofGlass,22);
          for(let i=0;i<=11;i++){
            const a=start+(end-start)*i/11,[u,v]=screen(a);
            box(u,roofY+.22,v,.075,1.15,.082,M.graphite);
          }
        }
        for(let i=0;i<3;i++){
          const a=i*Math.PI*2/3,b=(i+1)*Math.PI*2/3;
          const curve=new T.CatmullRomCurve3(Array.from({length:41},(_,j)=>{
            const t=a+(b-a)*j/40;
            return new T.Vector3(Math.sin(t)*rx*.921,14.12,Math.cos(t)*rz*.926);
          }));
          emit(new T.TubeGeometry(curve,60,.052,5,false),roofLamps[i]);
        }
        const bays=84,pitch=Math.PI*2/bays;
        for(let row=0;row<6;row++)for(let i=0;i<bays;i++){
          const a=(i+.5)*pitch,y=5.83+row*1.37;
          if(row<2&&(a<mouth+pitch*.45||a>2*Math.PI-mouth-pitch*.45))continue;
          const pane=(t,h)=>{
            const [u,v]=stoneFace(t,h);
            return [u+Math.sin(t)*.028,v+Math.cos(t)*.028];
          };
          curvedFace(pane,a-pitch*.34,a+pitch*.34,y-.46,y+.46,M.graphite,2);
          curvedFace((t,h)=>{
            const [u,v]=pane(t,h);
            return [u+Math.sin(t)*.014,v+Math.cos(t)*.014];
          },a-pitch*.303,a+pitch*.303,y-.405,y+.405,M.blue,2);
        }
        for(let j=-4;j<=4;j++){
          const vz=j*rz*.65/4.5,half=rx*.75*Math.sqrt(1-(vz/(rz*.65))**2);
          bounds(0,0,vz,2*half,sill,rz*.65/4.5);
        }
        break;
      }
      case 'research1':
      case 'research2':
        buildResearchBuilding(id,{T,emit,box,drum,panel,arch,curvedFace,bounds,M,w,d});
        break;
      case 'wanghai': {
        for(const side of [-1,1]){
          mass(0,side*d*.36,w,d*.28,12.4,M.ivory,{rows:4,columns:9});
          mass(side*w*.39,0,w*.22,d*.48,12.4,M.ivory,{rows:4,columns:3});
        }
        box(0,10.25,0,w*.48,.35,d*.43,M.teal);
        for(let i=-3;i<=3;i++)box(i*w*.062,10.605,0,.07,.065,d*.43,M.ivory);
        break;
      }
      case 'gong': {
        const face=d*.29;
        mass(0,-d*.18,w*.31,d*.62,10.6,M.ivory,{rows:3,front:false});
        for(const s of [-1,1]){
          mass(s*w*.27,d*.12,w*.42,d*.34,9.6,M.ivory,{rows:3,glass:M.green,arches:true,angle:-s*.48});
          drum(s*w*.19,10.1,face-.8,.87,.87,1.35,M.ivory);
          dome(s*w*.19,11.45,face-.8,.94,1.07,M.red);
        }
        box(0,0,face,w*.3,11.35,3.9,M.ivory,true);
        for(let i=-1;i<=1;i++)panel(i*w*.083,5.15,face+2.03,w*.071,3.3,M.green);
        porch(0,face+2,w*.31,4.25);
        for(const u of [-.108,-.036,.036,.108])drum(u*w,4.59,face+2.26,.18,.18,5.81,M.ivory);
        box(0,4.58,face+2.32,w*.26,.16,1.1,M.ivory);
        box(0,5.27,face+2.9,w*.26,.1,.17,M.ivory);
        for(let i=-6;i<=6;i++)drum(i*w*.019,4.74,face+2.9,.052,.052,.53,M.ivory);
        pediment(0,10.9,face+1.85,w*.36,1.1);
        drum(0,11.6,face-1,2.0,2.0,1.55,M.ivory);
        dome(0,13.14,face-1,2.1,2.2,M.red);
        drum(0,15.32,face-1,.09,.09,.9,M.gray);
        break;
      }
      case 'ning': {
        // Roof bars are in the satellite axes. The door and canopy below use
        // the east-facing façade coordinates (local +Z is toward 学子路).
        const bar=(x,z,width,depth,h,options)=>mass(-z,x,width,depth,h,M.ivory,{...options,angle:-Math.PI/2});
        bar(-3.8,1.7,36.4,8.6,12.7,{rows:4,columns:12});
        bar(-4.25,20.1,40.3,8.3,12.5,{rows:4,columns:13,front:false});
        for(const y of [1.58,3.85,6.14,8.41,10.68]){
          for(const v of [-14.45,5.78])panel(-24.26,y,v,18.5,1.15,M.blue,-Math.PI/2,13);
        }
        bar(-11,10.8,6.4,11.3,12.7,{rows:4,columns:3});
        bar(12.35,10.8,3.5,11.3,12.7,{rows:4,columns:2});
        bar(-13.15,-13.7,8.7,10.3,11.25,{rows:4,columns:4});
        bar(.15,-17.75,21.8,11,9.6,{rows:3,columns:8});
        bar(-4.3,-12.75,11.1,6.05,9.58,{rows:3,columns:4});
        bar(-8.15,-7.4,5.9,7.1,6.55,{rows:2,columns:3});
        const eyeX=16.1,eyeZ=4.15,r=5.05;
        drum(eyeX,9.66,eyeZ,r+.25,r+.25,.37,M.ivory);
        drum(eyeX,10.03,eyeZ,r,r,1.45,M.blue);
        drum(eyeX,11.48,eyeZ,r+.17,r+.17,.22,M.ivory);
        drum(eyeX,11.70,eyeZ,r-.22,r-.22,.10,M.roof);
        drum(eyeX,11.69,eyeZ,r+.04,r+.04,.27,M.gray,1,true);
        for(let i=0;i<30;i++){
          const a=i*Math.PI/15;
          box(eyeX+Math.sin(a)*(r+.01),10.15,eyeZ+Math.cos(a)*(r+.01),.075,1.25,.09,M.metal,false,a);
        }

        const atrium=-11.2,outer=23.35,back=14.55,canopyY=11.8,canopyH=.74;
        const hoodWidth=11.4,eye=2.02,eyeV=20.1;
        const hood=new T.Shape([
          new T.Vector2(atrium-hoodWidth/2,-outer),new T.Vector2(atrium+hoodWidth/2,-outer),
          new T.Vector2(atrium+hoodWidth/2,-back),new T.Vector2(atrium-hoodWidth/2,-back),
        ]);
        const aperture=new T.Path();
        aperture.absarc(atrium,-eyeV,eye,0,Math.PI*2,true);
        hood.holes.push(aperture);
        emit(new T.ExtrudeGeometry(hood,{depth:canopyH,bevelEnabled:false,curveSegments:28})
          .rotateX(-Math.PI/2).translate(0,canopyY,0),M.ivory);
        const rim=new T.RingGeometry(eye,eye+.15,64).rotateX(Math.PI/2);
        emit(rim.translate(atrium,canopyY-.012,eyeV),M.graphite);
        // Soffit panels stop either side of the open circular cut-out.
        for(const u of [-4.4,-3.2,-1.2,0,1.2,3.2,4.4]){
          const cut=Math.abs(u)<eye?Math.sqrt(eye*eye-u*u)+.14:0;
          const ranges=cut?[[back,eyeV-cut],[eyeV+cut,outer]]:[[back,outer]];
          for(const [from,to] of ranges)box(atrium+u,canopyY-.025,(to+from)/2,.19,.024,to-from,M.gray);
        }
        for(const u of [-21.5,-18.1,-6.1,1.9]){
          box(u,0,21.75,.55,3.16,.55,M.slate,true);
        }
        const faceHeight=canopyY+canopyH;
        // The two white end frames stand clear of the glass. The south wing
        // carries the opening on its end and the small slots along the atrium.
        for(const [u,width] of [[-20.85,7.9],[-1.76,7.48]]){
          const inner=width*.62,side=(width-inner)*.5;
          box(u,3.05,18.62,width,faceHeight-3.05,5.62,M.ivory,true);
          box(u,3.05,22.47,width,.82,2.16,M.ivory);
          box(u,9.48,22.47,width,faceHeight-9.48,2.16,M.ivory);
          for(const s of [-1,1])box(u+s*(inner+side)/2,3.87,22.47,side,5.61,2.16,M.ivory);
          panel(u,4.13,21.48,inner-.21,5.13,M.blue,0,4);
          for(let y=4.8;y<9.26;y+=.95)box(u,y,21.61,inner-.19,.05,.085,M.metal);
          for(let y=4.31;y<5.35;y+=.22)box(u,y,23.45,inner,.043,.05,M.metal);
        }
        box(-16.9,3.05,18.38,.33,canopyY-3.05,8.47,M.ivory);
        for(let i=0;i<7;i++)for(const row of [0,1]){
          panel(-16.72,4.35+row*2.5,15+i*.93,.27,1.7,M.graphite,Math.PI/2);
        }
        box(atrium,0,19.3,11.15,2.74,8.7,M.slate);
        stairs(atrium,23.64,10.6,1.02,.71,5,M.slate,2.03);
        box(-10.6,.08,1.4,10.7,.14,20.8,M.gray);
        bounds(atrium,canopyY,18.95,hoodWidth,canopyH,outer-back);
        break;
      }
      case 'zhi': {
        const front=d/2,base=1.1,h=10.4;
        box(0,base,0,w,h-base,d,M.graphite,true);
        panel(0,base+.06,front+.025,w-.24,h-base-.25,M.blue,0,12);
        for(let y=2.7;y<h-.3;y+=1.45)box(0,y,front+.17,w-.18,.063,.07,M.metal);
        for(let i=-4;i<=4;i++){
          box(i*.91,base,front+.165,.068,h-base-.16,.08,M.metal);
        }
        box(0,base,front+.205,3.05,2.23,.095,M.graphite);
        panel(0,base+.08,front+.29,2.82,2.04,M.blue,0,4);
        break;
      }
      case 'incubator': {
        const h=18.9;
        mass(0,-d*.285,w*.98,d*.32,h,M.cream,{rows:6,columns:10,stripes:true});
        mass(-w*.32,0,w*.28,d*.46,3.9,M.cream,{rows:1,columns:4});
        mass(-1.4,d*.38,w*1.02,d*.31,h-.55,M.cream,{rows:6,columns:10,stripes:true});
        break;
      }
      case 'activity': {
        const front=d*.496,wingW=w*.251,wingD=d*.973,h=10.55;
        const back=-d*.445,courtTop=2.38;
        mass(0,back,w*.98,d*.10,h+.33,M.rust,{rows:3,columns:9});
        for(const side of [-1,1]){
          const u=side*w*.367,v=front-wingD/2,inner=u-side*wingW/2;
          mass(u,v,wingW,wingD,h,M.cream,{rows:3,columns:3,base:M.rust,front:false});
          box(u,9.13,v,wingW+.20,1.55,wingD+.12,M.rust);
          for(let i=0;i<=10;i++){
            const along=front-.15-i*(wingD-.62)/10;
            box(inner-side*.11,1.54,along,.32,8.64,.37,M.rust);
          }
          box(u,1.48,front+.055,wingW+.09,.43,.14,M.rust);
          for(let row=0;row<3;row++){
            for(const offset of [-.25,0,.25]){
              panel(u+offset*wingW,1.95+row*2.54,front+.136,1.24,1.69,M.blue,0,2);
            }
          }
        }
        const rx=5.65,rz=6.6,center=-3.8,curveEnd=Math.PI/2;
        const arc=(padding=0)=>(a)=>[Math.sin(a)*(rx+padding),center+Math.cos(a)*(rz+padding)];
        const lobby=(padding)=>{
          const points=Array.from({length:33},(_,i)=>new T.Vector2(...arc(padding)(-curveEnd+i*Math.PI/32)));
          points.push(new T.Vector2(rx+padding,-9.45),new T.Vector2(-rx-padding,-9.45));
          return new T.Shape(points.map(({x,y})=>new T.Vector2(x,-y)));
        };
        const slab=(y,thickness,padding,material)=>{
          const geo=new T.ExtrudeGeometry(lobby(padding),{depth:thickness,bevelEnabled:false});
          emit(geo.rotateX(-Math.PI/2).translate(0,y,0),material);
        };
        curvedFace(arc(),-curveEnd,curveEnd,courtTop,courtTop+2.94,M.blue,48);
        for(let i=0;i<=22;i++){
          const a=-curveEnd+i*Math.PI/22;
          const [u,v]=arc(.046)(a);
          box(u,courtTop,v,.083,2.94,.083,M.graphite);
        }
        for(const y of [courtTop+.98,courtTop+2.18]){
          curvedFace(arc(.042),-curveEnd,curveEnd,y,y+.069,M.graphite,48);
        }
        for(const s of [-1,1])box(s*rx,courtTop,-6.63,.21,5.23,5.66,M.cream);
        slab(courtTop+2.93,.31,.42,M.ivory);
        for(let i=0;i<7;i++){
          const y=5.66+i*.286,pad=.21-i*.011;
          curvedFace(arc(pad),-curveEnd,curveEnd,y,y+.165,M.rust,48);
          for(const side of [-1,1])box(side*(rx+pad),y,-6.63,.17,.165,5.66,M.rust);
        }
        for(let i=0;i<=12;i++){
          const a=-curveEnd+i*Math.PI/12,[u,v]=arc(-.05)(a);
          box(u,5.64,v,.16,2.2,.19,M.frameRed);
        }
        slab(7.7,.19,.21,M.rust);
        slab(7.89,.12,-.03,M.roof);
        bounds(0,courtTop,-3.9,2*rx,5.5,10.9);
        box(0,0,center+4,13.45,courtTop,10.52,M.slate);
        const stepZ=center+9.2;
        stairs(0,stepZ,13.45,3.56,courtTop-1.69,7,M.slate,1.69);
        for(const side of [-1,1]){
          box(side*5.63,courtTop,4.28,1.54,.16,1.42,M.ivory);
          dome(side*5.63,courtTop+.18,4.28,.68,1.0,M.hedge);
        }
        for(const [label,a] of [['wowo',-.47],['coffee',.44]]){
          const [u,v]=arc(.28)(a),heading=Math.atan2(Math.sin(a)/rx,Math.cos(a)/rz);
          lettering(label,u,5.91,v,3.25,.74,'#dfded3',false,heading);
        }
        emit(new T.RingGeometry(.37,.41,36).translate(0,5.94,center+rz+.265),M.ivory);
        const pillar=w*.233,towerTop=11.65;
        box(pillar,0,front-.64,1.44,towerTop,1.58,M.rust,true);
        box(pillar,3.92,front+.157,1.02,5.64,.095,M.cream);
        lettering('大学生活动中心',pillar,6.74,front+.218,.87,5.26,'#34302a',true);
        box(0,8.75,front-.50,w*.558,1.65,1.10,M.rust);
        box(-w*.228,0,front-.50,1.18,8.80,1.09,M.rust,true);
        break;
      }
      case 'gym': {
        const roofSheet=new T.MeshStandardMaterial({color:0x91aebc,roughness:.75,metalness:.09});
        mass(-w*.255,-d*.02,w*.485,d*.862,10.2,M.rose,{rows:3,columns:9});
        mass(w*.248,-d*.02,w*.467,d*.875,10.35,M.rose,{rows:3,columns:8,front:false});
        box(-w*.255,10.365,-d*.02,w*.476,.16,d*.85,roofSheet);
        box(w*.248,10.515,-d*.02,w*.458,.16,d*.86,roofSheet);
        for(const u of [-w*.255,w*.248]){
          for(const v of [-d*.234,0,d*.218])box(u,u<0?10.53:10.68,v,w*.45,.028,.12,M.metal);
        }
        const headerX=w*.185,headerWidth=w*.63,trimZ=d*.487;
        box(headerX,10.46,d*.414,headerWidth,2.15,2.89,M.rose);
        for(let i=1;i<18;i++)box(headerX+(i/18-.5)*headerWidth,10.47,trimZ,.031,2.13,.033,M.roseJoint);
        for(let i=1;i<4;i++)box(headerX,10.46+i*.535,trimZ,headerWidth,.033,.031,M.roseJoint);
        for(let i=0;i<8;i++)for(let row=0;row<3;row++){
          panel(w*.152+i*w*.043,1.11+row*2.91,d*.433,.61,2.39,M.blue);
        }
        box(-w*.005,.05,d*.346,w*.227,10.41,1.1,M.ivory,true);
        panel(-w*.005,.35,d*.346+.59,w*.185,3.7,M.blue,0,5);
        panel(-w*.005,4.66,d*.346+.59,w*.185,4.84,M.blue,0,3);
        box(w*.115,.08,d*.496,.86,10.44,.38,M.rose);
        lettering('综合球类馆',w*.115,7.06,d*.496+.21,.62,3.53,'#e7dccf',true);
        stairs(-w*.01,d*.39,w*.33,2.7,.55,4);
        break;
      }
      case 'ming': {
        const front=d*.36;
        mass(0,-d*.21,w*.92,d*.32,12.8,M.cream,{rows:4,columns:12,stripes:true});
        mass(0,-d*.38,w*.22,d*.22,13.4,M.cream,{rows:4,columns:3});
        for(const s of [-1,1]){
          mass(s*w*.348,-d*.006,w*.28,d*.77,12.75,M.cream,{rows:4,columns:4,base:M.gray,stripes:true});
          const capX=s*w*.34;
          const curve=new T.CatmullRomCurve3(Array.from({length:19},(_,i)=>{
            const a=Math.PI*i/18;
            return new T.Vector3(capX+2.1*Math.cos(a),12.87+1.23*Math.sin(a),front-.51);
          }));
          emit(new T.TubeGeometry(curve,24,.086,5,false),M.ivory);
          box(capX,12.83,front-.51,.089,1.25,.086,M.ivory);
          for(const px of [.235,.47])box(s*w*px,0,front+.09,.25,12.8,.25,M.ivory);
        }
        drum(0,0,front,3.56,1.9,13.15,M.cream);
        for(let row=0;row<4;row++){
          const y=1.1+row*2.89;
          for(let i=-3;i<=3;i++){
            const a=i*.24;
            panel(Math.sin(a)*3.56,y,front+Math.cos(a)*1.92,.66,1.91,M.blue,a);
          }
          drum(0,y+2.03,front,3.65,1.99,.19,M.ivory);
        }
        drum(0,12.7,front,3.72,2.03,.45,M.ivory);
        drum(0,13.11,front-.27,2.12,1.57,.43,M.cream);
        dome(0,13.54,front-.27,1.62,1.02,M.red);
        drum(0,14.56,front-.27,.055,.055,.62,M.gray);
        panel(0,.18,front+1.97,3.25,2.11,M.blue,0,4);
        box(0,2.5,front+1.88,4.6,.24,.62,M.ivory);
        pediment(0,2.73,front+1.83,4.6,.76);
        stairs(0,front+2,4.8,.62,.32,3);
        break;
      }
      case 'xuezi': {
        const polygon=xueziOutline.map(([px,pz])=>({x:px,z:pz}));
        const local=polygon.map(p=>sitePoint(0,0,-yaw,p.x-x,p.z-z));
        const plan=new T.Shape(local.map(p=>new T.Vector2(p.x,-p.z)));
        const roofY=11.4;
        const shell=new T.ExtrudeGeometry(plan,{depth:roofY,bevelEnabled:false}).rotateX(-Math.PI/2);
        emit(shell,M.ivory);
        emit(new T.ShapeGeometry(plan).rotateX(-Math.PI/2).translate(0,roofY+.025,0),M.roof);
        addOutline(entry,polygon,ground,roofY);
        function roofPart(px,pz,width,depth,h,material) {
          const p=sitePoint(0,0,-yaw,px-x,pz-z);
          box(p.x,roofY,p.z,width,h,depth,material,false,-yaw);
        }
        roofPart(-36.2,-36.6,23.2,4.5,.51,roofGlass);
        for(let i=0;i<27;i++)roofPart(-47.75+i*.889,-36.6,.053,4.62,.54,M.ivory);
        for(const pz of [-38.84,-36.6,-34.36])roofPart(-36.2,pz,23.25,.052,.55,M.ivory);
        for(const [px,pz,width,depth,h] of [[-40,-30,4.5,3.1,.65],[-32,-28,4.8,4.2,.61],[-26,-28.4,4.2,2.9,.54],[-21,-22,2.4,6.5,.77]]) {
          roofPart(px,pz,width,depth,h,M.cream);
          roofPart(px,pz,width*.68,depth*.64,h+.13,M.roof);
        }
        for(let i=0;i<local.length;i++){
          const a=local[i],b=local[(i+1)%local.length];
          const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
          const nx=dz/length,nz=-dx/length,angle=Math.atan2(nx,nz);
          const u=(a.x+b.x)/2,v=(a.z+b.z)/2;
          if(length>2)box(u+nx*.022,roofY-.26,v+nz*.022,length,.29,.19,M.cream,false,angle);
          const bays=Math.max(1,Math.floor(length/2.45));
          if(i===8||i===11){
            panel(u+nx*.065,.28,v+nz*.065,length*.88,9.4,M.blue,angle,Math.ceil(length/.7));
            for(const y of [2.6,4.55,6.85,9.55])box(u+nx*.185,y,v+nz*.185,length*.885,.13,.18,M.metal,false,angle);
            box(u+nx*.52,3.0,v+nz*.52,length*.82,.11,.78,roofGlass,false,angle);
            box(u+nx*.08,5.25,v+nz*.08,length*.86,.92,.16,M.gray,false,angle);
            lettering('学子餐厅',u+nx*.19,5.71,v+nz*.19,length*.71,.78,'#d9bc80',false,angle);
            continue;
          }
          for(let j=0;j<bays;j++){
            const t=(j+.5)/bays;
            for(const y of [1.05,3.65,6.14,8.57])
              panel(a.x+t*dx+nx*.025,y,a.z+t*dz+nz*.025,length/bays*.66,1.40,M.blue,angle,2);
          }
        }
        break;
      }
      case 'xueziService': {
        for(const [u,v,a,b] of spec.wings){
          box(u,0,v,a,2.7,b,M.cream,true);
          box(u,2.65,v,a+.1,.32,b+.1,M.terra);
          for(let c=0;c<Math.floor(a);c++)panel(u-a/2+.65+c,.75,v+b/2+.03,.54,1.18,M.blue);
        }
        break;
      }
      case 'd6A': {
        mass(0,0,w,d,15.2,M.d6Yellow,{rows:6,columns:23,stripes:true,base:M.d6Stone});
        const leg=sitePoint(0,0,-yaw,-45.1-x,-5.4-z);
        mass(leg.x,leg.z,5.9,12.0,14.8,M.d6Yellow,{rows:6,columns:3,stripes:true,base:M.d6Stone,angle:-yaw-.06});
        const rotunda=sitePoint(0,0,-yaw,-43.5-x,-11.6-z);
        drum(rotunda.x,0,rotunda.z,3.1,3.1,15.6,M.cream);
        drum(rotunda.x,15.6,rotunda.z,3.21,3.21,.26,M.darkRoof);
        for(const row of [2.3,4.5,6.75,9,11.25,13.5]){
          drum(rotunda.x,row,rotunda.z,3.13,3.13,.11,M.ivory);
          for(let j=0;j<12;j++){
            const angle=j*Math.PI/6;
            panel(rotunda.x+Math.sin(angle)*3.09,row-.32,rotunda.z+Math.cos(angle)*3.09,.66,1.1,M.blue,angle);
          }
        }
        addOutline(entry,Array.from({length:32},(_,i)=>{
          const a=i*Math.PI/16;return {x:-43.5+Math.cos(a)*3.1,z:-11.6+Math.sin(a)*3.1};
        }),ground,15.6);
        for(const u of [-w*.29,-w*.01,w*.27]){
          for(let y=2.4;y<14;y+=2.3)box(u,y,d/2+.15,2.1,.13,.59,M.ivory);
          panel(u,.45,d/2+.12,1.8,2.05,M.blue,0,3);
        }
        break;
      }
      case 'd6B': {
        mass(0,0,w,d,15.2,M.cream,{rows:6,columns:4,stripes:true,base:M.brick});
        break;
      }
      case 'xueyuan': {
        mass(-10,1.9,19,13.8,8.5,M.cream,{rows:3,columns:8,stripes:true});
        mass(-10,-9,17,8.4,7.4,M.cream,{rows:3,columns:7});
        mass(11.7,-3.5,15.4,18.2,8.1,M.cream,{rows:3,columns:6});
        mass(12.5,-15.9,10.4,7.3,6.7,M.ivory,{rows:2,columns:5});
        const front=8.91;
        panel(-10,.55,front,6.8,4.65,M.blue,0,8);
        box(-10,5.38,front+.33,7.1,.29,.9,M.gray);
        lettering('学苑餐厅',-10,6.03,front+.18,5.15,.8);
        stairs(-10,front+.4,5.1,2.8,.6,8);
        const awning=new T.BoxGeometry(2.1,.15,3.4);
        awning.rotateX(.28).translate(-9.6,2.3,front+1.87);emit(awning,M.teal);
        break;
      }
      case 'historyHall': {
        mass(1,-5.1,10.4,8.5,6.2,M.d6Yellow,{rows:2,arches:true,columns:4,base:M.gray});
        mass(.6,1,7.8,8.3,6.1,M.d6Yellow,{rows:2,arches:true,columns:4});
        mass(1.9,6.6,4.2,6.0,4.45,M.d6Yellow,{rows:2,arches:true,columns:3});
        drum(-2.3,0,1.3,3.0,3.65,4.1,M.d6Yellow);
        drum(-2.3,4.1,1.3,3.14,3.8,.22,M.ivory);
        for(const u of [-1,4.7])box(u,0,8.9,.44,3.65,.47,M.d6Yellow);
        box(1.8,3.6,8.9,6.2,.3,3.4,M.ivory);
        drum(1.9,4.6,6.9,1.64,1.64,1.6,M.d6Yellow);
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          panel(1.9+Math.sin(a)*1.63,4.91,6.9+Math.cos(a)*1.63,.25,1.07,M.blue,a);
        }
        dome(1.9,6.19,6.9,1.64,1.73,M.darkRoof);
        break;
      }
      case 'store': {
        const face=d*.483,h=7.32;
        mass(0,-.17,w*.988,d*.976,h,M.ivory,{rows:2,front:false,glass:M.green});
        box(-.15,h+.06,-3.4,5.25,.47,d*.54,M.gray);
        box(0,6.8,face+.12,w,.19,.42,M.ivory);
        box(0,7.35,face+.13,w*1.016,.23,.5,M.ivory);
        for(const side of [-1,1]){
          const u=side*w*.39,span=w*.225,v=face+.2;
          box(u,0,v,span,8.17,.49,M.ivory,true);
          for(const [y,t] of [[.21,.16],[.66,.13],[6.27,.15],[7.37,.24],[8.13,.23]]){
            box(u,y,v+.24,span+.22,t,.37,M.ivory);
          }
          arch(u,4.45,v+.261,1.94,1.73,M.green);
          panel(u,.78,v+.27,1.96,2.04,M.green,0,3);
        }
        for(const u of [-4.1,-1.42,1.42,4.1]){
          const v=face+.195;
          box(u,.18,v,.61,6.43,.49,M.ivory);
          box(u,.15,v+.13,.84,.36,.65,M.slate);
          for(let i=0;i<6;i++)box(u,.88+i*.69,v+.26,.62,.028,.04,M.gray);
          for(const y of [4.48,5.48,6.56])box(u,y,v+.12,.82,.17,.65,M.ivory);
        }
        for(const u of [-2.76,0,2.76]){
          panel(u,4.3,face+.075,1.97,1.39,M.green,0,3);
          box(u,4.2,face+.21,2.14,.12,.26,M.ivory);
          panel(u,u===0?.53:1.05,face+.078,2.05,u===0?2.65:2.14,M.green,0,3);
        }
        box(0,0,face+.76,4.35,.52,1.19,M.slate);
        stairs(0,face+1.34,4.35,.83,.52,4,M.slate);
        for(const u of [-3.75,-1.5,1.5,3.75])box(u,7.49,face+.049,.054,.58,.06,M.metal);
        lettering('大学生服务区',0,8.10,face+.10,9.09,1.16,'#345e7b');
        entry.top=Math.max(entry.top,ground+8.6);
        break;
      }
      case 'd5A': {
        const v=d*.42,u=-w*.11;
        mass(u,d*.20,w*.77,d*.45,16.6,M.cream,{rows:6,columns:6,arches:true});
        mass(w*.31,-d*.09,w*.41,d*.65,16.6,M.cream,{rows:6,columns:5,angle:.48});
        pediment(u,16.65,v,w*.68,1.02);
        for(let i=0;i<4;i++){
          box(u,3.55+2.72*i,v+.42,w*.41,.26,1.45,M.ivory);
          for(let j=-7;j<=7;j++)box(u+j*w*.027,3.81+2.72*i,v+1.09,.08,.48,.11,M.ivory);
        }
        porch(u,v+.13,w*.48,3.7);
        break;
      }
      case 'd8':
      case 'd9':
      case 'd10':
      case 'd11': {
        for(const s of [-1,1]){
          const u=s*w*.34;
          mass(u,-d*.068,w*.32,d*.86,15.2,M.cream,{rows:6,stripes:true,base:M.brick,columns:4});
          box(u,0,d*.367,w*.325,2.1,.26,M.terra);
          panel(u,.25,d*.38,w*.20,1.78,M.blue,0,4);
          for(let y=2.65;y<15;y+=2.36)panel(u,y,d*.375,w*.23,1.4,M.blue,0,4);
        }
        const arc=d*.27,rx=w*.212,rz=d*.223;
        const connection=new T.Shape();
        connection.absellipse(0,-arc,rx,rz,Math.PI,Math.PI*2,false);
        connection.lineTo(rx,-arc+.58);connection.lineTo(-rx,-arc+.58);connection.closePath();
        emit(new T.ExtrudeGeometry(connection,{depth:6.5,bevelEnabled:false}).rotateX(-Math.PI/2),M.cream);
        bounds(0,0,arc,rx*2,6.5,rz*.89);
        for(let n=0;n<=12;n++){
          const a=(n/12-.5)*Math.PI,du=Math.sin(a)*rx,dv=arc+Math.cos(a)*rz;
          if(n<12)panel(du,.48,dv,.56,5.14,M.blue,a);
          box(du,.1,dv,.13,6.55,.15,M.ivory,false,a);
        }
        break;
      }
      case 'd12': {
        for(const s of [-1,1]){
          mass(0,s*d*.29,w*.91,d*.32,14.9,M.cream,{rows:6,arches:true,base:M.brick,columns:10});
        }
        mass(-w*.35,0,w*.21,d*.31,4.7,M.ivory,{rows:1,columns:3});
        panel(-w*.457,.43,0,d*.285,3.1,M.green,-Math.PI/2,5);
        lettering('竹贤书院',-w*.468,3.93,0,4.25,.53,'#ead6a8',false,-Math.PI/2);
        break;
      }
      case 'd13A':
      case 'd13B':
        tower(false);
        break;
      case 'd14A':
      case 'd14B':
      case 'd14C':
        tower(true);
        break;
      case 'international': {
        const height=14.9;
        mass(-w*.19,-d*.21,w*.57,d*.51,height,M.cream,{rows:5,arches:true,base:M.brick});
        mass(-w*.28,d*.15,w*.38,d*.56,height,M.cream,{rows:5,arches:true,base:M.brick,columns:4});
        mass(w*.234,d*.13,w*.45,d*.63,6.95,M.cream,{rows:2,base:M.brick,columns:4});
        for(const [u,a,roofY,v] of [[-w*.28,w*.38,height,d*.435],[w*.234,w*.45,6.95,d*.45]]){
          pediment(u,roofY+.09,v,a*.93,1.26);
          box(u,.05,v+.04,a*.95,2.52,.16,M.brick);
          porch(u,v+.19,a*.65,2.66);
        }
        break;
      }
      case 'water': {
        const face=d*.265;
        box(w*.11,0,-d*.035,w*.75,7.42,d*.60,M.gray,true);
        box(-w*.36,0,-d*.07,w*.27,5.43,d*.85,M.gray,true);
        box(w*.11,7.35,-d*.035,w*.78,.3,d*.64,M.ivory);
        box(-w*.36,5.33,-d*.07,w*.29,.22,d*.88,M.ivory);
        pediment(w*.11,7.6,face,w*.75,1.48);
        for(const y of [2.91,6.62])box(w*.11,y,face+.07,w*.75,.16,.28,M.ivory);
        const inset=new T.MeshStandardMaterial({color:0xa4a4a2,roughness:.94});
        for(let i=0;i<8;i++){
          const u=(-.218+i*.093)*w;
          box(u,3.52,face+.065,1.52,2.11,.13,M.ivory);
          box(u,3.65,face+.146,1.3,1.83,.03,inset);
          pediment(u,5.68,face+.09,1.62,.29);
        }
        for(const u of [-w*.42,w*.393]){
          box(u,.14,face+.075,1.47,2.62,.13,M.ivory);
          box(u,.19,face+.151,1.25,2.37,.10,M.brick);
        }
        panel(-w*.36,3.76,d*.356,w*.175,1.0,M.blue,0,3);
        break;
      }
    }
    if(!buckets.size)throw new Error(`Missing building geometry for ${id}`);
    for(const [material,parts] of buckets){
      const merged=mergeGeometries(parts);
      merged.rotateY(yaw);
      registerMesh(mesh(merged,material,x,ground,z),entry);
      for(const part of parts)part.dispose();
    }
  };
}
