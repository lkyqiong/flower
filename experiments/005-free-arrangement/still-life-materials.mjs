import {createEucalyptusTissue,installEucalyptusSurface} from './eucalyptus-tissue-v08.mjs';
import * as T from 'three';

export const AREA_LIGHT_RIG=[{position:[-.22,.27,.25],intensity:6,width:.22,height:.40,color:0xfff8ee},{position:[.24,.18,-.12],intensity:1.0,width:.35,height:.32,color:0xeaf0f5}];
export const AREA_LIGHT_TARGET=[0,.12,0];

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function hash(x,y,seed=0){let h=Math.imul(x+seed*131,374761393)^Math.imul(y-seed*31,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function noise(x,y,seed){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,f=u*u*(3-2*u),g=v*v*(3-2*v);return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b,seed),hash(a+1,b,seed),f),T.MathUtils.lerp(hash(a,b+1,seed),hash(a+1,b+1,seed),f),g);}
const fbm=(x,y,s)=>.57*noise(x,y,s)+.28*noise(x*2.13,y*2.13,s+7)+.15*noise(x*4.37,y*4.37,s+19);
function texture(data,w,h,{color=false,repeat=null}={}){const t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...repeat);}t.needsUpdate=true;return t;}
export function getEucalyptusMaps(){return createEucalyptusTissue(texture);}
let eucalyptusStemMap;
function getEucalyptusStemMap(){
 if(eucalyptusStemMap)return eucalyptusStemMap;const w=128,h=512,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/w,v=y/h,broad=fbm(u*9,v*13,44),grain=noise(u*41,v*3,81),variation=(broad-.5)*9+(grain-.5)*4,i=(y*w+x)*4;data.set([98+v*15+variation,86+v*7+variation,76+v*10+variation,255],i);}
 eucalyptusStemMap=texture(data,w,h,{color:true});return eucalyptusStemMap;
}
export const EUCALYPTUS_PALETTES={silver:{name:'银绿',swatch:'#a6b8a2',tint:[1,1,1],roughness:1},forest:{name:'深绿',swatch:'#43694c',tint:[.43,.65,.40],roughness:.94},plum:{name:'灰紫',swatch:'#82596d',tint:[.95,.40,.65],roughness:1.03}};
export function applyEucalyptusPalette(material,part,variant='silver'){
 const palette=EUCALYPTUS_PALETTES[variant]||EUCALYPTUS_PALETTES.silver;
 if(part.kind==='leaf'){material.color.setRGB(...palette.tint);material.roughness=palette.roughness;material.userData.eucalyptusPalette=variant;}
 return material;
}
export function eucalyptusMaterial(part,id,variant='silver'){
 if(part.kind==='leaf'){const surface=part.source.surfaceVariant||0,maps=getEucalyptusMaps()[surface],material=installEucalyptusSurface(new T.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,...maps,roughness:1,normalScale:new T.Vector2(.55,.55),ior:1.43,specularIntensity:.62,envMapIntensity:.70,side:T.FrontSide}));return applyEucalyptusPalette(material,part,variant);}
 const bark=part.kind==='stem'||part.primary;return new T.MeshPhysicalMaterial({color:bark?0xffffff:0x67725b,map:bark?getEucalyptusStemMap():null,roughness:.77,ior:1.44,specularIntensity:.32});
}

let ceramicMaps;
export function getCeramicMaps(){
 if(ceramicMaps)return ceramicMaps;const n=256,bump=new Uint8Array(n*n*4),roughness=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const broad=fbm(x/41,y/37,57),grain=noise(x*.77,y*.77,91),i=(y*n+x)*4,b=Math.round(100+grain*44+broad*25),r=Math.round(255*(.205+.055*broad+.014*(grain-.5)));bump.set([b,b,b,255],i);roughness.set([r,r,r,255],i);}
 ceramicMaps={bumpMap:texture(bump,n,n,{repeat:[5,2.5]}),roughnessMap:texture(roughness,n,n,{repeat:[2,1]})};return ceramicMaps;
}
let earthenMaps;
function getEarthenMaps(){
 if(earthenMaps)return earthenMaps;const n=256,bump=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const grain=noise(x*.83,y*.91,423),broad=fbm(x/33,y/36,61),ring=Math.sin(y*.61+noise(x/80,y/70,9)*.35),i=(y*n+x)*4,b=Math.round(105+grain*34+broad*15+ring*3),r=Math.round(255*(.64+.07*grain+.035*broad));bump.set([b,b,b,255],i);rough.set([r,r,r,255],i);}
 earthenMaps={bumpMap:texture(bump,n,n,{repeat:[3,2]}),roughnessMap:texture(rough,n,n,{repeat:[3,2]})};return earthenMaps;
}
export function ceramicMaterial(geometry,profile,definition={id:"vase",height:.103}){
 const h=512,data=new Uint8Array(h*4);for(let y=0;y<h;y++){const j=y/(h-1)*(profile.length-1),a=Math.floor(j),t=j-a,py=T.MathUtils.lerp(profile[a].y,profile[Math.min(profile.length-1,a+1)].y,t),inside=j>130&&j<profile.length-1,ao=inside?.28+.72*clamp(py/definition.height)**1.8:1,c=Math.round(255*ao);data.set([c,c,c,255],y*4);}
 const aoMap=texture(data,1,h);aoMap.channel=1;geometry.setAttribute('uv1',geometry.attributes.uv.clone());
 const earthen=definition.id==='cylinder';
 const material=new T.MeshPhysicalMaterial({color:earthen?0xb6a187:0xf1eee7,vertexColors:true,...(earthen?getEarthenMaps():getCeramicMaps()),roughness:1,bumpScale:earthen?.000035:.000018,metalness:0,ior:1.48,specularIntensity:1,clearcoat:earthen?0:.22,clearcoatRoughness:.18,aoMap,aoMapIntensity:.9,envMapIntensity:earthen?.8:1.15});
 geometry.setAttribute('ceramicAreaVisibility',new T.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count*2).fill(1),2));
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 ceramicAreaVisibility;\nvarying vec2 vCeramicAreaVisibility;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCeramicAreaVisibility=ceramicAreaVisibility;');
  shader.fragmentShader='varying vec2 vCeramicAreaVisibility;\n'+shader.fragmentShader;
  const anchor='RE_Direct_RectArea( rectAreaLight,',chunk=T.ShaderChunk.lights_fragment_begin;if(!chunk.includes(anchor))throw Error('Ceramic area-light shader hook changed');
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',chunk.replace(anchor,'rectAreaLight.color *= vCeramicAreaVisibility[ i ];\n'+anchor));
  // These bright panels are reflection cards; the explicit softboxes supply
  // primary diffuse lighting. Keep a small studio bounce instead of flattening
  // the form with another full-strength diffuse environment contribution.
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );','iblIrradiance += .20 * getIBLIrradiance( geometryNormal );'));
 };material.customProgramCacheKey=()=> 'ceramic-area-visibility-v05b';return material;
}

export async function attachCeramicVisibility(vase){
 const dir=vase.userData.vaseType==='cylinder'?'assets/materials-v08/cylinder-light':'assets/materials-v05/vase-light';
 const [manifest,data]=await Promise.all([fetch(dir+'.json').then(r=>{if(!r.ok)throw Error('Ceramic lighting manifest missing');return r.json();}),fetch(dir+'.bin').then(r=>{if(!r.ok)throw Error('Ceramic lighting data missing');return r.arrayBuffer();})]);
 const p=vase.geometry.attributes.position,bytes=p.array.buffer.slice(p.array.byteOffset,p.array.byteOffset+p.array.byteLength),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(sha!==manifest.positionSHA256||manifest.vertexCount!==p.count||JSON.stringify(manifest.target)!==JSON.stringify(AREA_LIGHT_TARGET)||JSON.stringify(manifest.lights)!==JSON.stringify(AREA_LIGHT_RIG)||data.byteLength!==p.count*2*4)throw Error('Ceramic lighting/geometry mismatch');
 vase.geometry.setAttribute('ceramicAreaVisibility',new T.BufferAttribute(new Float32Array(data),2));vase.userData.areaVisibilityBake=manifest;vase.material.needsUpdate=true;
}

export function studioReflection(renderer){
 const scene=new T.Scene();scene.background=new T.Color().setRGB(.12,.13,.15);const resources=[];
 for(const [position,size,power,tint] of [[[-1.6,.65,1.3],[.55,2.4],7.5,[1,.96,.90]],[[1.6,.4,1.0],[.9,1.8],1.6,[.88,.94,1]],[[.4,1.6,-1.5],[1.5,.7],4,[1,.98,.93]]]){
  const g=new T.PlaneGeometry(...size),m=new T.MeshBasicMaterial({color:new T.Color().setRGB(...tint).multiplyScalar(power),toneMapped:false,side:T.DoubleSide}),panel=new T.Mesh(g,m);panel.position.set(...position);panel.lookAt(0,0,0);scene.add(panel);resources.push(g,m);
 }
 const pmrem=new T.PMREMGenerator(renderer),target=pmrem.fromScene(scene,.035,.1,10);for(const r of resources)r.dispose();pmrem.dispose();target.texture.name='ceramic-softbox-reflection-v05';return target;
}
export function contactShadow(){
 const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const r=Math.hypot((x+.5)/n-.5,(y+.5)/n-.5)*2,a=Math.round(255*.24*Math.exp(-r*r*4.4)*clamp((1-r)*5));data.set([69,66,60,a],(y*n+x)*4);}
 const map=texture(data,n,n,{color:true}),m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,opacity:1}),mesh=new T.Mesh(new T.PlaneGeometry(.105,.105),m);mesh.rotation.x=-Math.PI/2;mesh.position.y=.000015;mesh.name='soft vase contact occlusion';return mesh;
}
