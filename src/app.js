
import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { outline, campusBounds, walkable, height, walkingHeight, categoryNames, tourIds, roadLines, lakes, campusAxis, gateScale, colonnadeLayout, colonnadePoint, displayLayout, mottoView as mottoFrame } from './campus-data.js';
import { podiumTop } from './forecourt-layout.js';
import { sitePoint, footprintBounds, inFootprint } from './footprint.js';
import { buildTerrain, buildCampus } from './model.js';
import { setupRealisticRendering, surfaceMaterial } from './realism.js';
import { createWeatherSystem } from './weather.js';
import { photoBuildings } from './photo-buildings.js';
import { createCampusTrees } from './campus-trees.js';
import { createGrassMaterials } from './grass.js';
import { aerialViews } from './aerial-views.js';
const el=id=>document.getElementById(id);
try { init(THREE,PointerLockControls); } catch(error) {
 console.error(error);el('boot').textContent='三维场景未能启动。请用支持 WebGL 2 的 Chrome 或 Edge 打开；也可以查看原始地图。';
 el('fallbackMap').hidden=false;
 el('fallbackMap').onclick=()=>el('reference').showModal();
 el('referenceClose').onclick=()=>el('reference').close();
}

function init(T, PointerLockControls) {
  const bounds = campusBounds;
  const scene = new T.Scene();
  scene.background = new T.Color(0xc8dfe4);
  scene.fog = new T.Fog(0xc8dfe4, 285, 1100);
  const walkCam = new T.PerspectiveCamera(67, 1, .12, 1250);
  const orbitCam = new T.PerspectiveCamera(42, 1, 14, 3250);
  const compactRendering = matchMedia('(max-width: 699px), (pointer: coarse)').matches;
  const renderer = new T.WebGLRenderer({ antialias:!compactRendering, powerPreference:'high-performance' });
  renderer.outputColorSpace = T.SRGBColorSpace;
  const canvas = renderer.domElement;
  el('world').append(canvas);
  const rendering=setupRealisticRendering(T,renderer,scene,compactRendering);

  // ── 材质 ── 用共享几何与材质建模，窗格按材质批量实例化。
  const mat = (color, options) => new T.MeshStandardMaterial({ color, roughness:.87, ...options });
  const m = {
    ...createGrassMaterials(T,renderer,compactRendering), asphalt:mat(0x505c5a), curb:mat(0xa8b3a0),
    roadYellow:mat(0xe5b83f,{roughness:.62}), roadWhite:mat(0xe8e5d8,{roughness:.74}),
    path:mat(0xe4dac2), stone:mat(0xece0c8), line:mat(0xe9ead6),
    deepGrass:mat(0x638752), wall:mat(0xe5cda8),
    light:mat(0xf2e3c4), dorm:mat(0xdcc3a8), clay:mat(0xbe896f), dark:mat(0x394b53),
    roof:mat(0x3c5054), trim:mat(0xa9b7b0), blue:mat(0x78959b),
    windows:mat(0x416873,{ roughness:.41, metalness:.12 }),
    glass:mat(0x79b9c4,{ transparent:true, opacity:.54, roughness:.23, metalness:.12, depthWrite:false }),
    track:mat(0xd73548), seatRed:mat(0xb34f43,{roughness:.82}), seatTeal:mat(0x4f9c98,{roughness:.78}), seatAmber:mat(0xdeaa41,{roughness:.86}),
    steel:mat(0xc7cbc4,{roughness:.48,metalness:.58}),
    brass:mat(0xe3ca8f,{ metalness:.2 })
  };
  m.wall=surfaceMaterial(T,'plaster',{color:0xe5cda8,roughness:.9});
  m.light=surfaceMaterial(T,'stone',{color:0xf2e3c4,roughness:.8});
  m.dorm=surfaceMaterial(T,'plaster',{color:0xdcc3a8,roughness:.91});
  m.asphalt=surfaceMaterial(T,'asphalt',{color:0x434947,roughness:.93});
  m.windows.userData.nightWindow=true;
  const boxGeometry = new T.BoxGeometry(1,1,1);
  const cylinderGeometry = new T.CylinderGeometry(1,1,1,48);
  const colliders = [];
  const landmarks = [];
  const rayMeshes = [];
  const windowPieces = [];
  function mesh(geometry, material, x, y, z, cast = true) {
    const obj = new T.Mesh(geometry, material);
    obj.position.set(x,y,z);
    obj.castShadow = cast;
    obj.receiveShadow = true;
    scene.add(obj);
    return obj;
  }
  function box(x,y,z,w,h,d,material,cast = true) {
    const obj = mesh(boxGeometry,material,x,y+h/2,z,cast);
    obj.scale.set(w,h,d);
    return obj;
  }
  function disc(x,y,z,r,h,material,cast = false) {
    const obj = mesh(cylinderGeometry,material,x,y+h/2,z,cast);
    obj.scale.set(r,h,r);
    return obj;
  }

  const clamp=T.MathUtils.clamp;
  buildTerrain({T,mesh,m,scene});

  // 水平铺装依地形切小网格，略抬高以避免与地表深度冲突。
  function paving(x,z,w,d,material,lift=.09,yaw=0) {
    const geo = new T.PlaneGeometry(w,d,Math.ceil(w/3),Math.ceil(d/3));
    geo.rotateX(-Math.PI/2).rotateY(yaw);
    const p = geo.attributes.position;
    for (let i=0; i<p.count; i++) p.setY(i,height(x+p.getX(i),z+p.getZ(i))+lift);
    geo.computeVertexNormals();
    return mesh(geo,material,x,0,z,false);
  }

  // ── 建筑 ── 建筑资料、轮廓拾取网格和碰撞体分别登记。
  function addCollider(x,y,z,w,h,d,yaw=0) {
    const footprint={x,z,w,d,yaw};
    colliders.push({...footprint,...footprintBounds(footprint),minY:y,maxY:y+h});
  }
  function addOutline(entry,polygon,y,h) {
    const extents=footprintBounds({polygon});
    const face={...extents,polygon,top:y+h,
      x:(extents.minX+extents.maxX)/2,z:(extents.minZ+extents.maxZ)/2,
      w:extents.maxX-extents.minX,d:extents.maxZ-extents.minZ};
    colliders.push({...face,minY:y,maxY:y+h});
    entry.faces.push(face);
    entry.top=Math.max(entry.top,y+h);
  }
  function landmark(name,code,description,x,z,kind='study',priority=2) {
    const entry={name,code,description,x,z,kind,priority,top:height(x,z),faces:[]};
    landmarks.push(entry);
    return entry;
  }
  function registerMesh(obj,entry) {
    obj.userData.landmark=entry;
    rayMeshes.push(obj);
    return obj;
  }
  function piece(entry,x,y,z,w,h,d,material,{solid=true,footprint=solid,cast=true,yaw=0}={}) {
    const obj=registerMesh(box(x,y,z,w,h,d,material,cast),entry);
    obj.rotation.y=yaw;
    entry.top=Math.max(entry.top,y+h);
    if (solid) addCollider(x,y,z,w,h,d,yaw);
    if (footprint) entry.faces.push({x,z,w,d,yaw,top:y+h});
    return obj;
  }
  function hip(entry,x,y,z,w,d,h,yaw) {
    const geo = new T.CylinderGeometry(.74,1,1,4,1);
    geo.rotateY(Math.PI/4);
    const unitRadius=1/Math.SQRT2;
    geo.scale(unitRadius,1,unitRadius);
    const obj=registerMesh(mesh(geo,m.roof,x,y+h/2,z),entry);
    obj.rotation.y=yaw;
    obj.scale.set(w,h,d);
    entry.top=Math.max(entry.top,y+h);
  }
  function windows(x,y,z,w,d,h,floors,columns,yaw) {
    const band=h/floors;
    for (let row=0; row<floors; row++) {
      const wy=y+(row+.52)*band, wh=Math.min(2.35,band*.54);
      for (let column=0; column<columns; column++) {
        const u=((column+.5)/columns-.5)*(w-2.8);
        const ww=Math.min(2.8,(w-2.8)/columns*.56);
        for(const side of [-1,1]){
          const p=sitePoint(x,z,yaw,u,side*d/2);
          windowPieces.push([p.x,wy,p.z,ww,wh,.15,yaw]);
        }
      }
      const sideCount=Math.max(2,Math.round(d/5));
      for (let column=0; column<sideCount; column++) {
        const v=((column+.5)/sideCount-.5)*(d-1.8);
        for(const side of [-1,1]){
          const p=sitePoint(x,z,yaw,side*w/2,v);
          windowPieces.push([p.x,wy,p.z,.15,wh,Math.min(2.45,d/sideCount*.53),yaw]);
        }
      }
    }
  }
  function block(entry,x,y,z,w,d,h,floors,material,roofHeight=.45,yaw=0) {
    piece(entry,x,y-.09,z,w,h+.09,d,material,{yaw});
    windows(x,y,z,w,d,h,floors,Math.max(3,Math.round(w/5)),yaw);
    piece(entry,x,y+h-.45,z,w+.35,.45,d+.35,m.light,{solid:false,yaw});
    hip(entry,x,y+h,z,w+.5,d+.5,roofHeight,yaw);
  }

  const {field,roads,walkways}=buildCampus({T,m,mesh,box,disc,paving,landmark,registerMesh,block,piece,hip,addCollider,addOutline});
  const temp = new T.Object3D();
  const windowMesh = new T.InstancedMesh(boxGeometry,m.windows,windowPieces.length);
  windowPieces.forEach(([x,y,z,w,h,d,yaw],i) => {
    temp.position.set(x,y,z); temp.scale.set(w,h,d);
    temp.rotation.y=yaw;
    temp.updateMatrix(); windowMesh.setMatrixAt(i,temp.matrix);
  });
  windowMesh.instanceMatrix.needsUpdate=true;
  windowMesh.receiveShadow=true;
  scene.add(windowMesh);

  const campusTrees=createCampusTrees(T,scene,{roads,walkways,colliders,landmarks},compactRendering);

  const controls=new PointerLockControls(walkCam,canvas);
  controls.minPolarAngle=.055;
  controls.maxPolarAngle=Math.PI-.055;
  const fixedStep=1/60, eyeHeight=1.7, bodyRadius=.35, speed=9;
  const held=new Set(), movementKeys=new Set(['KeyW','KeyA','KeyS','KeyD']);
  const velocity=new T.Vector3(), desired=new T.Vector3();
  const viewDirection=new T.Vector3(), forward=new T.Vector3(), right=new T.Vector3();
  const spawn=campusAxis.at(campusAxis.length-12);
  const displayCenter=campusAxis.at(displayLayout.distance);
  walkCam.position.set(spawn.x,walkingHeight(spawn.x,spawn.z)+eyeHeight,spawn.z);
  const mainView=campusAxis.origin;
  walkCam.lookAt(mainView.x,eyeHeight,mainView.z);
  let mode='orbit', started=false, accumulator=0, dragId=null, lockPending=false;
  let firstLookEvent=false;
  let dragX=0, dragY=0, azimuth=.14, elevation=.98, radius=950, targetRadius=950, dragEndedAt=-Infinity;
  const overview=new T.Vector3(-67,7,-30);
  const orbitTarget=overview.clone();
  const targetGoal=orbitTarget.clone();
  let autoRotate=false,labelsVisible=true,selected=null,tourIndex=-1,tourAt=0,viewingAxis=false,detailFocus='main';
  let aerial=null;
  const landing=campusAxis.at(campusAxis.length-12);
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const pointerAvailable=typeof canvas.requestPointerLock==='function' && matchMedia('(any-pointer: fine)').matches;
  const weather=createWeatherSystem(T,scene,rendering,{landmarks,canvas,
    unlock(){if(document.pointerLockElement===canvas)controls.unlock();stopMoving();},
    onOpen(){el('directory').hidden=true;el('directoryToggle').setAttribute('aria-expanded','false');if(innerWidth<700)el('detail').hidden=true;}
  });
  function fitDistance() {
    if(detailFocus==='motto'||aerial)return 1;
    const fit=Math.max(1,(viewingAxis?.62:detailFocus==='display'?.7:['doorSouth','main'].includes(selected?.id)?.98:.78)/orbitCam.aspect);
    return Math.min(fit,photoBuildings[selected?.id]?.view?.mobileFit??Infinity);
  }
  function locked() { return mode==='walk' && document.pointerLockElement===canvas; }
  function stopMoving() { held.clear(); velocity.set(0,0,0); accumulator=0; }
  function cancelDrag() {
    if(dragId===null) return;
    const id=dragId;
    dragId=null;
    canvas.classList.remove('dragging');
    if(canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    dragEndedAt=performance.now();
  }
  function showApp() {
    started=true;
    el('start').hidden=true;
  }
  function refreshMode() {
    const active=locked();
    const photo=mode==='orbit'&&(detailFocus==='motto'||aerial!==null);
    for(const id of ['brand','mapPanel','hud'])el(id).hidden=!started||photo;
    el('mottoTools').hidden=!started||!photo||detailFocus!=='motto';
    el('aerialTools').hidden=!started||!photo||!aerial;
    el('walk').setAttribute('aria-pressed',String(mode==='walk'));
    el('orbit').setAttribute('aria-pressed',String(mode==='orbit'));
    el('crosshair').hidden=!active;
    el('labels').hidden=!started || mode!=='orbit' || !labelsVisible || photo;
    el('zoom').hidden=mode!=='orbit';
    el('hint').textContent=mode==='orbit'
      ? '拖拽旋转 · 滚轮缩放'
      : active ? 'WASD 移动 · E 查看 · Esc 释放' : '点击画面继续漫游';
    canvas.style.cursor=mode==='orbit' ? 'grab' : active ? 'none' : 'pointer';
    if (!active) clearTarget();
  }
  function selectOrbit() {
    showApp();
    mode='orbit';
    if(document.pointerLockElement===canvas) controls.unlock();
    stopMoving();
    refreshMode();
  }
  function requestWalk() {
    if(!pointerAvailable || lockPending || locked()) return;
    if(mode!=='walk'&&detailFocus==='motto'){
      const p=campusAxis.at(mottoFrame.stand),aim=campusAxis.at(mottoFrame.aim);
      if(!occupied(p.x,p.z)){
        walkCam.position.set(p.x,walkingHeight(p.x,p.z)+eyeHeight,p.z);
        walkCam.lookAt(aim.x,mottoFrame.aimY,aim.z);
      }
    }
    weather.close();
    cancelDrag();
    showApp();
    mode='walk';
    stopMoving();
    refreshMode();
    lockPending=true;
    try {
      // 保持在按钮的同步点击事件中，满足 Pointer Lock 的用户手势要求。
      controls.lock();
    } catch {
      lockFailed();
    }
  }
  function lockFailed() {
    if (!lockPending) return;
    lockPending=false;
    if (mode==='walk') {
      selectOrbit();
      el('hint').textContent='浏览器暂未锁定鼠标，可点击第一人称重试';
    }
  }
  el('startWalk').addEventListener('click',requestWalk);
  el('walk').addEventListener('click',requestWalk);
  el('startOrbit').addEventListener('click',selectOrbit);
  el('orbit').addEventListener('click',selectOrbit);
  document.addEventListener('pointerlockchange',()=>{
    lockPending=false;
    firstLookEvent=locked();
    if(mode!=='walk' && document.pointerLockElement===canvas) controls.unlock();
    stopMoving();
    refreshMode();
  });
  document.addEventListener('pointerlockerror',lockFailed);
  // 某些浏览器在锁定时会把光标重定位记作一次大幅鼠标移动。
  // 只过滤锁定后的首个异常事件，其余移动交由 PointerLockControls。
  document.addEventListener('mousemove',event=>{
    if(!firstLookEvent || !event.isTrusted) return;
    firstLookEvent=false;
    if(Math.hypot(event.movementX,event.movementY)>200) event.stopImmediatePropagation();
  },true);
  window.addEventListener('blur',stopMoving);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stopMoving(); });

  canvas.addEventListener('click',()=>{ if (mode==='walk' && !locked()) requestWalk(); });
  canvas.addEventListener('pointerdown',event=>{
    if(!started || mode!=='orbit' || dragId!==null || event.button!==0) return;
    dragId=event.pointerId;
    dragX=event.clientX;
    dragY=event.clientY;
    canvas.setPointerCapture(dragId);
    canvas.classList.add('dragging');
    canvas.style.cursor='';
  });
  canvas.addEventListener('pointermove',event=>{
    if(event.pointerId!==dragId) return;
    azimuth-=(event.clientX-dragX)*.006;
    elevation=clamp(elevation+(event.clientY-dragY)*.006,['steps','colonnade','motto'].includes(detailFocus)?-.18:.04,1.39);
    dragX=event.clientX;
    dragY=event.clientY;
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,event=>{
    if(event.pointerId===dragId) cancelDrag();
  });
  function zoomBy(factor) {
    const photo=photoBuildings[selected?.id];
    const photoMin=photo?.view?Math.max(8,photo.view.radius*.48):photo?Math.max(15,Math.max(selected.spec.w,selected.spec.d)*.55):95;
    const min=aerial?26:selected?.id==='doorSouth'?12:['colonnade','steps','display'].includes(detailFocus)?10:selected?.id==='main'?45:photoMin;
    const max=detailFocus==='motto'?Math.hypot(mottoFrame.stand-mottoFrame.aim,mottoFrame.eye-mottoFrame.aimY):1200;
    targetRadius=clamp(targetRadius*factor,min,max);
  }
  canvas.addEventListener('wheel',event=>{
    if(mode!=='orbit' || !started) return;
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? innerHeight : 1);
    zoomBy(Math.exp(clamp(delta,-240,240)*.0014));
  },{passive:false});
  el('nearer').addEventListener('click',()=>zoomBy(.82));
  el('farther').addEventListener('click',()=>zoomBy(1/.82));

  function occupied(x,z) {
    if(x-bodyRadius<bounds.minX || x+bodyRadius>bounds.maxX ||
       z-bodyRadius<bounds.minZ || z+bodyRadius>bounds.maxZ || !walkable(x,z)) return true;
    const floor=walkingHeight(x,z);
    return colliders.some(b=>
      x+bodyRadius>b.minX && x-bodyRadius<b.maxX &&
      z+bodyRadius>b.minZ && z-bodyRadius<b.maxZ &&
      floor+.08<b.maxY && floor+eyeHeight>b.minY && inFootprint(x,z,b,bodyRadius)
    );
  }
  function walkStep(dt) {
    walkCam.getWorldDirection(forward);
    forward.y=0;
    forward.normalize();
    right.set(-forward.z,0,forward.x);
    const ahead=Number(held.has('KeyW'))-Number(held.has('KeyS'));
    const sideways=Number(held.has('KeyD'))-Number(held.has('KeyA'));
    desired.copy(forward).multiplyScalar(ahead).addScaledVector(right,sideways);
    if (desired.lengthSq()>1) desired.normalize();
    desired.multiplyScalar(speed);
    velocity.lerp(desired,1-Math.exp(-(ahead||sideways ? 13 : 10)*dt));
    const p=walkCam.position;
    // 先试 X，再用更新后的 X 试 Z，撞墙时只清掉法向速度。
    const nx=p.x+velocity.x*dt;
    if(!occupied(nx,p.z)) p.x=nx;
    else velocity.x=0;
    const nz=p.z+velocity.z*dt;
    if(!occupied(p.x,nz)) p.z=nz;
    else velocity.z=0;
    p.y=walkingHeight(p.x,p.z)+eyeHeight;
  }

  // ── 交互 ── 与建筑外形做射线检测；每次按 E 用当下视角重新检测。
  const ray=new T.Raycaster(undefined,undefined,0,16);
  const intersections=[];
  let aimed=null;
  function target() {
    walkCam.getWorldDirection(viewDirection);
    ray.set(walkCam.position,viewDirection);
    intersections.length=0;
    ray.intersectObjects(rayMeshes,false,intersections);
    const hit=intersections[0];
    if (!hit) return null;
    // 低头看时，地形可以遮住位于坡脚或地面之后的屋体。
    for(let d=.3; d<hit.distance-.2; d+=.5) {
      const x=walkCam.position.x+d*viewDirection.x;
      const z=walkCam.position.z+d*viewDirection.z;
      if(walkCam.position.y+d*viewDirection.y<walkingHeight(x,z)) return null;
    }
    return hit.object.userData.landmark;
  }
  function clearTarget() {
    aimed=null;
    el('crosshair').classList.remove('hit');
    el('aim').hidden=true;
    el('card').hidden=true;
  }
  function updateTarget() {
    const next=target();
    if (next===aimed) return;
    aimed=next;
    el('crosshair').classList.toggle('hit',Boolean(aimed));
    el('aim').hidden=!aimed;
    if(aimed) el('aim').textContent='E · '+aimed.name;
  }
  const movementCode=event=>event.code||({w:'KeyW',a:'KeyA',s:'KeyS',d:'KeyD',e:'KeyE'}[event.key.toLowerCase()]||event.key);
  window.addEventListener('keydown',event=>{
    if(!locked()) return;
    const code=movementCode(event);
    if(movementKeys.has(code)) {
      event.preventDefault();
      held.add(code);
    } else if(code==='KeyE' && !event.repeat) {
      const entry=target();
      if(!entry) {
        el('card').hidden=true;
        return;
      }
      const card=el('card');
      const sameOpen=!card.hidden && card.dataset.building===entry.name;
      card.dataset.building=entry.name;
      el('cardTitle').textContent=entry.name;
      el('cardDescription').textContent=entry.description;
      card.hidden=sameOpen;
    }
  });
  window.addEventListener('keyup',event=>held.delete(movementCode(event)));

  // 俯瞰索引标注：优先显示地标，避免标牌互相覆盖。
  const labelRoot=el('labels');
  const labelItems=[...landmarks].sort((a,b)=>a.priority-b.priority).map(entry=>{
    const label=document.createElement('button');
    label.type='button';label.tabIndex=-1;
    label.addEventListener('click',()=>focusEntry(entry));
    label.className='place';
    label.dataset.kind=entry.kind;
    const code=document.createElement('i');
    code.textContent=entry.code==='main'?'H':entry.kind==='study'?'学':entry.kind==='life'?'居':entry.kind==='sport'?'体':'门';
    label.append(code,document.createTextNode(entry.name));
    labelRoot.append(label);
    return {entry,label};
  });
  const projected=new T.Vector3();
  const reserved=[];
  function updateLabels() {
    if(!started || mode!=='orbit' || !labelsVisible) return;
    const width=innerWidth, screenHeight=innerHeight;
    const compact=width<700;
    reserved.length=0;
    if(!el('directory').hidden)reserved.push([0,80,compact?innerWidth:322,compact?innerHeight:innerHeight-120]);
    reserved.push([0,0,compact?181:225,compact?66:91],
                  [width-(compact?115:210),0,width,compact?119:201],
                  [width*.5-185,screenHeight-73,width*.5+185,screenHeight]);
    const photoView=photoBuildings[selected?.id]?.view;
    const inDetail=(selected?.id==='doorSouth'&&radius<150)||(selected?.id==='main'&&!viewingAxis&&radius<160)||
      (photoView&&radius<photoView.radius*1.7);
    for(const {entry,label} of labelItems) {
      projected.set(entry.x,entry.top+3.3,entry.z).project(orbitCam);
      const x=(projected.x+1)*width*.5;
      const y=(1-projected.y)*screenHeight*.5;
      const w=(compact?9:11)*entry.name.length+(compact?19:27);
      const canShow=detailFocus!=='motto' && (!inDetail || entry===selected) && (!compact || entry.priority<=1) && projected.z>-1 && projected.z<1 &&
        x-w/2>5 && x+w/2<width-5 && y>16 && y<screenHeight-12;
      const rect=[x-w/2-4,y-23,x+w/2+4,y+3];
      const show=canShow && !reserved.some(([l,t,r,b])=>rect[0]<r && rect[2]>l && rect[1]<b && rect[3]>t);
      label.hidden=!show;
      if (show) {
        reserved.push(rect);
        label.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-100%)';
      }
    }
  }

  // 小地图的道路、轮廓和树位源自同一组场景坐标。底图只绘制一次。
  const map=el('map');
  const mapContext=map.getContext('2d');
  const mapBase=document.createElement('canvas');
  mapBase.width=map.width;
  mapBase.height=map.height;
  const base=mapBase.getContext('2d');
  const mapScale=Math.min((map.width-18)/(bounds.maxX-bounds.minX),(map.height-18)/(bounds.maxZ-bounds.minZ));
  const mx=x=>map.width/2+(x-(bounds.minX+bounds.maxX)/2)*mapScale;
  const mz=z=>map.height/2+(z-(bounds.minZ+bounds.maxZ)/2)*mapScale;
  function mapRect(ctx,{x,z,w,d,yaw=0,polygon}) {
    if(polygon){
      ctx.beginPath();polygon.forEach((p,i)=>i?ctx.lineTo(mx(p.x),mz(p.z)):ctx.moveTo(mx(p.x),mz(p.z)));
      ctx.fill();return;
    }
    ctx.save();ctx.translate(mx(x),mz(z));ctx.rotate(-yaw);
    ctx.fillRect(-w*mapScale/2,-d*mapScale/2,w*mapScale,d*mapScale);ctx.restore();
  }
  base.fillStyle='#d2e3e3';base.fillRect(0,0,map.width,map.height);
  base.fillStyle='#a4b78e';base.beginPath();outline.forEach((p,i)=>i?base.lineTo(mx(p.x),mz(p.z)):base.moveTo(mx(p.x),mz(p.z)));base.closePath();base.fill();
  base.fillStyle='#78aeb6';
  for(const lake of lakes){
    base.beginPath();lake.points.forEach(({x,z},i)=>i?base.lineTo(mx(x),mz(z)):base.moveTo(mx(x),mz(z)));base.fill();
  }
  base.strokeStyle='#6e7b70';base.lineCap='round';base.lineJoin='round';
  for(const r of roadLines){base.lineWidth=r.width*mapScale;base.beginPath();r.points.forEach(({x,z},i)=>i?base.lineTo(mx(x),mz(z)):base.moveTo(mx(x),mz(z)));base.stroke();}
  const mapColors={study:'#46786c',life:'#b17c59',sport:'#528497',gate:'#897646'};
  for(const entry of landmarks){base.fillStyle=mapColors[entry.kind];for(const f of entry.faces)mapRect(base,f);}
  base.strokeStyle='#d0bc85';base.lineWidth=2;base.beginPath();
  for(let i=0;i<=24;i++){const a=-colonnadeLayout.halfAngle+2*colonnadeLayout.halfAngle*i/24,local=colonnadePoint(a),p=campusAxis.at(local.z,local.x);i?base.lineTo(mx(p.x),mz(p.z)):base.moveTo(mx(p.x),mz(p.z));}base.stroke();
  const stonePoint=campusAxis.at(campusAxis.motto);base.fillStyle='#b28552';base.beginPath();base.arc(mx(stonePoint.x),mz(stonePoint.z),2.4,0,Math.PI*2);base.fill();
  base.strokeStyle='#a65d49';base.lineWidth=4;base.beginPath();base.ellipse(mx(field.x),mz(field.z),field.spec.w/2*mapScale,field.spec.d/2*mapScale,0,0,Math.PI*2);base.stroke();

  function updateMap() {
    if(!started) return;
    const ctx=mapContext;
    ctx.drawImage(mapBase,0,0);
    const walk=mode==='walk';
    const p=walk ? walkCam.position : orbitTarget;
    const x=mx(p.x), z=mz(p.z);
    ctx.save();
    ctx.translate(x,z);
    ctx.fillStyle=walk ? '#f5cd67' : '#174e42';
    ctx.strokeStyle='#ffffee';
    ctx.lineWidth=2;
    ctx.beginPath();
    if(walk) {
      walkCam.getWorldDirection(viewDirection);
      ctx.rotate(Math.atan2(viewDirection.x,-viewDirection.z));
      ctx.moveTo(0,-8); ctx.lineTo(5,5); ctx.lineTo(0,3); ctx.lineTo(-5,5);
      ctx.closePath();
    } else {
      ctx.arc(0,0,4.5,0,Math.PI*2);
    }
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 目录、地标聚焦与原图对照：只做镜头定位，不提供未经测绘的导航距离。
  let filter='all',lastFocus=null,toastTimer;
  const selection=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0xf3c46a,side:T.DoubleSide}));
  selection.visible=false;scene.add(selection);
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','校园三维画面，方向键旋转，Home 复位，加减号缩放；建筑也可通过目录选择。');
  function notify(text) { clearTimeout(toastTimer);el('toast').textContent=text;el('toast').hidden=false;toastTimer=setTimeout(()=>el('toast').hidden=true,3500); }
  function toggleDirectory(open) {
    if(open)weather.close();
    el('directory').hidden=!open;el('directoryToggle').setAttribute('aria-expanded',String(open));
    if(open && innerWidth<700)el('detail').hidden=true;
    if(open)el('search').focus();else el('directoryToggle').focus();
  }
  function renderList() {
    const query=el('search').value.trim().toLowerCase().replace(/\s/g,'');
    const matches=landmarks.filter(e=>(filter==='all'||e.kind===filter) && (e.name.toLowerCase().replace(/\s/g,'').includes(query)||e.id.toLowerCase().includes(query)||(query==='14公寓'&&e.id.startsWith('d14'))));
    el('buildingList').replaceChildren();
    for(const entry of matches) {
      const button=document.createElement('button'),small=document.createElement('small');button.type='button';button.dataset.id=entry.id;
      button.setAttribute('aria-pressed',String(entry===selected));button.append(document.createTextNode(entry.name));small.textContent=categoryNames[entry.kind];button.append(small);
      button.addEventListener('click',()=>{focusEntry(entry);if(innerWidth<700)toggleDirectory(false);});el('buildingList').append(button);
    }
    el('resultCount').textContent=matches.length+' 处地点';el('empty').hidden=matches.length>0;
  }
  function focusPhotoEntry(entry) {
    const {w,d}=entry.spec;
    const view=photoBuildings[entry.id].view;
    if(view){
      const p=sitePoint(entry.x,entry.z,entry.spec.yaw,view.u,view.v);
      targetGoal.set(p.x,height(p.x,p.z)+view.y,p.z);
      targetRadius=view.radius;
      azimuth=entry.spec.yaw+view.turn;
      elevation=view.lift;
      return;
    }
    const ground=height(entry.x,entry.z),buildingHeight=entry.top-ground;
    const tall=buildingHeight>Math.max(w,d);
    const radius=Math.max(42,Math.max(w,d)*1.8,buildingHeight*1.94);
    targetGoal.set(entry.x,ground+buildingHeight*(tall?.49:.44),entry.z);
    targetRadius=radius;
    const aspect=innerWidth/Math.max(1,innerHeight);
    const fit=Math.max(1,.78/aspect);
    const eye=new T.Vector3(),aim=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3();
    const boxByPlace=landmarks.filter(e=>e!==entry&&e.kind!=='sport').flatMap(e=>
      e.faces.map(f=>{
        const b=footprintBounds(f);
        return new T.Box3(new T.Vector3(b.minX-.12,height(f.x,f.z),b.minZ-.12),
          new T.Vector3(b.maxX+.12,f.top??e.top,b.maxZ+.12));
      })
    );
    const faceDepth=d*.45,faceWidth=w;
    const heading=entry.spec.yaw,sin=Math.sin(heading),cos=Math.cos(heading);
    const samples=[[-.27,.22],[0,.17],[.27,.22],[-.27,.62],[0,.58],[.27,.62]].map(([offset,y])=>
      new T.Vector3(entry.x+sin*faceDepth+cos*offset*faceWidth,entry.top*y,entry.z+cos*faceDepth-sin*offset*faceWidth)
    );
    let best=Infinity;
    // Prefer the photographed face. Raise or turn the camera when a nearby
    // building would hide the entrance or leave the viewer inside its walls.
    const scales=tall?[1,.88]:aspect<.7?[1,.84,.68]:[1,.84,.68,.55];
    for(const scale of scales)for(const lift of [.23,.38,.55,.73,.93]){
      for(const offset of [.14,-.14,.39,-.39,.68,-.68,.96,-.96]){
        const yaw=heading+offset,dist=radius*fit*scale,flat=dist*Math.cos(lift);
        eye.set(entry.x+Math.sin(yaw)*flat,targetGoal.y+dist*Math.sin(lift),entry.z+Math.cos(yaw)*flat);
        if(boxByPlace.some(box=>box.containsPoint(eye)))continue;
        let score=Math.abs(offset-.14)*.56+(lift-.23)+(1-scale)*1.5;
        for(const sample of samples){
          aim.copy(sample);
          const distance=eye.distanceTo(aim);
          ray.origin.copy(eye);ray.direction.subVectors(aim,eye).normalize();
          if(boxByPlace.some(box=>ray.intersectBox(box,hit)&&hit.distanceTo(eye)<distance-.35))score+=2;
        }
        if(score>=best)continue;
        best=score;azimuth=yaw;elevation=lift;targetRadius=radius*scale;
      }
    }
  }
  function focusEntry(entry,fromTour=false) {
    if(aerial){aerial=null;weather.preview(null);}
    if(innerWidth<700)weather.close();
    if(!fromTour)stopTour();
    detailFocus='main';selectOrbit();selected=entry;
    targetGoal.set(entry.x,Math.min(entry.top*.3+7,19),entry.z);
    targetRadius=Math.max(160,Math.max(entry.spec.w,entry.spec.d)*3.6);
    const photo=photoBuildings[entry.id];
    if(photo)focusPhotoEntry(entry);
    if(entry.id==='doorSouth') { targetGoal.set(entry.x,5.5*gateScale,entry.z);targetRadius=63*gateScale;azimuth=campusAxis.yaw;elevation=.055; }
    if(entry.id==='main') { const p=campusAxis.at(3);targetGoal.set(p.x,10.5,p.z);targetRadius=112;azimuth=campusAxis.yaw;elevation=.14; }
    el('colonnadeView').hidden=entry.id!=='main';el('colonnadeView').textContent='查看广场台阶与柱廊';
    el('displayView').hidden=entry.id!=='main';el('displayView').textContent='查看校训石前立牌';
    el('mottoView').hidden=entry.id!=='main';
    orbitCam.near=entry.id==='doorSouth'?.35:entry.id==='main'||photo?1.5:14;orbitCam.updateProjectionMatrix();
    viewingAxis=false;el('axisView').hidden=entry.id!=='main';el('axisView').textContent='查看完整中轴线';
    el('detailTitle').textContent=entry.name;el('detailKind').textContent=categoryNames[entry.kind];el('detailDescription').textContent=entry.description;
    el('detail').hidden=false;el('card').hidden=true;
    selection.visible=!['doorSouth','main'].includes(entry.id);
    if(selection.visible) {
      const size=Math.max(entry.spec.w,entry.spec.d)*.62;
      const trace=new T.RingGeometry(size,size+.17,80).rotateX(-Math.PI/2);
      const points=trace.attributes.position;
      for(let i=0;i<points.count;i++) {
        const x=entry.x+points.getX(i),z=entry.z+points.getZ(i);
        points.setXYZ(i,x,height(x,z)+.43,z);
      }
      selection.geometry.dispose();
      selection.geometry=trace;
    }
    for(const button of el('buildingList').children)button.setAttribute('aria-pressed',String(button.dataset.id===entry.id));
  }
  function resetView() {
    if(aerial){aerial=null;weather.preview(null);}
    detailFocus='main';orbitCam.near=14;orbitCam.updateProjectionMatrix();
    stopTour();selectOrbit();targetGoal.copy(overview);azimuth=.14;elevation=.98;targetRadius=1050;
    selection.visible=false;selected=null;el('detail').hidden=true;renderList();
  }
  function stopTour() { tourIndex=-1;el('tour').setAttribute('aria-pressed','false');el('tour').textContent='地标巡览';el('tourStatus').hidden=true; }
  function nextStop(now) {
    const entry=landmarks.find(e=>e.id===tourIds[tourIndex]);focusEntry(entry,true);tourAt=now;
    el('tourStatus').textContent='地标巡览 '+(tourIndex+1)+' / '+tourIds.length+' · '+entry.name;
  }
  function updateTour(now) {
    if(tourIndex<0||now-tourAt<6500)return;
    if(++tourIndex>=tourIds.length){stopTour();notify('巡览结束，可继续自由探索。');return;}nextStop(now);
  }
  el('directoryToggle').addEventListener('click',()=>toggleDirectory(el('directory').hidden));
  el('directoryClose').addEventListener('click',()=>toggleDirectory(false));
  el('search').addEventListener('input',renderList);
  el('categories').addEventListener('click',event=>{const button=event.target.closest('[data-category]');if(!button)return;filter=button.dataset.category;for(const b of el('categories').children)b.setAttribute('aria-pressed',String(b===button));renderList();});
  el('clearSearch').addEventListener('click',()=>{el('search').value='';filter='all';for(const b of el('categories').children)b.setAttribute('aria-pressed',String(b.dataset.category==='all'));renderList();el('search').focus();});
  el('reset').addEventListener('click',resetView);
  el('labelsToggle').addEventListener('click',()=>{labelsVisible=!labelsVisible;el('labelsToggle').setAttribute('aria-pressed',String(labelsVisible));refreshMode();});
  el('rotateToggle').addEventListener('click',()=>{autoRotate=!autoRotate;el('rotateToggle').setAttribute('aria-pressed',String(autoRotate));if(autoRotate&&reduceMotion.matches)notify('系统已开启减少动态效果，自转保持暂停。');});
  el('tour').addEventListener('click',()=>{if(tourIndex>=0){stopTour();return;}tourIndex=0;el('tour').setAttribute('aria-pressed','true');el('tour').textContent='停止巡览';el('tourStatus').hidden=false;nextStop(performance.now());});
  el('detailClose').addEventListener('click',()=>{el('detail').hidden=true;selection.visible=false;});
  function showAxis() {
    const entry=landmarks.find(e=>e.id==='main');focusEntry(entry);
    selectOrbit();stopTour();viewingAxis=true;detailFocus='axis';
    orbitCam.near=14;orbitCam.updateProjectionMatrix();
    const p=campusAxis.at(campusAxis.length*.52);targetGoal.set(p.x,3,p.z);targetRadius=281;azimuth=campusAxis.yaw;elevation=.79;
    el('axisView').textContent='查看主楼正面';
  }
  el('axisView').addEventListener('click',()=>viewingAxis?focusEntry(landmarks.find(e=>e.id==='main')):showAxis());
  const aerialSelect=el('aerialSelect');
  for(const view of aerialViews)aerialSelect.append(new Option(`P${view.id} · ${view.name}`,view.id));
  function showAerial(view) {
    if(!view)return;
    weather.close();
    if(!el('directory').hidden)toggleDirectory(false);
    el('detail').hidden=true;el('card').hidden=true;
    stopTour();selected=null;selection.visible=false;viewingAxis=false;detailFocus='aerial';
    aerial=view;aerialSelect.value=String(view.id);
    weather.preview(view.weather);
    const offset=new T.Vector3(...view.eye).sub(targetGoal.fromArray(view.aim));
    orbitTarget.copy(targetGoal);
    radius=targetRadius=offset.length();
    azimuth=Math.atan2(offset.x,offset.z);elevation=Math.asin(offset.y/radius);
    orbitCam.near=1;orbitCam.updateProjectionMatrix();
    selectOrbit();
  }
  el('aerialToggle').addEventListener('click',()=>showAerial(aerialViews[0]));
  aerialSelect.addEventListener('change',()=>showAerial(aerialViews[Number(aerialSelect.value)-1]));
  el('exitAerial').addEventListener('click',resetView);
  function showMottoView() {
    weather.close();
    if(!el('directory').hidden)toggleDirectory(false);
    focusEntry(landmarks.find(e=>e.id==='main'));
    detailFocus='motto';
    const aim=campusAxis.at(mottoFrame.aim);
    const length=mottoFrame.stand-mottoFrame.aim,drop=mottoFrame.eye-mottoFrame.aimY;
    targetGoal.set(aim.x,mottoFrame.aimY,aim.z);
    targetRadius=Math.hypot(length,drop);
    azimuth=campusAxis.yaw;
    elevation=Math.atan2(drop,length);
    orbitCam.near=.3;orbitCam.updateProjectionMatrix();
    el('detail').hidden=true;
    refreshMode();
  }
  el('mottoView').addEventListener('click',showMottoView);
  el('exitMotto').addEventListener('click',()=>focusEntry(landmarks.find(e=>e.id==='main')));
  el('walkMotto').addEventListener('click',requestWalk);
  el('walkMotto').hidden=!pointerAvailable;
  function showColonnade() {
    const entry=landmarks.find(e=>e.id==='main');focusEntry(entry);detailFocus='colonnade';
    const compact=innerWidth<700,p=campusAxis.at(campusAxis.colonnade-1.5,compact?0:-3);targetGoal.set(p.x,3.57+podiumTop,p.z);targetRadius=27;azimuth=campusAxis.yaw+(compact?0:-.62);elevation=compact?.025:-.055;
    orbitCam.near=.35;orbitCam.updateProjectionMatrix();
    el('detailTitle').textContent='主楼前弧形柱廊';el('detailDescription').textContent='双排凹槽立柱、叶饰柱头、错缝石砌基座与弧形叠层檐口，按用户近景照片细化；拖拽可从廊下检查构件。';
    el('colonnadeView').textContent='返回主楼正面';
  }
  function showSteps(){
    focusEntry(landmarks.find(e=>e.id==='main'));detailFocus='steps';
    const compact=innerWidth<700,p=campusAxis.at(30.9,1.8);
    targetGoal.set(p.x,2.55,p.z);targetRadius=compact?24:18.6;
    azimuth=-.49;elevation=-.038;
    orbitCam.near=.35;orbitCam.updateProjectionMatrix();
    el('detailTitle').textContent='主楼前台阶与柱廊广场';
    el('detailDescription').textContent='从主楼前停车平台沿弧形石阶下行，经过下沉广场，登上柱廊前的矮台阶。可从上层平台开始漫游。';
    el('colonnadeView').textContent='查看柱廊近景';
  }
  el('colonnadeView').addEventListener('click',()=>{
    if(detailFocus==='steps')showColonnade();
    else if(detailFocus==='colonnade')focusEntry(landmarks.find(e=>e.id==='main'));
    else showSteps();
  });
  function showDisplay() {
    focusEntry(landmarks.find(e=>e.id==='main'));detailFocus='display';
    targetGoal.set(displayCenter.x,2.1,displayCenter.z);targetRadius=22;azimuth=campusAxis.yaw;elevation=.08;
    orbitCam.near=.25;orbitCam.updateProjectionMatrix();
    el('detailTitle').textContent='校训石前纪念立牌';el('detailDescription').textContent='展示区位于校训石南侧。红色齿轮拱两侧是 1985 与 2026 年份底座，中间是翻开的 HIT 书本，两侧可步行绕往校训石。';
    el('displayView').textContent='返回主楼正面';
  }
  el('displayView').addEventListener('click',()=>detailFocus==='display'?focusEntry(landmarks.find(e=>e.id==='main')):showDisplay());
  el('walkHere').disabled=!pointerAvailable;
  el('walkHere').addEventListener('click',()=>{
    if(!selected)return;stopTour();
    const atDisplay=detailFocus==='display',atSteps=detailFocus==='steps',focus=atDisplay?displayCenter:selected.spec;
    const view=photoBuildings[selected.id]?.view;
    const entrance=atSteps?campusAxis.at(51.0):view?sitePoint(focus.x,focus.z,focus.yaw,view.u,view.v):focus;
    let safe=null;
    if(atSteps){
      const approach=campusAxis.at(30.3);
      if(!occupied(approach.x,approach.z))safe=approach;
    }
    if(atDisplay) {
      const approach=campusAxis.at(displayLayout.plazaEnd+3);
      if(!occupied(approach.x,approach.z))safe=approach;
    }
    if(view){
      const approach=sitePoint(focus.x,focus.z,focus.yaw,view.u,view.approach);
      if(!occupied(approach.x,approach.z))safe=approach;
    }
    const firstRadius=atDisplay?8:Math.max(focus.w,focus.d)*.55+4;
    for(let r=firstRadius;r<130&&!safe;r+=5)for(let i=0;i<24;i++){const a=i*Math.PI/12,x=focus.x+Math.sin(a)*r,z=focus.z+Math.cos(a)*r;if(!occupied(x,z)){safe={x,z};break;}}
    if(!safe){notify('附近没有找到可用落脚点，请从南门开始漫游。');return;}
    walkCam.position.set(safe.x,walkingHeight(safe.x,safe.z)+eyeHeight,safe.z);
    walkCam.lookAt(entrance.x,walkingHeight(entrance.x,entrance.z)+eyeHeight,entrance.z);
    el('detail').hidden=true;requestWalk();
  });
  function showReference() {if(document.pointerLockElement===canvas)controls.unlock();lastFocus=document.activeElement;el('reference').showModal();}
  el('referenceToggle').addEventListener('click',showReference);el('fallbackMap').addEventListener('click',showReference);
  el('referenceClose').addEventListener('click',()=>el('reference').close());
  el('reference').addEventListener('close',()=>lastFocus?.focus());
  el('reference').addEventListener('click',e=>{if(e.target===el('reference'))el('reference').close();});
  let pointerStart=null,pointerTravel=0,pinching=false,pinchDistance=0;
  const touchPoints=new Map();
  canvas.addEventListener('pointerdown',e=>{
    pointerStart={x:e.clientX,y:e.clientY};pointerTravel=0;
    if(e.pointerType==='touch'){touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchPoints.size===2){pinching=true;cancelDrag();const [a,b]=[...touchPoints.values()];pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);}}
  });
  canvas.addEventListener('pointermove',e=>{
    if(pointerStart)pointerTravel=Math.max(pointerTravel,Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y));
    if(touchPoints.has(e.pointerId)){touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchPoints.size===2 && mode==='orbit'){const [a,b]=[...touchPoints.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(d>5 && pinchDistance>5)zoomBy(pinchDistance/d);pinchDistance=d;}}
  });
  for(const type of ['pointerup','pointercancel'])canvas.addEventListener(type,e=>{touchPoints.delete(e.pointerId);if(!touchPoints.size)setTimeout(()=>pinching=false,80);});
  canvas.addEventListener('click',event=>{
    if(!started||mode!=='orbit'||pointerTravel>7||pinching)return;
    const rect=canvas.getBoundingClientRect(),point=new T.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1),picker=new T.Raycaster();
    picker.setFromCamera(point,orbitCam);const hit=picker.intersectObjects(rayMeshes,false)[0];
    if(hit)focusEntry(hit.object.userData.landmark);
  });
  canvas.addEventListener('keydown',event=>{
    if(mode!=='orbit')return;
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-','='].includes(event.key))event.preventDefault();
    if(event.key==='ArrowLeft')azimuth-=.1;if(event.key==='ArrowRight')azimuth+=.1;
    const minElevation=['steps','colonnade','motto'].includes(detailFocus)?-.18:.04;
    if(event.key==='ArrowUp')elevation=clamp(elevation+.08,minElevation,1.39);if(event.key==='ArrowDown')elevation=clamp(elevation-.08,minElevation,1.39);
    if(event.key==='Home')resetView();if(event.key==='+'||event.key==='=')zoomBy(.82);if(event.key==='-')zoomBy(1/.82);
  });
  // 自动巡览不能与手动漫游争用相机。
  el('walk').addEventListener('click',stopTour);el('orbit').addEventListener('click',stopTour);
  renderList();
  el('startSouthGate').addEventListener('click',()=>focusEntry(landmarks.find(e=>e.id==='doorSouth')));
  el('startMainAxis').addEventListener('click',showAxis);
  function openHash() {
    if(location.hash==='#south-gate')focusEntry(landmarks.find(e=>e.id==='doorSouth'));
    if(location.hash==='#main')focusEntry(landmarks.find(e=>e.id==='main'));
    if(location.hash==='#main-axis')showAxis();
    if(location.hash==='#motto')showMottoView();
    if(location.hash==='#colonnade')showColonnade();
    if(location.hash==='#main-steps')showSteps();
    if(location.hash==='#display')showDisplay();
    const aerialId=location.hash.match(/^#aerial-([1-9])$/);
    if(aerialId)showAerial(aerialViews[Number(aerialId[1])-1]);
    const photoId=location.hash.slice(1);
    const photoEntry=Object.hasOwn(photoBuildings,photoId)&&landmarks.find(e=>e.id===photoId);
    if(photoEntry)focusEntry(photoEntry);
  }
  window.addEventListener('hashchange',openHash);openHash();
  window.__campus={treeAudit:campusTrees.audit,get state(){return {mode,started,count:landmarks.length,selected:selected?.id,aerial:aerial?.id,tourIndex,autoRotate,labelsVisible,camera:orbitCam.position.toArray(),walkPosition:walkCam.position.toArray(),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,quality:{...rendering.quality,compactRendering,pixelRatio:renderer.getPixelRatio(),nearTrees:campusTrees.nearCount},weather:weather.state};},project(id){const e=landmarks.find(e=>e.id===id);if(!e)return null;const p=new T.Vector3(e.x,e.top*.55,e.z).project(orbitCam);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};}};

  // ── 主循环 ── 渲染跟随屏幕刷新率；物理累加到固定的 1/60 秒步长。
  function frameAboveDetail() {
    if(aerial){
      const vertical=Math.tan(T.MathUtils.degToRad(aerial.fov/2))*Math.max(1,aerial.aspect/orbitCam.aspect);
      const lens=T.MathUtils.radToDeg(2*Math.atan(vertical));
      if(orbitCam.fov!==lens||orbitCam.view?.enabled){
        orbitCam.fov=lens;orbitCam.clearViewOffset();
      }
      return;
    }
    if(detailFocus==='motto'){
      const vertical=Math.max(Math.tan(T.MathUtils.degToRad(mottoFrame.fov/2)),.218/orbitCam.aspect);
      const lens=T.MathUtils.radToDeg(2*Math.atan(vertical));
      if(orbitCam.fov!==lens||orbitCam.view?.enabled){
        orbitCam.fov=lens;
        orbitCam.clearViewOffset();
      }
      return;
    }
    const view=photoBuildings[selected?.id]?.view;
    if(innerWidth<700&&view&&radius<view.radius*1.5&&!el('detail').hidden){
      const offset=Math.round(innerHeight*.135);
      const lens=view.mobileFit?60:48;
      if(!orbitCam.view?.enabled||orbitCam.view.fullWidth!==innerWidth||
         orbitCam.view.fullHeight!==innerHeight||orbitCam.fov!==lens){
        orbitCam.fov=lens;
        orbitCam.setViewOffset(innerWidth,innerHeight,0,offset,innerWidth,innerHeight);
      }
    }else if(orbitCam.view?.enabled||orbitCam.fov!==42){
      orbitCam.fov=42;
      orbitCam.clearViewOffset();
    }
  }
  let lastCompact=null;
  function resize() {
    const w=Math.max(1,innerWidth), h=Math.max(1,innerHeight);
    const compact=w<700;
    if(detailFocus==='colonnade'&&compact!==lastCompact) {
      const p=campusAxis.at(campusAxis.colonnade-1.5,compact?0:-3);targetGoal.set(p.x,3.57+podiumTop,p.z);
      azimuth=campusAxis.yaw+(compact?0:-.62);elevation=compact?.025:-.055;
    }
    lastCompact=compact;
    if(w<700&&!el('weatherPanel').hidden)el('detail').hidden=true;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,compactRendering?1:1.65));
    renderer.setSize(w,h);
    rendering.resize(w,h);
    for(const camera of [walkCam,orbitCam]) {
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
  }
  window.addEventListener('resize',resize);
  resize();
  refreshMode();
  el('startOrbit').disabled=false;
  el('startSouthGate').disabled=false;
  el('startMainAxis').disabled=false;
  el('startWalk').disabled=el('walk').disabled=!pointerAvailable;
  el('boot').hidden=pointerAvailable;
  if(!pointerAvailable) el('boot').textContent='当前设备可使用触摸俯瞰。第一人称需要支持鼠标锁定的桌面浏览器。';

  // 防止首次射线拾取发生在第一帧渲染前，确保所有建筑世界矩阵已经生效。
  scene.updateMatrixWorld(true);
  let previous=performance.now(), lastMap=-Infinity;
  function frame(now) {
    const elapsed=clamp((now-previous)/1000,0,.1);
    previous=now;
    if(locked()) {
      accumulator+=elapsed;
      while(accumulator>=fixedStep) {
        walkStep(fixedStep);
        accumulator-=fixedStep;
      }
      updateTarget();
    } else {
      accumulator=0;
    }
    if(mode==='orbit') {
      if(autoRotate && dragId===null && now-dragEndedAt>850 && !reduceMotion.matches) azimuth+=elapsed*(started ? .075 : .042);
      orbitTarget.lerp(targetGoal,reduceMotion.matches?1:1-Math.exp(-4*elapsed));
      radius=T.MathUtils.lerp(radius,targetRadius,reduceMotion.matches?1:1-Math.exp(-8*elapsed));
      updateTour(now);
      const fit=fitDistance();
      const r=radius*fit, flat=r*Math.cos(elevation);
      orbitCam.position.set(orbitTarget.x+Math.sin(azimuth)*flat,
                            orbitTarget.y+r*Math.sin(elevation),
                            orbitTarget.z+Math.cos(azimuth)*flat);
      if(['colonnade','steps'].includes(detailFocus)){
        orbitCam.position.y=Math.max(walkingHeight(orbitCam.position.x,orbitCam.position.z)+.55,orbitCam.position.y);
      }
      frameAboveDetail();
      orbitCam.lookAt(orbitTarget);
      if(aerial)orbitCam.rotateZ(T.MathUtils.degToRad(aerial.roll));
      orbitCam.updateMatrixWorld();
      updateLabels();
    }
    if(now-lastMap>64) {
      updateMap();
      lastMap=now;
    }
    const nearGate=mode==='orbit'?selected?.id==='doorSouth'&&radius<100:Math.hypot(walkCam.position.x-campusAxis.end.x,walkCam.position.z-campusAxis.end.z)<42;
    const nearMain=mode==='orbit'?selected?.id==='main'&&!viewingAxis&&radius<160:Math.hypot(walkCam.position.x-campusAxis.origin.x,walkCam.position.z-campusAxis.origin.z)<82;
    const columnCenter=campusAxis.at(campusAxis.colonnade);
    const nearColumn=mode==='orbit'?selected?.id==='main'&&['steps','colonnade'].includes(detailFocus):Math.hypot(walkCam.position.x-columnCenter.x,walkCam.position.z-columnCenter.z)<26;
    const nearDisplay=mode==='orbit'?selected?.id==='main'&&detailFocus==='display':Math.hypot(walkCam.position.x-displayCenter.x,walkCam.position.z-displayCenter.z)<17;
    const detailArea=nearDisplay?'display':nearGate?'gate':nearColumn?'colonnade':nearMain?'main':false;
    const activeCamera=mode==='orbit'?orbitCam:walkCam;
    const fit=mode==='orbit'?fitDistance():1;
    if(campusTrees.update(activeCamera.position,reduceMotion.matches?0:now/1000)) rendering.invalidateShadows();
    weather.update(elapsed,activeCamera,detailArea,mode,{
      near:mode==='orbit'?Math.max(490,radius+170)*fit:285,
      far:mode==='orbit'?Math.max(1560,radius+850)*fit:1100
    });
    rendering.render(activeCamera,detailArea);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
