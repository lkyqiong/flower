import * as T from 'three';
import {modelAssetHash,visibilityVersion} from './model-version.mjs';
export const DEFAULT_SPECULAR_OCCLUSION=.85;
export function specularVisibility(noV,visibility,roughness,strength=DEFAULT_SPECULAR_OCCLUSION){const ao=T.MathUtils.clamp(visibility,0,1),p=2**(-16*roughness-1),so=T.MathUtils.clamp((T.MathUtils.clamp(noV,0,1)+ao)**p-1+ao,0,1);return 1+(so-1)*T.MathUtils.clamp(strength,0,1);}
// Same AO-based rough-specular heuristic as Three's standard AO implementation.
// Only environment-reflection terms are attenuated; baked diffuse is untouched.
export const specularOcclusionGLSL=`
 #if defined(USE_ENVMAP) && defined(STANDARD)
  float roseVisibility=clamp(gl_FrontFacing?vCacheVisibility.x:vCacheVisibility.y,0.0,1.0);
  float roseNoV=saturate(dot(geometryNormal,geometryViewDir));
  float roseSpecularVisibility=computeSpecularOcclusion(roseNoV,roseVisibility,material.roughness);
  reflectedLight.indirectSpecular*=mix(1.0,roseSpecularVisibility,cacheOcclusionStrength);
  #ifdef USE_CLEARCOAT
   float roseCoatNoV=saturate(dot(geometryClearcoatNormal,geometryViewDir));
   float roseCoatVisibility=computeSpecularOcclusion(roseCoatNoV,roseVisibility,material.clearcoatRoughness);
   clearcoatSpecularIndirect*=mix(1.0,roseCoatVisibility,cacheOcclusionStrength);
  #endif
 #endif
`;
export function installSpecularOcclusion(shader){
 shader.vertexShader='attribute vec2 cacheVisibility;varying vec2 vCacheVisibility;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCacheVisibility=cacheVisibility;');
 shader.fragmentShader='varying vec2 vCacheVisibility;uniform float cacheOcclusionStrength;\n'+shader.fragmentShader;
 const anchor='#include <aomap_fragment>';if(!shader.fragmentShader.includes(anchor))throw Error('Specular visibility shader hook changed');shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+'\n'+specularOcclusionGLSL);
 return shader;
}
export async function loadSurfaceVisibility(manifest,fetcher=fetch){
 const r=await fetcher('assets/visibility-'+visibilityVersion(manifest)+'.json');if(!r.ok)throw Error('环境反射遮挡清单加载失败');const meta=await r.json();
 if(meta.modelSHA256!==modelAssetHash(manifest))throw Error('环境反射遮挡与模型版本不匹配');
 if(meta.meshes.length!==manifest.meshes.length)throw Error('环境反射遮挡对象数不匹配');
 let total=0;for(let i=0;i<meta.meshes.length;i++){const a=meta.meshes[i],b=manifest.meshes[i];if(a.name!==b.name||a.count!==b.position.count/3||a.offset!==total*2)throw Error('环境反射遮挡顶点布局错误');total+=a.count;}
 const response=await fetcher('assets/'+meta.file);if(!response.ok)throw Error('环境反射遮挡数据加载失败');const bytes=await response.arrayBuffer();if(bytes.byteLength!==total*2*4)throw Error('环境反射遮挡数据长度错误');const values=new Float32Array(bytes);for(const x of values)if(!Number.isFinite(x)||x<0||x>1.0001)throw Error('环境反射遮挡值无效');
 return {manifest:meta,values};
}
export function attachSurfaceVisibility(entry,visibility){
 if(!visibility)throw Error('缺少几何环境反射遮挡数据');const meta=Number.isInteger(entry.modelIndex)?visibility.manifest.meshes[entry.modelIndex]:visibility.manifest.meshes.find(x=>x.name===entry.meta.name);if(!meta||meta.name!==entry.meta.name||meta.count!==entry.meta.count)throw Error('环境反射遮挡绑定错误');
 entry.mesh.geometry.setAttribute('cacheVisibility',new T.BufferAttribute(visibility.values.subarray(meta.offset,meta.offset+meta.count*2),2));
}
