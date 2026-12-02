import * as T from 'three';
import {preloadJasmineVisibility,installJasmineVisibility} from './jasmine-visibility-v28.mjs';
import {preloadJasmineCalyces} from './jasmine-calyx-v28.mjs';
import {tulipMaterial,preloadTulipMaps} from './tulip-surface-v23.mjs';
import {jasmineMaterial as basalMaterial} from './jasmine-surface-v24.mjs';
import {jasmineVeins} from './jasmine-veins-v25.mjs';
export async function preloadJasmineMaps(){await Promise.all([preloadTulipMaps(),preloadJasmineCalyces(),preloadJasmineVisibility()]);}
const cache=new Map(),sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
function hash(x,y,s){const a=Math.sin(x*127.1+y*311.7+s*17.3)*43758.5453;return a-Math.floor(a);}
function noise(x,y,s){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,f=u*u*(3-2*u),g=v*v*(3-2*v);return lerp(lerp(hash(a,b,s),hash(a+1,b,s),f),lerp(hash(a,b+1,s),hash(a+1,b+1,s),f),g);}
function texture(a,w,h,color=false){const t=new T.DataTexture(a,w,h,T.RGBAFormat);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.flipY=false;t.needsUpdate=true;return t;}
export function jasmineMaps(kind,variant=0){const seed=variant%4,key=kind+seed;if(cache.has(key))return cache.get(key);const w=512,h=640,colour=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4),thin=new Uint8Array(w*h*4),height=new Float32Array(w*h),petal=kind==='petal';
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1)*2-1,v=y/(h-1),a=Math.abs(u),cloud=noise(u*3+3,v*4,seed),cell=noise(u*53,v*39,seed+9),fine=noise(u*160,v*180,seed+21),i=(y*w+x)*4;
  let rgb,r,transmit,pigment;
  if(petal){
   // Broad cellular variation replaces long tulip stripes; dense basal tissue is warmer.
   const base=Math.exp(-v*8),fold=Math.sin(u*(7+seed*.2)+.8*Math.sin(v*6+seed))*(.35+.65*noise(u*8,v*9,seed+3)),growth=(u+.025*Math.sin(v*4+seed))*(.72+.28*v),fibre=noise(growth*37,v*4.3,seed+36)-.5,vein=noise(growth*15,v*2.7,seed+40)-.5,tone=(cloud-.5)*7+(cell-.5)*1.3+1.7*fibre;
   let vascular=0;for(let lane=0;lane<7;lane++){const c=-.83+lane*.276+.035*Math.sin(v*3.3+lane*1.7+seed),spread=.011+.007*v,fade=Math.sin(Math.PI*Math.min(1,v*1.06))*(.38+.62*noise(lane*3.1,v*7,seed+72));vascular+=Math.exp(-Math.pow((u-c)/spread,2))*fade;const branch=c+(lane%2?1:-1)*.15*Math.max(0,v-.35);vascular+=.28*Math.exp(-Math.pow((u-branch)/(.008+.008*v),2))*fade*T.MathUtils.smoothstep(v,.28,.55);}
   const epidermis=noise(growth*84,v*25,seed+64)-.5,relief=vascular-.17,shade=(cloud-.5)*3.2+1.0*fibre+.65*epidermis+.55*relief;
   rgb=[237+shade-3*base+5*v,238+shade-2*base+4*v,233+shade-7*base+5*v];r=.57+.065*(cloud-.5)+.026*fibre+.021*relief+.014*epidermis; height[y*w+x]=.0000010*(cell-.5)+.0000003*(fine-.5)+.0000030*fibre+.0000030*vein*Math.sin(Math.PI*v)+.0000090*vascular+.0000018*epidermis;
   transmit=.55+.20*Math.pow(a,5)+.11*Math.pow(v,4)-.13*base;pigment=.42+.13*(cloud-.5);
  }else{
   const f=jasmineVeins(u,v,seed),soft=f.mid*.45+f.secondary*.20+f.tertiary*.10,tone=(cloud-.5)*8+(cell-.5)*1.6;
   rgb=[53+tone+soft*11,89+tone+soft*15,30+tone+soft*7];r=.45+.065*(cloud-.5)+.030*f.secondary+.02*(cell-.5);
   height[y*w+x]=-.000007*f.secondary-.000010*f.mid-.000003*f.tertiary+.0000012*(cell-.5)+.00000025*(fine-.5);transmit=.23+.10*(1-a)-.07*f.secondary;pigment=.45+.12*cloud;
  }
  colour.set([...rgb.map(c=>Math.round(Math.max(0,Math.min(255,c)))),255],i);const r8=Math.round(sat(r)*255);rough.set([r8,r8,r8,255],i);thin.set([Math.round(sat(transmit)*255),Math.round(sat(pigment)*255),Math.round((.47+.09*(cloud-.5))*255),255],i);
 }
 const sizeX=petal?.008:.026,sizeY=petal?.010:.039;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*sizeX/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*sizeY/h),n=Math.hypot(dx,dy,1),i=(y*w+x)*4;normal.set([(.5-dx/n*.5)*255,(.5-dy/n*.5)*255,(.5+.5/n)*255,255].map(Math.round),i);}
 const maps={map:texture(colour,w,h,true),normalMap:texture(normal,w,h),roughnessMap:texture(rough,w,h),thinMap:texture(thin,w,h)};cache.set(key,maps);return maps;
}
export function jasmineMaterial(part){
 const variant=part.source?.surfaceVariant||0;
 if(part.kind==='petal'){
  const m=tulipMaterial(part,'ivory'),u=m.userData.tulipUniforms,{thinMap,...maps}=jasmineMaps('petal',variant);Object.assign(m,maps);u.tulipThinMap.value=thinMap;m.color.setRGB(1,1,.997);u.tulipRootTint.value.setRGB(.94,.94,.88);u.tulipEdgeTint.value.setRGB(.995,.997,.985);u.tulipPigmentTint.value.setRGB(.975,.979,.958);u.tulipAbsorption.value.set(.55,.67,.94);u.tulipScatter.value=7.4;u.tulipTransport.value=.44;u.tulipSoftWidth.value=.00115;m.normalScale.set(.63,.63);m.specularIntensity=.24;m.ior=1.37;m.anisotropy=.025;
  const compile=m.onBeforeCompile;m.onBeforeCompile=function(s,...args){compile.call(this,s,...args);installJasmineVisibility(s,part);s.fragmentShader=s.fragmentShader.replace('vec3(.30)+.16*sqrt(clamp(material.diffuseColor,vec3(0.0),vec3(1.0)))','vec3(.22)+.18*sqrt(clamp(material.diffuseColor,vec3(0.0),vec3(1.0)))');const begin=s.fragmentShader.indexOf('vec4 tissueField=texture2D(tulipThinMap,vMapUv);'),marker='diffuseColor.rgb*=1.0+.16*(tissueField.b-.5);',end=s.fragmentShader.indexOf(marker,begin);if(begin<0||end<begin)throw Error('Jasmine colour hook changed');s.fragmentShader=s.fragmentShader.slice(0,begin)+`vec4 tissueField=texture2D(tulipThinMap,vMapUv);diffuseColor.rgb*=mix(vec3(.94,.955,.88),vec3(1.0),smoothstep(.0,.23,vMapUv.y));diffuseColor.rgb*=1.0+.06*(tissueField.b-.5);`+s.fragmentShader.slice(end+marker.length);s.fragmentShader=s.fragmentShader.replace('vec3 attachedTint=mix(vec3(.0844,.1845,.0452),tulipRootTint,.90*pow(rootGrowth,1.30));','vec3 attachedTint=mix(tulipRootTint*.93,tulipRootTint,rootGrowth);');};m.customProgramCacheKey=()=> 'jasmine-obovate-fibre-tissue-v28';return m;
 }
 if(part.kind==='leaf'){
  const {thinMap,...maps}=jasmineMaps('leaf',variant),m=new T.MeshPhysicalMaterial({...maps,color:0xffffff,roughness:1,normalScale:new T.Vector2(.68,.68),ior:1.43,specularIntensity:.39,envMapIntensity:.58,side:T.FrontSide});
  m.onBeforeCompile=s=>{s.vertexShader='attribute vec2 tulipTissue;\nvarying float jasmineSide;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\njasmineSide=tulipTissue.x;');s.fragmentShader='varying float jasmineSide;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.19,1.16,1.08),vec3(1.0),smoothstep(-.5,.5,jasmineSide));');s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor+=.10*(1.0-smoothstep(-.5,.5,jasmineSide));');};m.customProgramCacheKey=()=> 'jasmine-relieved-pinnate-leaf-v25';return m;
 }
 if(part.kind==='calyx'||part.kind==='corolla'){
  const calyx=part.kind==='calyx',m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:calyx?.67:.59,ior:1.38,specularIntensity:calyx?.28:.24,envMapIntensity:.40});
  m.onBeforeCompile=shader=>{shader.vertexShader='varying vec2 jasmineCupUv;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\njasmineCupUv=uv;');shader.fragmentShader='varying vec2 jasmineCupUv;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float t=clamp(jasmineCupUv.y,0.0,1.0);float tissue=.985+.012*sin(jasmineCupUv.x*17.0+t*5.0)+.008*sin(jasmineCupUv.x*53.0-t*9.0);
   diffuseColor.rgb*=${calyx?'mix(vec3(.105,.19,.046),vec3(.205,.295,.092),smoothstep(.02,.93,t))':'mix(vec3(.56,.65,.37),vec3(.91,.92,.84),smoothstep(.03,.67,t))'}*tissue;`);};m.customProgramCacheKey=()=>calyx?'jasmine-grown-calyx-v28':'jasmine-gradual-corolla-v28';return m;
 }
 return basalMaterial(part);
}
