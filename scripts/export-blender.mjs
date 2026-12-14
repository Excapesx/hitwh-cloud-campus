import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const target=resolve(process.argv[2]??'output/campus-transfer.glb');
const port=Number(process.argv[3]??49185);
await mkdir(dirname(target),{recursive:true});

function change(code,marker,replacement){
  if(!code.includes(marker))throw new Error('Campus exporter could not find '+marker);
  return code.replace(marker,replacement);
}

// Extract the shared scene builders before rendering and interaction setup.
// Metadata below is applied to the export bundle only.
function exportScene(app){
  const start=app.indexOf('  const mat = ');
  const end=app.indexOf('  const temp = new T.Object3D();',start);
  if(start===-1||end===-1)throw new Error('Campus model entry points moved');
  let code=app.slice(start,end);
  code=change(code,'buildCampus({T,m,mesh','buildCampus({T,m,scene,mesh');
  code=change(code,'function windows(x,','function windows(entry,x,');
  code=change(code,'    windows(x,','    windows(entry,x,');
  code=change(code,'windowPieces.push([p.x,wy,p.z,ww,wh,.15,yaw]);','windowPieces.push([p.x,wy,p.z,ww,wh,.15,yaw,entry]);');
  code=change(code,'windowPieces.push([p.x,wy,p.z,.15,wh,Math.min(2.45,d/sideCount*.53),yaw]);',
    'windowPieces.push([p.x,wy,p.z,.15,wh,Math.min(2.45,d/sideCount*.53),yaw,entry]);');
  return `import * as T from 'three';
    import {height} from './campus-data.js';
    import {sitePoint,footprintBounds} from './footprint.js';
    import {buildTerrain,buildCampus} from './model.js';
    import {surfaceMaterial} from './realism.js';
    import {createGrassMaterials} from './grass.js';
    import {writeBlenderScene} from '../scripts/blender-scene.js';
    const scene=new T.Scene(), renderer={capabilities:{getMaxAnisotropy:()=>8}}, compactRendering=false;
    async function run(){
      ${code}
      await writeBlenderScene(T,{scene,landmarks,windowPieces,boxGeometry,windows:m.windows,roads,walkways,colliders});
    }
    run().then(()=>document.body.textContent='校园模型已导出').catch(async error=>{
      document.body.textContent=error.stack??String(error);
      await fetch('/error',{method:'POST',body:error.stack??String(error)});
    });
  `;
}

function tagModel(code){
  code=change(code,'scene.add(...buildSurroundings({T,mesh},outline,coastLine));',`
    for(const [i,obj] of scene.children.entries())Object.assign(obj.userData,{layer:'地形',part:['校园地形底座','校园高程网格','地形边缘'][i]});
    const before=scene.children.length;
    scene.add(...buildSurroundings({T,mesh},outline,coastLine));
    for(const [i,obj] of scene.children.slice(before).entries())Object.assign(obj.userData,{
      layer:i===0?'水面':'校外背景',part:['近海','外围山体','海岸码头','海岸码头','海岸码头','海岸码头','海岸码头','山顶地标','山顶地标','外围建筑','外围屋顶'][i]??'背景',
    });`);
  code=change(code,'  const roads=[];',`  const roads=[];
    const tag=(index,layer,part,owner)=>{for(const obj of c.scene.children.slice(index)){
      obj.userData.layer??=layer;obj.userData.part??=part;if(owner)obj.userData.landmark??=owner;
    }};
    let roadName='';`);
  code=change(code,'    mesh(geo,mat,0,0,0,false);',`
    const obj=mesh(geo,mat,0,0,0,false);
    Object.assign(obj.userData,{layer:lift===.34?'园路':'道路',part:roadName||'园路'});
    if(material.userData.blenderSurface)mat.userData.blenderSurface=material.userData.blenderSurface;`);
  code=code.replaceAll('  for(const line of roadLines) {','  for(const line of roadLines) {\n    roadName=line.name;');
  code=change(code,'  const walkways=paths.map','  roadName="校园步行道";\n  const walkways=paths.map');
  code=change(code,'  for(const [width,surface,points] of gardenPaths)', '  roadName="花园步道";\n  for(const [width,surface,points] of gardenPaths)');
  code=change(code,'function lake({points,level})','function lake({name,points,level})');
  code=change(code,'    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,0,p.z)),true,\'centripetal\');',
    '    const offset=c.scene.children.length;\n    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p.x,0,p.z)),true,\'centripetal\');');
  code=change(code,'mesh(geo,pondWater,0,level,0,false);','mesh(geo,pondWater,0,level,0,false);tag(offset,"水面",name);');
  code=change(code,'  mesh(mergeGeometries(hedgeParts)', '  const hedgeOffset=c.scene.children.length;\n  mesh(mergeGeometries(hedgeParts)');
  code=change(code,'  hedgeParts.forEach','  tag(hedgeOffset,"园林","低矮绿篱");\n  hedgeParts.forEach');
  code=change(code,'  mesh(mergeGeometries(solarParts)', '  const solarOffset=c.scene.children.length;\n  mesh(mergeGeometries(solarParts)');
  code=change(code,'  solarParts.forEach','  tag(solarOffset,"园林","太阳能板");\n  solarParts.forEach');
  code=change(code,'  for(const spec of buildings) {','  for(const spec of buildings) {\n    const offset=c.scene.children.length;');
  code=change(code,'  }\n  return {field:fieldEntries[0],roads,walkways};',
    '    tag(offset,kind==="sport"?"运动场地":"校园建筑",name,entry);\n  }\n  return {field:fieldEntries[0],roads,walkways};');
  return code;
}

function tagAxis(code){
  code=change(code,'  function emit(geometry,','  let part="主楼主体";\n  function emit(geometry,');
  code=change(code,'const key=`${material.uuid}-${cast}-${selectable}`;','const key=`${part}-${material.uuid}-${cast}-${selectable}`;');
  code=change(code,'{material,cast,selectable,parts:[]}','{material,cast,selectable,part,parts:[]}');
  code=change(code,'  const edging=','  part="主楼前庭";\n  const edging=');
  code=change(code,'  buildMainForecourt({T,','  part="弧形石阶与广场";\n  buildMainForecourt({T,');
  code=change(code,'  const stallPaint=','  part="停车位与车辆";\n  const stallPaint=');
  code=change(code,'  const sunCenter=','  part="太阳纹广场";\n  const sunCenter=');
  code=change(code,'  buildColonnade({T,','  part="弧形柱廊";\n  buildColonnade({T,');
  code=change(code,'  const promenadeStart=','  part="中轴步道与校训石";\n  const promenadeStart=');
  code=change(code,'  buildCommemorativeDisplay({T,','  part="纪念立牌";\n  buildCommemorativeDisplay({T,');
  code=change(code,'for(const {material,cast,selectable,parts} of buckets.values())','for(const {material,cast,selectable,part,parts} of buckets.values())');
  return change(code,'    if(selectable)registerMesh(object,entry);else object.userData.axisLandscape=true;',
    '    if(selectable)registerMesh(object,entry);else Object.assign(object.userData,{layer:"主楼中轴景观",part,layoutOrigin:[entry.x,entry.z]});');
}

const result=await build({absWorkingDir:root,entryPoints:['src/app.js'],bundle:true,write:false,format:'iife',
  plugins:[{name:'campus-transfer',setup(bundle){
    bundle.onLoad({filter:/[\\/]src[\\/](app|model|main-axis|realism|grass)\.js$/},async ({path})=>{
      const code=(await readFile(path,'utf8')).replace(/\r\n/g,'\n');
      const name=basename(path);
      const contents=name==='app.js'?exportScene(code):name==='model.js'?tagModel(code):name==='main-axis.js'?tagAxis(code):
        name==='grass.js'?change(code,'    return surface;',
          '    surface.map=tile;\n    surface.userData.blenderGrass=pitch?"pitch":"grass";\n    return surface;'):
          change(code,'  return material;','  material.userData.blenderSurface=kind;\n  return material;');
      return {loader:'js',contents};
    });
  }}],
});
const html='<!doctype html><meta charset="utf-8"><body>正在导出校园模型<script>'+
  result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>';
const server=createServer(async(req,res)=>{
  if(req.method==='GET'){
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.end(html);
    return;
  }
  try{
    const chunks=[];
    for await(const chunk of req)chunks.push(chunk);
    const data=Buffer.concat(chunks);
    if(req.url==='/error')throw new Error(data.toString());
    await writeFile(target,data);
    console.log('Campus GLB written',target,data.length);
    res.end('ok');
  }catch(error){
    console.error(error);process.exitCode=1;
    res.writeHead(500);res.end(String(error));
  }
  server.close();
});
server.listen(port,'127.0.0.1',()=>console.log('Campus source exporter',port));
