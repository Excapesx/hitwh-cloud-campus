import { sitePoint } from './footprint.js';

// Heights and facade spacing are scaled from the south and west aerial photos.
// The two flared wings and the core use the satellite footprint in campus-plan.
export function buildResearchBuilding(id,{T,emit,box,drum,panel,arch,curvedFace,bounds,M,w,d}) {
  const cream=M.ivory,stone=M.cream;
  const glass=new T.MeshPhysicalMaterial({color:0x18516b,metalness:.19,roughness:.21,clearcoat:.71});
  glass.userData={nightWindow:true,nightColor:0x75a9cc,nightBrightness:.25};
  const darkGlass=glass.clone();
  darkGlass.color.setHex(0x142e39);
  const recess=M.slate;
  const wingRows=[.91,2.75,5.02,6.70,8.39,10.06,12.00];

  function narrowWindow(u,v,y,width,height,yaw,arched=false) {
    const [nx,nz]=[Math.sin(yaw),Math.cos(yaw)];
    if(arched){
      arch(u,y,v,width+.15,height+.10,stone,yaw);
      arch(u+nx*.035,y+.025,v+nz*.035,width,height,darkGlass,yaw);
      return;
    }
    box(u,y-.055,v,width+.17,height+.11,.11,recess,false,yaw);
    box(u+nx*.067,y,v+nz*.067,width,height,.036,glass,false,yaw);
    box(u+nx*.088,y-.13,v+nz*.088,width+.20,.085,.18,cream,false,yaw);
    if(width>=.89)box(u+nx*.095,y,v+nz*.095,.039,height,.031,M.metal,false,yaw);
  }

  function wing(u,v,a,b,yaw,{tower=0,base=0}={}) {
    const halfWidth=a/2,halfDepth=b/2,h=13.62;
    const point=(x,z)=>sitePoint(u,v,yaw,x,z);
    const put=(x,y,z,width,height,depth,mat,solid=false)=>{
      const p=point(x,z);
      box(p.x,y,p.z,width,height,depth,mat,solid,yaw);
    };
    put(0,base,0,a,h-base,b,cream,true);
    if(base===0)put(0,0,0,a+.10,.58,b+.10,M.slate);
    for(const [y,h,offset,mat] of [[4.22,.25,.19,stone],[4.49,.08,.23,cream],[11.59,.14,.19,stone],
      [13.13,.24,.28,stone],[13.38,.17,.42,cream],[13.65,.34,.25,cream]]){
      if(y>=base)put(0,y,0,a+offset,h,b+offset,mat);
    }
    put(0,13.98,0,a-.27,.063,b-.30,M.roof);
    for(const sign of [-1,1]){
      put(sign*(halfWidth-.17),14.03,0,.195,.23,b-.25,cream);
      put(0,14.03,sign*(halfDepth-.19),a-.27,.23,.195,cream);
    }
    for(const [side,length,depth,turn] of [[1,a,halfDepth,0],[-1,a,halfDepth,Math.PI],
      [1,b,halfWidth,Math.PI/2],[-1,b,halfWidth,-Math.PI/2]]){
      const end=turn===0||turn===Math.PI;
      const count=Math.max(2,Math.round((length-(end&&tower?2.4:.85))/1.82));
      for(let i=0;i<count;i++){
        const t=(i-(count-1)/2)*((length-(end&&tower?2.85:1.45))/count);
        const p=end?point(t+(turn===0&&tower?tower*.9:0),side*(depth+.036)):
          point(side*(depth+.036),t);
        for(const [row,y] of wingRows.entries()){
          if(y<base)continue;
          const size=row===6?.60:row<=1?.57:.68;
          narrowWindow(p.x,p.z,y,size,row===6?1.0:row<=1?.83:1.08,yaw+turn,row===6);
        }
      }
    }
    if(tower){
      // Corner piers, pale blind end panel and grouped stair windows.
      put(tower*(halfWidth-1.07),.23,halfDepth-.88,1.94,13.82,2.06,cream,true);
      put(tower*(halfWidth-1.1),13.72,halfDepth-.91,2.23,.23,2.28,stone);
      for(const [row,y] of wingRows.entries()){
        const p=point(tower*(halfWidth-.88),halfDepth+.174);
        narrowWindow(p.x,p.z,y,.44,row===6?1.05:.98,yaw,row===6);
      }
    }
    const roofPlant=Math.abs(b)>20?3.1:2.1;
    put(0,14.043,-b*.27,a*.44,.74,roofPlant,stone);
    put(0,14.78,-b*.27,a*.44+.16,.14,roofPlant+.14,cream);
  }

  function slab(face,from,to,y,h,back,front,material) {
    const outline=(offset)=>Array.from({length:21},(_,i)=>{
      const [u,v]=face(from+(to-from)*i/20,offset);
      return new T.Vector2(u,-v);
    });
    const shape=new T.Shape([...outline(front),...outline(back).reverse()]);
    emit(new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false})
      .rotateX(-Math.PI/2).translate(0,y,0),material);
  }

  function portico(face) {
    function locate(t,offset){
      const [u,v]=face(t,offset),[x,z]=face(t+.01,offset);
      return {u,v,yaw:Math.atan2(v-z,x-u)};
    }
    const strip=(from,to,y,h,back,front,material=cream)=>slab(face,from,to,y,h,back,front,material);
    strip(-7.68,7.68,0,.66,-1.45,1.98,stone);
    strip(-7.57,7.57,.03,.21,1.95,3.26,M.slate);
    for(const step of [0,1,2])strip(-7.25,7.25,.20+step*.14,.14,1.41,3.16-step*.31,stone);
    strip(-7.75,7.75,3.69,.22,-1.18,1.93,stone);
    strip(-7.80,7.80,3.90,.23,-1.18,2.07,cream);
    strip(-7.72,7.72,4.13,.27,-1.1,1.98,cream);
    strip(-7.63,7.63,4.40,.10,-.91,1.81,stone);
    curvedFace(t=>face(t,-1.04),-5.19,5.19,.62,3.70,glass,30);
    for(let i=-9;i<=9;i++){
      const {u,v,yaw}=locate(i*.54,-.98);
      box(u,.62,v,.050,3.03,.071,M.metal,false,yaw);
    }
    curvedFace(t=>face(t,-.96),-5.19,5.19,2.21,2.27,M.metal,32);
    for(const side of [-1,1]){
      const {u,v,yaw}=locate(side*6.43,-.08);
      box(u,0,v,2.12,3.72,.22,cream,false,yaw);
      const p=locate(side*6.43,.082);
      arch(p.u,.45,p.v,1.63,2.9,glass,yaw);
    }
    for(const t of [-6.65,-4.44,-2.22,0,2.22,4.44,6.65]){
      const {u,v}=locate(t,1.48);
      drum(u,.52,v,.29,.29,3.13,stone,.88);
      drum(u,.47,v,.37,.37,.18,cream);
      drum(u,3.53,v,.37,.37,.18,cream);
      bounds(u,.47,v,.59,3.26,.59);
    }

    for(const t of [-2.61,0,2.61]){
      const [from,to]=[t-1.11,t+1.11];
      curvedFace(s=>face(s,-.11),from,to,4.56,11.55,glass,14);
      for(const y of [6.21,8.0,9.79])curvedFace(s=>face(s,-.055),from,to,y,y+.050,M.metal,14);
      const mid=locate(t,-.049);
      box(mid.u,4.58,mid.v,.047,6.96,.058,M.metal,false,mid.yaw);
      const {u,v,yaw}=locate(t,.059);
      arch(u,12.43,v,1.94,1.03,glass,yaw);
    }
    for(const t of [-3.98,-1.31,1.31,3.98]){
      const {u,v,yaw}=locate(t,.135);
      box(u,4.43,v,.39,7.27,.31,stone,false,yaw);
      const p=locate(t,.39);
      drum(p.u,4.58,p.v,.15,.15,6.92,cream,.83);
      box(p.u,4.44,p.v,.52,.23,.37,cream,false,yaw);
      box(p.u,11.53,p.v,.56,.28,.42,cream,false,yaw);
    }
    for(const side of [-1,1]){
      for(const t of [5.04,6.21,7.33]){
        const p=locate(side*t,.052);
        for(const y of [5.08,6.78,8.49,10.18])narrowWindow(p.u,p.v,y,.56,1.10,p.yaw);
      }
      const p=locate(side*5.55,.052);
      narrowWindow(p.u,p.v,12.52,1.36,.63,p.yaw);
    }
    for(const [y,h,width] of [[11.72,.24,.17],[13.64,.19,.25],[13.84,.24,.32],[14.10,.15,.18]]){
      strip(-7.89,7.89,y,h,-.78,width);
    }
    strip(-7.76,7.76,11.97,1.68,-1.15,.017);
    for(const side of [-1,1])strip(side<0?-7.77:4.21,side<0?-4.21:7.77,4.43,7.32,-.71,0);
    strip(-7.76,7.76,14.24,.10,-1.43,.05,M.roof);
  }

  if(id==='research2'){
    wing(.68,0,10.65,d-.32,0,{base:3.13});
    // The side facing the main building has an open arcade under the long elevation.
    for(const side of [-1,1]){
      const x=.68+side*4.38;
      for(let i=0;i<13;i++){
        const z=(i-6)*(d-3.3)/12;
        box(x,.11,z,.83,3.20,.80,stone,true);
        box(x,.08,z,1.05,.24,1.03,M.slate);
        if(i===12)continue;
        const pitch=(d-3.3)/12,r=(pitch-.80)/2;
        const points=[new T.Vector2(-pitch/2,3.34),new T.Vector2(-pitch/2,1.94)];
        for(let k=0;k<=12;k++){
          const a=Math.PI*(1-k/12);
          points.push(new T.Vector2(Math.cos(a)*r,1.92+Math.sin(a)*r*.91));
        }
        points.push(new T.Vector2(pitch/2,1.94),new T.Vector2(pitch/2,3.34));
        const lintel=new T.ExtrudeGeometry(new T.Shape(points),{depth:.46,bevelEnabled:false})
          .rotateY(Math.PI/2).translate(x-.23,0,z+pitch/2);
        emit(lintel,cream);
      }
    }
    box(.68,.08,d*.45,9.6,3.05,3.25,stone,true);
    box(.68,.08,-d*.45,9.6,3.05,3.25,stone,true);
    box(0,.04,0,w-.6,.115,d+.15,M.slate);
    return;
  }

  wing(-14.1,12,9.70,24.7,-.09,{tower:-1});
  wing(13.85,12,9.70,24.7,.19,{tower:1});
  wing(-14.8,-12.2,9.80,22,.17,{tower:-1});
  wing(13.6,-12.2,9.80,22,-.17,{tower:1});
  box(0,0,-5.1,25.8,13.85,27.7,cream,true);
  box(12.9,0,-.8,5.8,13.85,14.66,cream,true);
  box(0,13.85,-3.17,25.8,.16,31.82,M.roof);
  drum(-2,14.02,1.7,8.86,8.86,1.55,cream);
  drum(-2,15.52,1.7,9.03,9.03,.19,stone);
  for(const [u,v] of [[-9.65,7.30],[6.03,7.3]]){
    box(u,14.039,v,3.25,1.68,4.15,cream,true);
    box(u,15.71,v,3.43,.24,4.30,stone);
  }
  for(const u of [-10.65,7.65]){
    box(u,14.03,-9.75,4.1,2.05,3.66,cream,true);
    box(u,16.08,-9.75,4.26,.23,3.8,stone);
    panel(u,14.49,-7.89,2.91,1.31,darkGlass,0,4);
  }

  const domeX=-2,domeZ=1.7;
  for(const [base,h,r,count] of [[15.69,3.24,8.77,33],[18.93,2.45,7.94,31],[21.38,1.15,7.67,37]]){
    drum(domeX,base,domeZ,r,r,h,cream);
    drum(domeX,base+.09,domeZ,r+.18,r+.18,.19,stone);
    for(let i=0;i<count;i++){
      const a=(i+.5)/count*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
      const radius=r+.042;
      narrowWindow(domeX+s*radius,domeZ+c*radius,base+.32,(2*Math.PI*r/count)*.595,h-.63,a);
      if(h<1.5)continue;
      const b=i/count*Math.PI*2;
      box(domeX+Math.sin(b)*(r+.14),base+.26,domeZ+Math.cos(b)*(r+.14),.15,h-.44,.21,cream,false,b);
    }
    drum(domeX,base+h-.21,domeZ,r+.23,r+.23,.21,cream);
  }
  const cap=document.createElement('canvas');
  cap.width=1024;cap.height=256;
  const ctx=cap.getContext('2d');
  ctx.fillStyle='#e3e2d9';ctx.fillRect(0,0,1024,256);
  for(let row=0;row<11;row++)for(let col=0;col<48;col++){
    const tint=221+(row*3+col*7)%10;
    ctx.fillStyle=`rgb(${tint},${tint},${tint-4})`;
    ctx.fillRect(col*1024/48+(row%2)*10.67,23.3*row,22.3,24);
  }
  ctx.strokeStyle='#c3c6c2';ctx.lineWidth=.65;
  for(let i=1;i<48;i++){
    ctx.beginPath();ctx.moveTo(i*1024/48,0);ctx.lineTo(i*1024/48,256);ctx.stroke();
  }
  for(let i=1;i<11;i++)ctx.fillRect(0,i*23.3,1024,.53);
  const tile=new T.CanvasTexture(cap);tile.colorSpace=T.SRGBColorSpace;tile.anisotropy=4;
  const shell=new T.SphereGeometry(1,80,28,0,Math.PI*2,0,Math.PI/2)
    .scale(7.48,6.95,7.48).translate(domeX,22.43,domeZ);
  emit(shell,new T.MeshStandardMaterial({map:tile,roughness:.82}));
  drum(domeX,22.39,domeZ,7.56,7.56,.16,stone);
  drum(domeX,29.35,domeZ,.38,.38,.16,stone);
  drum(domeX,29.51,domeZ,.24,.24,.56,M.graphite,.87);
  drum(domeX,30.05,domeZ,.31,.31,.15,M.graphite,.40);
  drum(domeX,30.2,domeZ,.055,.055,.20,M.graphite,.85);

  const west=(t,offset)=>[t,13.72-.028*t*t+offset];
  const south=(t,offset)=>[17.36+.024*t*t+offset,-.8-t];
  portico(west);
  portico(south);

  // A shallow side canopy on the north wing is visible beyond the west tower.
  const north=(t,offset)=>[-18.48-.32*(1-(t/3.35)**2)-offset,7.0+t];
  slab(north,-3.35,3.35,3.41,.18,-.67,1.46,stone);
  slab(north,-3.38,3.38,3.59,.28,-.72,1.55,cream);
  slab(north,-3.13,3.13,.04,.19,-.67,1.57,M.slate);
  const [doorX,doorZ]=north(0,.05);
  arch(doorX,.18,doorZ,1.58,2.97,glass,-Math.PI/2);
  for(const t of [-2.42,0,2.42]){
    const [u,v]=north(t,1.12);
    drum(u,.22,v,.196,.196,3.18,stone,.89);
    bounds(u,.20,v,.41,3.24,.41);
  }

  box(0,.045,20.03,23.4,.14,12.45,M.slate);
  box(0,.184,19.62,6.26,.13,2.76,stone);
  const lettering=document.createElement('canvas');lettering.width=256;lettering.height=104;
  const paint=lettering.getContext('2d');
  paint.strokeStyle='#7c8179';paint.lineWidth=3;paint.strokeRect(5,5,246,94);
  paint.fillStyle='#414941';paint.font='bold 65px serif';paint.textAlign='center';paint.fillText('HIT',128,75);
  const mark=new T.CanvasTexture(lettering);mark.colorSpace=T.SRGBColorSpace;
  emit(new T.PlaneGeometry(5.85,2.47).rotateX(-Math.PI/2).translate(0,.321,19.62),
    new T.MeshStandardMaterial({map:mark,alphaTest:.12,roughness:.93}));
  for(const [row,v] of [22.55,25.22].entries()){
    for(let bay=0;bay<=14;bay++){
      const u=(bay-7)*1.39;
      box(u,.19,v,.041,.012,1.95,cream);
      if(bay===14||(bay+row*2)%6===4)continue;
      const body=[M.gray,cream,stone,M.graphite][(bay+row)%4];
      box(u+.7,.19,v,.76,.24,1.66,body);
      box(u+.7,.43,v+.04,.64,.16,.83,darkGlass);
      box(u+.7,.59,v+.04,.57,.02,.47,body);
    }
  }
}
