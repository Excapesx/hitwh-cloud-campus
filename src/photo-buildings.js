import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surfaceMaterial } from './realism.js';
import { sitePoint } from './footprint.js';
import { xueziOutline } from './campus-plan.js';

// Site rotation and dimensions are defined in campus-plan.js. Photo proportions
// supply the façade details within those footprints.
export const photoBuildings = {
  library: { detail:'外倾椭圆窗墙、宽台阶、屋顶放射状玻璃天窗和蓝绿檐口灯' },
  research1: { detail:'浅色中央穹顶、环窗鼓座、立柱与两翼顶层拱窗' },
  gong: { detail:'红色圆顶与小塔、三角山花、绿色玻璃和柱廊阳台' },
  ning: { detail:'门式外框、蓝色采光顶、内院及内退玻璃幕墙' },
  zhi: { detail:'宁学楼下的暖红色外挑体量和玻璃入口' },
  incubator: { detail:'浅黄色多翼立面、白色竖饰与山花、灰石拱券基座' },
  activity: { detail:'红褐色大门框、外侧斜墙和内院弧形玻璃门厅' },
  gym: { detail:'玫砖红色顶部横梁、分格饰板、白色玻璃门厅和竖向窄窗' },
  ming: { detail:'奶黄色双翼、中央弧形窗列、红色小穹顶和两翼屋顶弧架' },
  xuezi: { detail:'西侧深色玻璃入口与金字招牌、浅色外墙、北侧长条采光顶和南侧内凹庭院' },
  xueziService: { detail:'卫星影像中的两栋低层红屋顶配套建筑' },
  xueyuan: { detail:'双侧阶梯、深挑门廊、圆柱和青绿色楼梯雨棚' },
  store: { detail:'低层石材立面、拱形展窗、叠层檐口和玻璃门' },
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
    function stairs(u,v,width,run,rise,count) {
      for(let i=0;i<count;i++){
        const depth=run*(count-i)/count;
        box(u,0,v+depth/2,width,rise*(i+1)/count,depth,materials.gray);
      }
    }
    function pediment(u,y,v,width,rise) {
      const geo=new T.ExtrudeGeometry(new T.Shape([
        new T.Vector2(-width/2,0),new T.Vector2(width/2,0),new T.Vector2(0,rise)
      ]),{depth:.45,bevelEnabled:false});
      geo.translate(u,y,v);emit(geo,materials.ivory);
      entry.top=Math.max(entry.top,ground+y+rise);
    }
    function cornice(v,width,y) {box(0,y,v,width,.27,1.25,materials.ivory);}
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
    function curvedLobby(v,width,h,color) {
      drum(0,0,v,width/2,2,h,materials.blue);bounds(0,0,v,width,h,4);
      drum(0,h*.58,v,width/2+.13,2.08,h*.22,color);
      drum(0,h*.94,v,width/2+.15,2.13,.22,materials.ivory);
      for(let i=0;i<11;i++){
        const a=(i/10-.5)*Math.PI*.82;
        box(Math.sin(a)*width/2,.3,v+Math.cos(a)*2.03,.16,h*.6,.17,color,false,a);
      }
      stairs(0,v+1.9,width*.67,1.35,.37,3);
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
        drum(0,0,0,rx*.87,rz*.88,6.1,M.blue);
        for(const y of [.65,3.35,5.8])drum(0,y,0,rx*.9,rz*.9,.42,M.ivory);
        drum(0,6.1,0,rx*.91,rz*.92,7.6,M.ivory,1.1,true);
        drum(0,13.7,0,rx,rz,.3,M.ivory,1,true);
        const roofDeck=13.47;
        const deck=new T.Shape();
        deck.absellipse(0,0,rx,rz*1.012,0,Math.PI*2,false);
        for(const side of [-1,1]){
          const opening=new T.Path();
          opening.absellipse(side*rx*.49,-side*rz*.16,rx*.151,rz*.186,0,Math.PI*2,true);
          deck.holes.push(opening);
          drum(side*rx*.49,roofDeck-1.15,side*rz*.16,rx*.149,rz*.184,.16,M.darkRoof);
          drum(side*rx*.49,roofDeck-1.05,side*rz*.16,rx*.151,rz*.186,1.62,M.cream,1,true);
        }
        const deckGeo=new T.ShapeGeometry(deck,60).rotateX(-Math.PI/2).translate(0,roofDeck+.56,0);
        emit(deckGeo,M.roof);
        const eyeRadius=rx*.27,roofY=roofDeck+.58;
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
        for(let i=0;i<3;i++){
          const a=i*Math.PI*2/3,b=(i+1)*Math.PI*2/3;
          const curve=new T.CatmullRomCurve3(Array.from({length:41},(_,j)=>{
            const t=a+(b-a)*j/40;
            return new T.Vector3(Math.sin(t)*rx*.921,14.12,Math.cos(t)*rz*.926);
          }));
          emit(new T.TubeGeometry(curve,60,.052,5,false),roofLamps[i]);
        }
        for(let row=0;row<5;row++)for(let i=0;i<90;i++){
          const a=(i/90)*Math.PI*2,y=6.91+row*1.34;
          if(row===0&&Math.cos(a)>.96)continue;
          const sin=Math.sin(a),cos=Math.cos(a);
          const shellX=rx*.91,shellZ=rz*.92;
          const r=1+.1*(y-6.1)/7.6;
          const angle=Math.atan2(sin/shellX,cos/shellZ);
          const slope=.1/7.6/Math.hypot(sin/shellX,cos/shellZ);
          const geo=new T.BoxGeometry(1.03,.82,.035);
          geo.rotateX(Math.atan(slope)).rotateY(angle);
          geo.translate(sin*shellX*r+.042*Math.sin(angle),y,cos*shellZ*r+.042*Math.cos(angle));
          emit(geo,M.blue);
        }
        for(let i=0;i<70;i++){
          const a=i/70*Math.PI*2;
          box(Math.sin(a)*rx*.919,13.4,Math.cos(a)*rz*.923,.075,.74,.085,M.ivory,false,a);
        }
        const entryZ=rz*.84;
        box(0,3.3,entryZ+1.04,w*.30,2.7,.48,M.blue);
        panel(0,3.37,entryZ+1.3,w*.29,2.61,M.blue,0,7);
        box(0,5.98,entryZ+1,w*.33,.35,2.4,M.ivory);
        for(const s of [-1,1])drum(s*w*.13,3.25,entryZ+1.85,.23,.23,2.8,M.ivory);
        stairs(0,entryZ+1,w*.33,9.7,3.25,19);
        for(const s of [-1,1]){
          for(let i=0;i<19;i++){
            const step=9.7*(1-i/19);
            box(s*w*.178,0,entryZ+1+step/2,.9,(i+1)*3.25/19+.15,step,M.cream);
          }
          for(let i=0;i<6;i++)box(s*w*.163,.3+i*.57,entryZ+9.7-i*1.64,.075,.94,.075,M.gray);
          const rail=new T.BoxGeometry(.085,.085,10.2);
          rail.rotateX(.32);rail.translate(s*w*.163,2.78,entryZ+5.85);emit(rail,M.gray);
        }
        // Narrow rectangles follow the oval for more faithful collision at its ends.
        for(let j=-4;j<=4;j++){
          const vz=j*rz/4.5,half=rx*.9*Math.sqrt(1-(vz/rz)**2);
          bounds(0,0,vz,2*half,6.1,rz/4.48);
        }
        break;
      }
      case 'research1': {
        const front=d*.29;
        for(const side of [-1,1])for(const end of [-1,1]){
          mass(side*w*.265,end*d*.32,w*.47,d*.25,14,M.cream,{rows:5,arches:true,angle:side*end*.22});
        }
        mass(0,0,w*.40,d*.74,17.8,M.cream,{rows:5,front:false});
        const r=w*.157;
        drum(0,17.8,d*.08,r*1.07,r*1.07,2.8,M.ivory);
        for(let i=0;i<24;i++){
          const a=i/24*Math.PI*2;
          panel(Math.sin(a)*r*1.08,18.2,d*.08+Math.cos(a)*r*1.08,.75,1.8,M.blue,a);
        }
        drum(0,20.6,d*.08,r*1.13,r*1.13,.35,M.ivory);
        dome(0,20.94,d*.08,r,5.25,M.ivory);
        drum(0,26.05,d*.08,.1,.1,1.55,M.gray);
        for(let i=-2;i<=2;i++)arch(i*w*.067,6.2,front+.63,w*.05,7.8);
        for(let i=-3;i<=3;i++)box((i+.48)*w*.067,5.6,front+.8,.25,8.6,.62,M.ivory);
        box(0,14.22,front+.63,w*.43,.26,.74,M.ivory);
        for(let i=-3;i<=3;i++)panel(i*w*.056,14.76,front+.31,.76,1.84,M.blue);
        porch(0,front+.25,w*.31,4.5);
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
        mass(-1.1,1.7,41.8,8.6,12.7,M.ivory,{rows:4,columns:14});
        mass(-1.4,20.1,46,8.3,12.5,M.ivory,{rows:4,columns:14});
        mass(-11,10.8,6.4,11.3,12.7,M.ivory,{rows:4,columns:3});
        mass(13.1,10.8,6.5,11.3,12.7,M.ivory,{rows:4,columns:3});
        mass(-12.2,-16.9,10.7,12.2,10.9,M.ivory,{rows:3,columns:4});
        mass(1.9,-17,20.4,13.1,10.1,M.ivory,{rows:3,columns:7});
        mass(-9,-8.9,5.7,6.6,6.5,M.ivory,{rows:2,columns:3});
        const eyeX=.6,eyeZ=-17.1,r=4.8;
        drum(eyeX,10.1,eyeZ,r+.32,r+.32,.62,M.ivory);
        drum(eyeX,10.72,eyeZ,r,r,.2,roofGlass);
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8;
          const rib=new T.BoxGeometry(.045,.064,r*2).rotateY(a);
          rib.translate(eyeX,10.94,eyeZ);emit(rib,M.ivory);
        }
        panel(20.0,1.1,1.6,6.8,10.5,M.blue,Math.PI/2,8);
        box(20.1,11.29,1.6,3.2,.42,8.2,M.ivory);
        const hood=new T.RingGeometry(1.25,1.4,32).rotateX(-Math.PI/2);
        hood.translate(20.95,11.27,1.6);emit(hood,M.gray);
        box(-1.4,.08,10.6,20.8,.14,10.7,M.gray);
        break;
      }
      case 'zhi': {
        mass(0,0,w,d,8.8,M.ivory,{rows:3,front:false});
        panel(w/2+.04,.75,0,d*.84,6.4,M.blue,Math.PI/2,8);
        box(w/2+.15,7.6,0,.58,.38,d*.94,M.ivory);
        box(0,8.75,0,w*.89,.18,d*.87,roofGlass);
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
        const front=d*.415,beamY=11.05;
        mass(0,-d*.35,w*.94,d*.26,9.3,M.cream,{rows:3,base:M.frameRed});
        for(const s of [-1,1]){
          mass(s*w*.36,-d*.075,w*.27,d*.77,9.4,M.cream,{rows:3,base:M.frameRed,stripes:true});
          for(let i=0;i<8;i++)box(s*w*.221,0,(i/7-.5)*d*.68-d*.075,.44,9.6,.34,M.frameRed);
          box(s*w*.36,9.35,-d*.075,w*.28,.58,d*.78,M.frameRed);
        }
        curvedLobby(-d*.13,w*.46,4.3,M.frameRed);
        // Photo 14 shows the courtyard lobby through this separate outer frame.
        box(0,beamY,front,w*.99,1.77,1.5,M.frameRed);
        for(const f of [-.449,-.15,.145])box(w*f,.34,front,w*.065,beamY-.34,1.48,M.frameRed,true);
        const edge=new T.Shape([
          new T.Vector2(w*.355,.34),new T.Vector2(w*.492,.34),
          new T.Vector2(w*.495,beamY+1.77),new T.Vector2(w*.38,beamY+1.77)
        ]);
        const upright=new T.ExtrudeGeometry(edge,{depth:d*.31,bevelEnabled:false});
        upright.translate(0,0,front+.72-d*.31);emit(upright,M.frameRed);
        bounds(w*.425,.34,front-d*.155+.72,w*.14,beamY+1.43,d*.31);
        box(0,.05,front,w*.98,.28,2.1,M.gray);
        lettering('大学生活动中心',w*.145,3.4,front+.79,.45,2.72,'#dedbd1',true);
        entry.top=Math.max(entry.top,ground+beamY+1.77);
        break;
      }
      case 'gym': {
        mass(-w*.26,-d*.021,w*.48,d*.86,8.6,M.rose,{rows:3,columns:9});
        mass(w*.288,-d*.02,w*.42,d*.9,12.2,M.rose,{rows:3,columns:8,front:false});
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
        const v=d*.43;
        mass(0,-d*.03,w*.96,d*.91,6.65,M.ivory,{rows:2,front:false});
        cornice(v,w,6.51);
        for(let i=-4;i<=4;i++){
          const u=i*w*.104;
          if(i%2===0)arch(u,.55,v+.085,w*.075,4.25);
          else panel(u,1.02,v+.08,w*.061,3.2,M.green,0,2);
          box(u+w*.051,0,v+.17,.29,6.4,.36,M.ivory);
        }
        porch(0,v+.11,w*.26,2.8);
        lettering('大学生服务区',0,6.11,v+.73,w*.47,.69,'#30667d');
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
