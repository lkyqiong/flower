// Noise-free interaction from dual-sided, offline diffuse transport; live GGX
// reflection and normal maps remain view dependent. This is an approximation for
// fixed illumination and modest deformation, never labelled realtime ray tracing.
import * as T from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {DEFAULT_SPECULAR_OCCLUSION,installSpecularOcclusion,loadSurfaceVisibility,attachSurfaceVisibility} from './specular-occlusion-v12.mjs';
import {leafUniforms,installLeafShader,leafProfile} from './leaf-surface-v13.mjs';
import {modelAssetHash,transportVersion} from './model-version.mjs';
import {LEAF_NORMAL_POLICY} from './leaf-edge-normals-v27.mjs';

export function stillBlend(samples){const t=T.MathUtils.clamp((samples-16)/48,0,1);return t*t*(3-2*t);}
export function installCacheShader(shader){
 // Three's physical source begins with #define STANDARD. A missing newline
 // here joins it to the declaration and makes the ENTIRE vertex shader invalid.
 const vertexHead='attribute vec3 cacheFront,cacheBack;varying vec3 vCacheFront,vCacheBack;varying vec2 vCacheUv;\n';
 shader.vertexShader=vertexHead+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCacheFront=cacheFront;vCacheBack=cacheBack;vCacheUv=uv;');
 shader.fragmentShader='varying vec3 vCacheFront,vCacheBack;varying vec2 vCacheUv;uniform vec3 cacheTintRatio;uniform float finishDetailStrength;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoatF0=vec3(.0203731878);\n#endif');
 const anchor='#include <lights_fragment_end>';
 if(!shader.fragmentShader.includes(anchor))throw Error('Hybrid lighting shader hook changed');
 shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+`
   float roseFinishDetail=1.0;
   #if defined( STANDARD ) && defined( USE_NORMALMAP ) && ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
    if(finishDetailStrength>0.0){
     // Re-evaluate the SAME area lights on the unperturbed smooth normal.
     // Their bounded ratio restores local relief; cached shadow/GI remains.
     ReflectedLight roseBase=ReflectedLight(vec3(0.0),vec3(0.0),vec3(0.0),vec3(0.0));
     for(int roseLight=0;roseLight<NUM_RECT_AREA_LIGHTS;roseLight++){
      RE_Direct_RectArea(rectAreaLights[roseLight],geometryPosition,nonPerturbedNormal,geometryViewDir,geometryClearcoatNormal,material,roseBase);
     }
     float roseBaseLum=dot(roseBase.directDiffuse,vec3(.2126,.7152,.0722));
     float roseDetailLum=dot(reflectedLight.directDiffuse,vec3(.2126,.7152,.0722));
     float roseRatio=clamp(1.0+finishDetailStrength*(roseDetailLum/max(.00001,roseBaseLum)-1.0),.9,1.1);
     roseFinishDetail=mix(1.0,roseRatio,smoothstep(.001,.01,roseBaseLum));
    }
   #endif
   // The bake already contains albedo, diffuse reflection AND thin diffuse
   // transmission. Replace raster diffuse instead of adding/double counting it.
   vec3 bakedDiffuse=gl_FrontFacing?vCacheFront:vCacheBack;
   #ifdef USE_MAP
    vec3 referenceColour=texture2D(map,vCacheUv).rgb;
    vec3 currentColour=texture2D(map,vMapUv).rgb;
    bakedDiffuse*=clamp(currentColour/max(referenceColour,vec3(.001)),vec3(.5),vec3(2.0));
   #endif
   reflectedLight.directDiffuse=vec3(0.0);
   reflectedLight.indirectDiffuse=max(vec3(0.0),bakedDiffuse)*cacheTintRatio;
   reflectedLight.indirectDiffuse*=roseFinishDetail;
 `);
 return installLeafShader(installSpecularOcclusion(shader));
}

export async function loadDiffuseCache(manifest,fetcher=fetch,normalProfile='v26'){
 const version=transportVersion(manifest),current=['v28','v29','v30','v31','v32'].includes(version);const response=await fetcher('assets/diffuse-cache-'+(current?version:normalProfile==='v27'?'v27':version)+'.json');if(!response.ok)throw Error('双面光照缓存清单加载失败');const data=await response.json();
 if(!current&&normalProfile==='v27'&&data.normalPolicy!==LEAF_NORMAL_POLICY)throw Error('叶缘法线与光照缓存不匹配');
 if(current&&(data.normalTransport!==({v32:'inner-folds-v32',v31:'veined-leaf-v31',v30:'solid-leaf-v30',v29:'soft-lamina-v29',v28:'leaf-return-v28'}[version])||data.opticalProfile!==(['v31','v32'].includes(version)?'tissue-v31':version==='v30'?'tissue-v30':'tissue-v28')))throw Error('薄组织模型与光照缓存不匹配');
 if(data.meshes.length!==manifest.meshes.length)throw Error('光照缓存与模型对象数不匹配');
 for(let i=0;i<data.meshes.length;i++){const a=data.meshes[i],b=manifest.meshes[i];if(a.name!==b.name||a.count!==b.position.count/3)throw Error('光照缓存与模型顶点不匹配');}
 // Pin the cache to the complete model bytes, not just its vertex count.
 if(data.modelSHA256!==modelAssetHash(manifest))throw Error('光照缓存模型版本不匹配');
 const buffers={};for(const [name,light] of Object.entries(data.lights)){const r=await fetcher('assets/'+light.file);if(!r.ok)throw Error('光照缓存加载失败：'+name);const bytes=await r.arrayBuffer();if(bytes.byteLength!==data.floatCountPerSide*2*4)throw Error('光照缓存文件长度错误');buffers[name]=new Float32Array(bytes);}
 if(!buffers.garden||!buffers.studio)throw Error('缺少花园或影棚光照缓存');return {manifest:data,buffers,visibility:await loadSurfaceVisibility(manifest,fetcher)};
}

export class HybridSurfaceRenderer{
 constructor(renderer,scene,cache){
  this.renderer=renderer;this.scene=scene;this.cache=cache;this.entries=[];this.lighting='garden';this.frames=0;this.traceBlend=0;this.specularOcclusion=true;
  this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,samples:Math.min(4,renderer.capabilities?.maxSamples??4)});
  this.blended=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  this.quad=new FullScreenQuad(new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{preview:{value:this.target.texture},traced:{value:null},blend:{value:0}},vertexShader:'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'in vec2 vUv;uniform sampler2D preview,traced;uniform float blend;out vec4 result;void main(){result=vec4(mix(texture(preview,vUv).rgb,texture(traced,vUv).rgb,blend),1.0);}'}));
 }
 clear(){for(const e of this.entries)e.material.dispose();this.entries=[];}
 register(mesh){
  const source=mesh.userData.source,index=Number.isInteger(source.modelIndex)?source.modelIndex:this.cache.manifest.meshes.findIndex(m=>m.name===source.name);if(index<0||index>=this.cache.manifest.meshes.length)throw Error('Missing cache object '+source.name);
  const meta=this.cache.manifest.meshes[index];if(meta.name!==source.name||meta.count!==source.position.count/3)throw Error('Cache source identity mismatch '+source.name);const material=mesh.material.clone();material.transmission=0;material.toneMapped=false;
  const uniforms={cacheTintRatio:{value:new T.Vector3(1,1,1)},cacheOcclusionStrength:{value:this.specularOcclusion?DEFAULT_SPECULAR_OCCLUSION:0},finishDetailStrength:{value:mesh.material.userData.surfaceFinish===26?(mesh.material.userData.finishDetailStrength??.55):0},...leafUniforms(mesh.material)};
  material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);installCacheShader(shader);};material.customProgramCacheKey=()=> 'dual-sided-cache-v26';
  const referenceTint=mesh.material.userData.dryColor.clone();if(source.petal){const p=mesh.userData.plantId||0;referenceTint.multiplyScalar((1+.018*Math.sin(source.index*9.132))/(1+.018*Math.sin(source.index*9.132+p*1.7)));}
  if(['v13','v14','v16','v26'].includes(mesh.material.userData.leafProfile))referenceTint.setRGB(...leafProfile.referenceTint);
  const entry={mesh,material,uniforms,meta,modelIndex:index,dryColor:referenceTint};attachSurfaceVisibility(entry,this.cache.visibility);this.entries.push(entry);this.attach(entry);return entry;
 }
 attach(e){const a=this.cache.buffers[this.lighting],side=this.cache.manifest.floatCountPerSide,{offset,count}=e.meta;for(const [name,start] of [['cacheFront',offset],['cacheBack',side+offset]]){let attr=e.mesh.geometry.getAttribute(name);if(!attr){attr=new T.BufferAttribute(new Float32Array(count*3),3);e.mesh.geometry.setAttribute(name,attr);}attr.array.set(a.subarray(start,start+count*3));attr.needsUpdate=true;}}
 setLighting(name){if(name===this.lighting)return;this.lighting=name;for(const e of this.entries)this.attach(e);}
 setSpecularOcclusion(enabled){this.specularOcclusion=!!enabled;for(const e of this.entries)e.uniforms.cacheOcclusionStrength.value=enabled?DEFAULT_SPECULAR_OCCLUSION:0;}
 resize(){const size=this.renderer.getDrawingBufferSize(new T.Vector2());if(this.target.width!==size.x||this.target.height!==size.y){this.target.setSize(size.x,size.y);this.blended.setSize(size.x,size.y);}}
 render(camera,{overlay=null}={}){
  this.resize();const r=this.renderer,originals=[];this.scene.updateMatrixWorld(true);
  try{
   for(const e of this.entries){const src=e.mesh.material,m=e.material;originals.push(src);m.color.copy(src.color);m.roughness=src.roughness;m.normalScale?.copy(src.normalScale);const coat=src.clearcoat||0;if((m.clearcoat>0)!==(coat>0))m.needsUpdate=true;m.clearcoat=coat;m.clearcoatRoughness=src.clearcoatRoughness||.2;
    e.uniforms.cacheTintRatio.value.set(src.color.r/e.dryColor.r,src.color.g/e.dryColor.g,src.color.b/e.dryColor.b);
    e.mesh.material=m;
   }
   r.setRenderTarget(this.target);r.clear();r.render(this.scene,camera);
   if(overlay){const auto=r.autoClear;r.autoClear=false;try{r.render(overlay,camera);}finally{r.autoClear=auto;}}
   this.frames++;
  }finally{for(let i=0;i<originals.length;i++)this.entries[i].mesh.material=originals[i];r.setRenderTarget(null);}
  return this.target;
 }
 mix(traced,samples){const u=this.quad.material.uniforms;this.traceBlend=stillBlend(samples);if(this.traceBlend>=1)return traced;u.traced.value=traced.texture;u.blend.value=this.traceBlend;this.renderer.setRenderTarget(this.blended);this.quad.render(this.renderer);this.renderer.setRenderTarget(null);return this.blended;}
 diagnostics(){return {method:'baked dual-sided diffuse transport + occluded live GGX reflection',frames:this.frames,lighting:this.lighting,specularOcclusion:this.specularOcclusion,specularOcclusionStrength:this.specularOcclusion?DEFAULT_SPECULAR_OCCLUSION:0,visibility:'dual-sided 60 mm rest-pose AO; rough-specular approximation',cacheSamples:this.cache.manifest.samples,cacheBounces:15,staticPathBlend:this.traceBlend,staticPathFullyVisibleAtSpp:64,interFlowerGI:'not present in the single-flower bake; full transport on still path tracer'};}
}
