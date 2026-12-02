import * as T from 'three';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function hash(x,y,s=0){let h=Math.imul(x+s*117,374761393)^Math.imul(y-s*43,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function noise(x,y,s){const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,f=u*u*(3-2*u),g=v*v*(3-2*v);return T.MathUtils.lerp(T.MathUtils.lerp(hash(a,b,s),hash(a+1,b,s),f),T.MathUtils.lerp(hash(a,b+1,s),hash(a+1,b+1,s),f),g);}
function cells(x,y,seed){const a=Math.floor(x),b=Math.floor(y);let d1=10,d2=10;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const dx=a+i+.15+.70*hash(a+i,b+j,seed)-x,dy=b+j+.15+.70*hash(a+i,b+j,seed+3)-y,d=dx*dx+dy*dy;if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}return[d1,d2];}
let cached;
export function createEucalyptusTissue(texture){
 if(cached)return cached;const w=768,h=768;
 cached=Array.from({length:3},(_,variant)=>{
  const colour=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4),roughness=new Uint8Array(w*h*4),height=new Float32Array(w*h),vascular=new Float32Array(w*h),midrib=new Float32Array(w*h),seed=variant*53+19;
  function stroke(points,width,strength){for(let p=1;p<points.length;p++){const a=points[p-1],b=points[p],steps=Math.ceil(Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h)*1.5);for(let k=0;k<=steps;k++){const t=k/Math.max(1,steps),x=(a[0]+(b[0]-a[0])*t)*w,y=(a[1]+(b[1]-a[1])*t)*h,r=width*w;for(let yy=Math.max(0,Math.floor(y-r*2));yy<=Math.min(h-1,Math.ceil(y+r*2));yy++)for(let xx=Math.max(0,Math.floor(x-r*2));xx<=Math.min(w-1,Math.ceil(x+r*2));xx++){const d=((xx-x)**2+(yy-y)**2)/(r*r),q=yy*w+xx;vascular[q]=Math.max(vascular[q],strength*Math.exp(-d*1.7));}}}}
  const centre=v=>.5+.008*Math.sin(v*5+variant)*Math.sin(Math.PI*v);
  stroke(Array.from({length:90},(_,k)=>{const v=k/89;return[centre(v),v];}),.0042,1);
  midrib.set(vascular);
  for(const side of [-1,1])for(let k=0;k<7;k++){
   const start=.09+k*.112+(hash(k,side,seed)-.5)*.050,end=Math.min(.965,start+.18+.09*hash(k,side,seed+2)),spread=Math.sqrt(Math.max(0,1-(2*end-1)**2)),tip=.5+side*.46*spread;
   const points=Array.from({length:45},(_,j)=>{const t=j/44;return[centre(start)+(tip-centre(start))*(1-Math.pow(1-t,1.18)),start+(end-start)*Math.pow(t,1.36)+.010*Math.sin(t*Math.PI)*Math.sin(k+variant)];});
   stroke(points,.0023,.70+.10*hash(k,side,seed+7));
  }
  const margin=Array.from({length:151},(_,k)=>{const a=k/150*Math.PI*2;return[.5+.466*Math.sin(a),.5-.466*Math.cos(a)];});stroke(margin,.00105,.30);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=x/(w-1),v=y/(h-1),warpX=u+(noise(u*8,v*7,seed)-.5)*.035,warpY=v+(noise(u*7,v*8,seed+5)-.5)*.035,[a,b]=cells(warpX*25,warpY*30,seed),network=Math.exp(-Math.pow(Math.sqrt(b)-Math.sqrt(a),2)/.0018),[oil]=cells(u*49,v*57,seed+37),gland=Math.exp(-oil/.008),grain=noise(u*253,v*271,seed+11),waxPatch=noise(u*19,v*23,seed+31),soft=noise(u*5,v*6,seed+13),wax=clamp(.54+.17*(waxPatch-.5)+.10*(soft-.5)+.08*(grain-.5)),vein=vascular[y*w+x],rub=clamp((noise(u*43,v*37,seed+27)-.70)*2)*.08,i=(y*w+x)*4;
   const variation=(grain-.5)*3-gland*2.5,coat=wax-rub;
   // Pale vascular tissue is distinct from the low-contrast wax mottling.
   // Keep the main vein continuous and legible after mip reduction.
   const main=midrib[y*w+x]*(1-.48*v),secondary=vein*(1-main);
   colour[i]=Math.round(81+coat*62+variation+main*43+secondary*27+network*1.6);colour[i+1]=Math.round(104+coat*62+variation+main*36+secondary*23+network*1.5);colour[i+2]=Math.round(87+coat*66+variation+main*23+secondary*15+network*.8);colour[i+3]=255;
   const r=Math.round(255*clamp(.59+coat*.17+(grain-.5)*.07-vein*.028,.52,.85));roughness.set([r,r,r,255],i);
   height[y*w+x]=.000026*vein+.0000032*network-.0000018*gland+.0000012*(grain-.5);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*.022/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*.027/h),length=Math.hypot(dx,dy,1),i=(y*w+x)*4;normal.set([Math.round((.5-dx/length*.5)*255),Math.round((.5-dy/length*.5)*255),Math.round((.5+.5/length)*255),255],i);}
  const maps={map:texture(colour,w,h,{color:true}),roughnessMap:texture(roughness,w,h),normalMap:texture(normal,w,h)};for(const map of Object.values(maps))map.anisotropy=8;return maps;
 });return cached;
}

export function installEucalyptusSurface(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 eucTissue;\nvarying vec2 vEucTissue;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEucTissue=eucTissue;');
  shader.fragmentShader='varying vec2 vEucTissue;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0),vec3(1.055,1.04,1.025),clamp(-vEucTissue.x,0.0,1.0));');
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.035*clamp(-vEucTissue.x,0.0,1.0),.48,.88);');
  const chunk=T.ShaderChunk.lights_fragment_begin,start=chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),end=chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),anchor='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  if(start<0||end<0||!chunk.slice(start,end).includes(anchor))throw Error('Foliage thin-light shader hook changed');
  const block=chunk.slice(start,end).replace(anchor,anchor+`
   float thinBack=pow(max(0.0,-dot(geometryNormal,directLight.direction)),1.2);
   float thinVisibility=1.0;
   #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
    thinVisibility=(directLight.visible && receiveShadow)?getShadow(directionalShadowMap[ i ],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias-(.00013+.00012*vEucTissue.y)/1.59,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[ i ]):1.0;
   #endif
   reflectedLight.directDiffuse+=directionalLight.color*thinVisibility*BRDF_Lambert(material.diffuseColor*vec3(.68,.90,.54))*thinBack*.24;
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',chunk.slice(0,start)+block+chunk.slice(end));
 };material.customProgramCacheKey=()=> 'eucalyptus-wax-vascular-thin-v10';return material;
}
