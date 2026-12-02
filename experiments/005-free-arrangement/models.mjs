import {configureRoseFinish39,roseFinishUniforms39,installRoseFinish39} from './rose-finish-v39.mjs';
import {pruningState} from './pruning-state-v37.mjs';
import {limitJasmineOrganContact,disposeJasmineContact} from './jasmine-contact-v28.mjs';
import {limitJasmineSelfContact} from './jasmine-self-contact-v24.mjs';
import {limitTulipSelfContact} from './tulip-self-contact-v16.mjs';
import {ceramicMaterial} from './still-life-materials.mjs';
import {buildOrganRig,applyOrganFlex,flexCopy,flexSignature} from './organ-flex.mjs';
import * as T from'three';
import{decodeRose}from'../004-living-rose/deform.mjs';
import{installCacheShader}from'../004-living-rose/hybrid-surface-v11.mjs';
import{leafUniforms,leafProfile}from'../004-living-rose/leaf-surface-v13.mjs';
import{disposeLaminaMaps}from'../004-living-rose/material-variation-v10.mjs';
import{roseMaterial}from'./rose-material.generated.mjs';
import{VASE,vaseDefinition,outerRadius,sampleRig,pose}from'./physics.mjs';import{clipGeometry}from'./cut.mjs';
export const catalog={forgetmenot:{name:"勿忘我",latin:"Myosotis sylvatica",meaning:"铭记",description:"蓝色五裂小花围着黄色花喉，细枝上留一份铭记。"},hydrangea:{name:'绣球',latin:'Hydrangea macrophylla',meaning:'相聚',description:'雾蓝萼片层叠成团，枝枝相连，留一枝相聚。'},iris:{name:'鸢尾',latin:'Iris',meaning:'期许',description:'蓝紫色内瓣向上舒展，黄色斑纹点亮下垂外瓣，留一枝期许。'},chamomile:{name:'洋甘菊',latin:'Matricaria chamomilla',meaning:'安宁',description:'细枝托起白色小花与金黄色花心，留一枝安宁。'},sunflower:{name:'向日葵',latin:'Helianthus annuus',meaning:'向阳',description:'金黄的舌状小花围拢螺旋花盘，留一枝向阳。'},calla:{name:'马蹄莲',latin:'Zantedeschia aethiopica',meaning:'澄澈',description:'象牙白佛焰苞卷合成杯，托起金黄肉穗花序，留一枝澄澈。'},jasmine:{name:'茉莉',latin:'Jasminum sambac',meaning:'莫离',description:'重瓣白花、花苞与成对的卵形叶，留一枝莫离的心意。'},tulip:{name:'郁金香',latin:'Tulipa',meaning:'心动',description:'单瓣杯形与舒展长叶，一枝轻柔的心动。'},rose:{name:'粉色月季',latin:'Garden rose',meaning:'珍惜',description:'层层舒展的粉色重瓣。修去多余枝叶，为它留出呼吸的空间。'},eucalyptus:{name:'尤加利',latin:'Eucalyptus',meaning:'陪伴',description:'灰绿色的圆叶与纤细枝条，让花朵之间有轻盈的连接。'},cylinder:{name:'砂陶长颈瓶',latin:'Earthen bud vase',meaning:'守候',description:'修长的砂陶轮廓与收束的瓶口。'},vase:{name:'素白陶瓶',latin:'Ceramic vase',meaning:'承托',description:'圆润的瓶身，微收的窄口。内壁与瓶底共同承托花枝。'}};
export function makeVase(type=VASE.id){
 const definition=vaseDefinition(type),radius=y=>outerRadius(y,definition);
 const profile=[new T.Vector2(.00002,0),new T.Vector2(radius(0),0)];
 for(let k=1;k<=128;k++){const y=k/128*definition.height;profile.push(new T.Vector2(radius(y),y));}
 profile.push(new T.Vector2(radius(definition.height)-definition.wall,definition.height));
 for(let k=127;k>=0;k--){const y=definition.floor+(definition.height-definition.floor)*k/128;profile.push(new T.Vector2(radius(y)-definition.wall,y));}
 profile.push(new T.Vector2(.00002,definition.floor),new T.Vector2(.00002,0));
 const g=new T.LatheGeometry(profile,128),color=[];
 for(let segment=0;segment<=128;segment++)for(let j=0;j<profile.length;j++){color.push(1,1,1);}
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));
 const m=ceramicMaterial(g,profile,definition);
 const mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=catalog[type].name;mesh.userData.vase=true;mesh.userData.vaseType=type;return mesh;
}
function sourceGeometry(s){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(s.restPosition.slice(),3));g.setAttribute('normal',new T.BufferAttribute(s.restNormal.slice(),3));g.setAttribute('uv',new T.BufferAttribute(s.uvArray.slice(),2));g.setIndex(new T.BufferAttribute(s.indices.slice(),1));return g;}
function rootAt(s,t=0){const p=s.restPosition,uv=s.uvArray,r=[];for(let i=0;i<p.length/3;i++)if(Math.abs(uv[i*2+1]-t)<1e-5&&uv[i*2]<.999)r.push(new T.Vector3(p[i*3],p[i*3+1],p[i*3+2]));return r.reduce((a,b)=>a.add(b),new T.Vector3()).multiplyScalar(1/Math.max(1,r.length));}
export async function loadRose(renderer){const loader=new T.TextureLoader(),textures=new Map(),files=[];for(const n of['petal-colour','petal-normal','petal-roughness','petal-transmission','leaf-colour','leaf-normal','leaf-roughness','stem-colour','stem-normal','stem-roughness','prickle-colour'])files.push([n,'tissue-v11/'+n+'.png']);for(const n of['normal','roughness'])files.push(['foliage-'+n,'foliage-v13/leaf-'+n+'.png']);files.push(['petal-finish26','finish-v26/petal-roughness.png']);for(const v of[0,1]){files.push(['leaf28-colour-'+v,'tissue-v28/leaf-colour-'+v+'.png']);for(const n of['normal','roughness'])files.push(['leaf27-'+n+'-'+v,'leaf-edge-v27/leaf-'+n+'-'+v+'.png']);for(const n of['colour','normal','roughness'])files.push(['leaf31-'+n+'-'+v,'tissue-v31/leaf-'+n+'-'+v+'.png']);}for(const n of['transmission','roughness'])files.push(['petal28-'+n,'tissue-v28/petal-'+n+'.png']);for(const n of['transmission','normal'])files.push(['petal30-'+n,'tissue-v30/petal-'+n+'.png']);files.push(['petal31-normal','tissue-v31/petal-normal.png']);
 const [manifest,buffer,cache,values,vis,visibility]=await Promise.all([fetch('assets/shape-v32/rose.json').then(r=>r.json()),fetch('assets/shape-v32/rose.bin').then(r=>r.arrayBuffer()),fetch('assets/diffuse-cache-v32.json').then(r=>r.json()),fetch('assets/diffuse-cache-v32-garden.bin').then(r=>r.arrayBuffer()),fetch('assets/visibility-v32.json').then(r=>r.json()),fetch('assets/visibility-v32.bin').then(r=>r.arrayBuffer()),...files.map(async([key,path])=>{const t=await loader.loadAsync('assets/'+path);t.colorSpace=key.includes('colour')?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(key.startsWith('stem'))t.wrapS=T.RepeatWrapping;textures.set(key,t);})]);
 if(cache.modelSHA256!==manifest.assetSHA256||vis.modelSHA256!==manifest.assetSHA256)throw Error('月季模型与光照版本不匹配');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==manifest.assetSHA256)throw Error('月季模型文件校验失败');
 const wet=new T.DataTexture(new Uint8Array([8,8,8,255]),1,1);wet.needsUpdate=true;textures.set('wet-patches',wet);const decoded=decodeRose(manifest,buffer),light=new Float32Array(values),ao=new Float32Array(visibility),branchRoots=new Map(),leafInfo=new Map();
 for(const s of decoded.meshes){const match=s.name.match(/^Leaf (\d) rachis/);if(match)branchRoots.set(+match[1]-1,rootAt(s).y);}
 for(const s of decoded.meshes){const match=s.name.match(/^Leaflet (\d)-(\d) petiolule/);if(!match)continue;const branch=decoded.meshes.find(x=>x.name===`Leaf ${+match[1]+1} rachis`),origin=rootAt(s);let nearest=0,min=Infinity;for(let q=0;q<branch.restPosition.length/3;q++){const d=origin.distanceToSquared(new T.Vector3().fromArray(branch.restPosition,q*3));if(d<min){min=d;nearest=branch.uvArray[q*2+1];}}leafInfo.set(`leaf:${match[1]}:${match[2]}`,{parent:+match[1],t:nearest,y:origin.y});}
 const meshes=decoded.meshes.map((s,i)=>{const g=sourceGeometry(s),cm=cache.meshes[i],vm=vis.meshes[i];if(cm.name!==s.name||vm.name!==s.name)throw Error('花材缓存对象不匹配');g.setAttribute('cacheFront',new T.BufferAttribute(light.slice(cm.offset,cm.offset+cm.count*3),3));g.setAttribute('cacheBack',new T.BufferAttribute(light.slice(cache.floatCountPerSide+cm.offset,cache.floatCountPerSide+cm.offset+cm.count*3),3));g.setAttribute('cacheVisibility',new T.BufferAttribute(ao.slice(vm.offset,vm.offset+vm.count*2),2));let leafKey=null,parent=null,primary=false;const leaf=s.name.match(/^Leaflet (\d)-(\d)/),branch=s.name.match(/^Leaf (\d) rachis/),stipule=s.name.match(/^Node (\d) stipule/);if(leaf){leafKey=`leaf:${leaf[1]}:${leaf[2]}`;parent=+leaf[1];}if(branch){parent=+branch[1]-1;primary=true;}if(stipule)parent=+stipule[1]-1;return{geometry:g,source:s,kind:s.kind,leafKey,parent,primary,attachY:parent!==null?branchRoots.get(parent):null};});
 return{type:'rose',rig:decoded.restNodes.map(p=>new T.Vector3(p.x,p.y,p.z)),head:new T.Vector3(decoded.headCenter.x,decoded.headCenter.y,decoded.headCenter.z),height:decoded.height,meshes,leafInfo,material:(part,id,item)=>{const m=roseMaterial(part.source,id,textures),natural=item?.roseFinish===39;if(natural)configureRoseFinish39(m,part.source,id);const reference=m.userData.dryColor.clone();if(m.userData.leafProfile)reference.setRGB(...leafProfile.referenceTint);const uniforms={cacheTintRatio:{value:new T.Vector3(m.color.r/reference.r,m.color.g/reference.g,m.color.b/reference.b)},cacheOcclusionStrength:{value:.85},finishDetailStrength:{value:m.userData.finishDetailStrength??.55},bouquetShade:{value:1},...(natural?roseFinishUniforms39(part.source,id):{}),...leafUniforms(m)};m.transmission=0;m.toneMapped=true;m.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);installCacheShader(shader);if(natural)installRoseFinish39(shader);shader.fragmentShader='uniform float bouquetShade;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;','reflectedLight.indirectDiffuse*=bouquetShade;\nvec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;');};m.customProgramCacheKey=()=>natural?'arrangement-v39-responsive-tissue':'arrangement-v1-cached-tissue';m.userData.arrangementUniforms=uniforms;return m;}};
}
export {makeJasmine} from './jasmine-v32.mjs';
export {makeTulip} from './tulip-v11.mjs';
export {makeEucalyptus} from './eucalyptus-sprig-v09.mjs';
export {makeCalla} from './calla-v36.mjs';
export {makeHydrangea} from './hydrangea-v66.mjs';
export {makeIris} from './iris-v62.mjs';
export {makeChamomile} from './chamomile-v55.mjs';
export {makeSunflower} from './sunflower-v50.mjs';
export class PlantView{
 constructor(template,item){this.template=template;this.item=item;item.vaseFlex??={};buildOrganRig(template);this.geometryVersion=0;this.group=new T.Group();this.group.userData.itemId=item.id;this.meshes=template.meshes.map(part=>{const m=new T.Mesh(part.geometry.clone(),template.material(part,item.id,item));m.castShadow=true;m.receiveShadow=true;m.userData={itemId:item.id,part};m.name=part.source?.name||part.kind;this.group.add(m);return m;});this.lastPose='';this.rebuildCuts();}
 rebuildCuts(){disposeJasmineContact(this);const i=this.item,t=this.template;for(let j=0;j<this.meshes.length;j++){const mesh=this.meshes[j],part=t.meshes[j],{visible,clip}=pruningState(t,i,part);
  mesh.geometry.dispose();mesh.geometry=clip?clipGeometry(part.geometry,clip).geometry:part.geometry.clone();mesh.visible=visible;mesh.userData.restPosition=mesh.geometry.attributes.position.array.slice();mesh.userData.restNormal=mesh.geometry.attributes.normal.array.slice();}this.lastPose='';this.lastFlex={};this.update(true);}
 update(force=false){limitTulipSelfContact(this);limitJasmineSelfContact(this);limitJasmineOrganContact(this);const i=this.item,t=this.template,p=pose(i,t.rig);this.group.position.copy(p.position);this.group.quaternion.copy(p.q);
  const mouth=i.cut+(i.inserted?i.depth:0),span=Math.max(.035,t.height-mouth),hash=[...i.bend,...i.fields.flatMap(f=>[f.depth,f.normal.x,f.normal.y,f.normal.z]),(Math.hypot(...i.bend)>1e-8||Math.hypot(...(i.vaseFlex.shoot||[0,0]))>1e-8)?mouth:0].map(x=>Math.round(x*1e6)).join(','),flexHash=flexSignature(i.vaseFlex),baseChanged=hash!==this.lastPose||force,previous=this.lastFlex||{};
  if(!baseChanged&&flexHash===this.lastFlexHash)return false;this.lastPose=hash;this.lastFlexHash=flexHash;this.lastFlex=flexCopy(i.vaseFlex);let changed=false;
  const vertex=new T.Vector3(),normal=new T.Vector3();for(const mesh of this.meshes){if(!mesh.visible)continue;const part=mesh.userData.part;if(!baseChanged&&!(part.vaseFlexKeys||[]).some(key=>(previous[key]||[0,0]).some((x,k)=>Math.abs(x-(i.vaseFlex[key]?.[k]||0))>1e-9)))continue;
   const a=mesh.userData.restPosition,n=mesh.userData.restNormal,pos=mesh.geometry.attributes.position,norm=mesh.geometry.attributes.normal;
   for(let q=0;q<pos.count;q++){let x=a[q*3],y=a[q*3+1],z=a[q*3+2],f=Math.max(0,(y-mouth)/span),bx=i.bend[0]*Math.min(1.4,f*f),bz=i.bend[1]*Math.min(1.4,f*f);if(part.source?.petal&&i.fields.length){const head=part.bloomCenter||t.head;for(const field of i.fields){const projection=(x-head.x)*field.normal.x+(y-head.y)*field.normal.y+(z-head.z)*field.normal.z,w=T.MathUtils.smoothstep(projection/.035,.2,1);x-=field.normal.x*field.depth*w;y-=field.normal.y*field.depth*w;z-=field.normal.z*field.depth*w;}}
    const df=f>0?Math.min(2.4,2*f)/span:0;vertex.set(x+bx,y,z+bz);normal.set(n[q*3],n[q*3+1]-i.bend[0]*df*n[q*3]-i.bend[1]*df*n[q*3+2],n[q*3+2]).normalize();applyOrganFlex(this,part,vertex,normal);pos.setXYZ(q,vertex.x,vertex.y,vertex.z);norm.setXYZ(q,normal.x,normal.y,normal.z);
   }
   pos.needsUpdate=true;norm.needsUpdate=true;if(mesh.geometry.boundsTree)mesh.geometry.boundsTree.refit();mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox();const u=mesh.material.userData.arrangementUniforms;if(u)u.bouquetShade.value=1-Math.min(.10,i.fields.reduce((s,f)=>s+f.depth*13,0));changed=true;
  }if(changed)this.geometryVersion++;return changed;
 }

 dispose(){disposeJasmineContact(this);for(const mesh of this.meshes){mesh.geometry.dispose();disposeLaminaMaps(mesh.material);mesh.material.dispose();mesh.customDepthMaterial?.dispose();}this.group.removeFromParent();}
}

export {makeForgetMeNot} from './forgetmenot-v68.mjs';
