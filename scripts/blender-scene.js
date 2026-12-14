import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildTreeModels } from '../src/tree-models.js';
import { plantCampusTrees } from '../src/tree-planting.js';
import { aerialViews } from '../src/aerial-views.js';

const treeNames={plane:'悬铃木',avenue:'行道阔叶树',courtyard:'庭院树',pine:'松树',
  autumnBroad:'秋色阔叶树',autumnGold:'秋色金叶树',autumnSparse:'秋色疏枝树'};

export async function writeBlenderScene(T,source){
  const target=new T.Scene(), categories=new Map(), groups=new Map(), materials=new Map();
  target.name='哈工大威海校园';
  const matrix=new T.Matrix4(), transform=new T.Object3D();
  function group(layer,name,pivot,properties={}){
    if(!categories.has(layer)){
      const category=new T.Group();category.name=layer;category.userData={collection:layer};
      target.add(category);categories.set(layer,category);
    }
    if(!name)return categories.get(layer);
    const key=layer+'/'+name;
    if(!groups.has(key)){
      const object=new T.Group();object.name=name;
      object.userData=properties;
      if(pivot)object.position.set(...pivot);
      groups.set(key,object);categories.get(layer).add(object);
    }
    return groups.get(key);
  }
  function material(original,color){
    const key=original.uuid+(color?color.getHexString():'');
    if(materials.has(key))return materials.get(key);
    const result=original.isMeshStandardMaterial?original.clone():new T.MeshStandardMaterial({
      color:original.color,vertexColors:original.vertexColors,map:original.map,
      side:original.side,alphaTest:original.alphaTest,transparent:original.transparent,
      opacity:original.opacity,roughness:original.isMeshPhongMaterial?.82:.93,
    });
    if(color)result.color.multiply(color);
    result.userData={...original.userData};
    const surface=original.userData.blenderSurface;
    result.name=original.name||`${surface??(original.userData.water?'水材质':original.map?'贴图材质':'材质')} · ${result.color.getHexString()}`;
    materials.set(key,result);
    return result;
  }
  function addMesh(parent,geometry,sourceMaterial,name,worldMatrix=undefined,color=undefined){
    const mapped=Array.isArray(sourceMaterial)?sourceMaterial.map(m=>material(m,color)):material(sourceMaterial,color);
    const object=new T.Mesh(geometry,mapped);
    object.name=name;
    if(worldMatrix){
      worldMatrix.decompose(object.position,object.quaternion,object.scale);
      object.position.sub(parent.position);
    }
    parent.add(object);return object;
  }
  function ownerGroup(owner){
    return group(owner.kind==='sport'?'运动场地':'校园建筑',owner.name,[owner.x,0,owner.z],
      {landmark_id:owner.id,category:owner.kind,description:owner.description});
  }

  source.scene.updateMatrixWorld(true);
  for(const object of source.scene.children){
    if(!object.isMesh||!object.geometry?.getAttribute('position')?.count)continue;
    const {layer,part,landmark,layoutOrigin}=object.userData;
    const parent=landmark&&layer!=='主楼中轴景观'?ownerGroup(landmark):
      group(layer??'园林',part??'铺装与附属设施',layoutOrigin?[layoutOrigin[0],0,layoutOrigin[1]]:undefined);
    const name=part??landmark?.name??'网格';
    if(object.isInstancedMesh){
      const color=new T.Color(), instance=new T.Matrix4();
      for(let i=0;i<object.count;i++){
        object.getMatrixAt(i,instance);
        if(object.instanceColor)object.getColorAt(i,color);
        matrix.multiplyMatrices(object.matrixWorld,instance);
        addMesh(parent,object.geometry,object.material,`${name} ${i+1}`,matrix,object.instanceColor?color:undefined);
      }
    }else addMesh(parent,object.geometry,object.material,name,object.matrixWorld);
  }

  const windowsByBuilding=new Map();
  for(const [x,y,z,w,h,d,yaw,entry] of source.windowPieces){
    if(!windowsByBuilding.has(entry))windowsByBuilding.set(entry,[]);
    transform.position.set(x-entry.x,y,z-entry.z);
    transform.rotation.set(0,yaw,0);transform.scale.set(w,h,d);transform.updateMatrix();
    windowsByBuilding.get(entry).push(source.boxGeometry.clone().applyMatrix4(transform.matrix));
  }
  for(const [entry,parts] of windowsByBuilding){
    addMesh(ownerGroup(entry),mergeGeometries(parts),source.windows,'立面窗格');
    parts.forEach(g=>g.dispose());
  }

  const {models,updateTextures}=buildTreeModels({value:0});
  const {sites}=plantCampusTrees(T,models,source);
  for(let i=0;i<120;i++){
    updateTextures();
    if(Object.values(models).every(model=>model.far[1].material.map))break;
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  const prototypes=group('树种近景母版');
  for(const [i,[form,model]] of Object.entries(models).entries()){
    const prototype=new T.Group();prototype.name=treeNames[form]??form;
    prototype.position.set(i*5,0,0);
    prototype.userData={tree_form:form};
    prototypes.add(prototype);
    for(const [index,part] of model.near.entries())addMesh(prototype,part.geometry,part.material,index?'树叶':'枝干');
  }
  for(const [i,site] of sites.entries()){
    const woodland=site.z>230?'南门与桃苑':site.z>155?'双湖与体育场':site.z>75?'主楼与广场':
      site.z>-90?'中区庭院':site.x<-110?'西区坡地':'北区教学区';
    const parent=group('树木',site.street??woodland);
    const tree=new T.Group();tree.name=`${treeNames[site.form]} ${String(i+1).padStart(4,'0')}`;
    tree.userData={tree_form:site.form,street:site.street??'',campus_tree:i+1};
    site.matrix.decompose(tree.position,tree.quaternion,tree.scale);
    parent.add(tree);
    for(const [index,part] of models[site.form].far.entries())addMesh(tree,part.geometry,part.material,index?'树叶':'枝干');
  }

  const cameras=group('机位');
  const viewpoints=[
    {name:'全校总览',eye:[110,480,658],aim:[-14,7,48],fov:43,aspect:16/10,roll:0,weather:{minutes:855}},
    ...aerialViews.map(v=>({...v,name:`P${v.id} · ${v.name}`})),
    {name:'主楼台阶近景',eye:[64.61,1.843,178.25],aim:[73.35,2.55,161.85],fov:42,aspect:16/10,roll:0},
    {name:'主楼台阶侧视',eye:[43.5,6.4,149.7],aim:[71,1.12,174.9],fov:43,aspect:118/72,roll:0},
    {name:'研学楼西立面近景',eye:[64.57,20.98,270.18],aim:[120.5,11.9,264],fov:42,aspect:16/10,roll:0},
  ];
  for(const v of viewpoints){
    const camera=new T.PerspectiveCamera(v.fov,v.aspect,.12,4100);
    camera.name=v.name;camera.position.fromArray(v.eye);camera.lookAt(new T.Vector3(...v.aim));
    camera.rotateZ(T.MathUtils.degToRad(v.roll));
    camera.userData={source_aspect:v.aspect,source_weather:v.weather?.type??'clear',source_minutes:v.weather?.minutes??840};
    cameras.add(camera);
  }
  const buffer=await new GLTFExporter().parseAsync(target,{binary:true,onlyVisible:false,maxTextureSize:2048});
  const response=await fetch('/campus',{method:'POST',body:buffer});
  if(!response.ok)throw new Error(await response.text());
}
