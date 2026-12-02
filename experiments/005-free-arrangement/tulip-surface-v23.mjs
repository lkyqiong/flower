import * as T from 'three';
export const TULIP_PALETTES={pink:{name:'浅粉',absorption:[1.15,8.7,4.7],swatch:'#d589a7',tint:[1,.36,.53],root:[.89,.80,.51],edge:[1,.77,.80],pigment:[.81,.13,.30]},ivory:{name:'奶白',absorption:[.55,.85,2.10],swatch:'#eee7cd',tint:[1,.94,.74],root:[.84,.78,.41],edge:[1,.98,.87],pigment:[.91,.78,.49]},apricot:{name:'杏橙',absorption:[.75,4.1,8.7],swatch:'#e9a779',tint:[1,.47,.21],root:[.94,.76,.39],edge:[1,.81,.60],pigment:[.92,.29,.095]}};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=x=>x-Math.floor(x),hash=(x,y,s)=>fract(Math.sin(x*127.1+y*311.7+s*73.3)*43758.5453);
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy,a=u*u*(3-2*u),b=v*v*(3-2*v);return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix,iy,s),hash(ix+1,iy,s),a),T.MathUtils.lerp(hash(ix,iy+1,s),hash(ix+1,iy+1,s),a),b);}
function tex(data,w,h,color=false){const t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
const cache=new Map();
let loading;
function vascularRelief(w,h,seed){
 const field=new Float32Array(w*h),count=129;
 for(let j=0;j<count;j++){
  const major=hash(j,23,seed)>.88,center=(j+.10+.8*hash(j,1,seed))/count,width=major?.0020+.0015*hash(j,2,seed):.00065+.00075*hash(j,2,seed),strength=major?.95+.65*hash(j,3,seed):.36+.64*hash(j,3,seed),phase=hash(j,4,seed)*6.283,branchStart=.12+.45*hash(j,14,seed),branchLength=.20+.35*hash(j,15,seed);
  for(let y=0;y<h;y++){
   const v=y/(h-1),spread=.19+.81*T.MathUtils.smoothstep(v,0,.88),bend=.006*Math.sin(v*(4+hash(j,5,seed)*4)+phase)*Math.sin(v*Math.PI),u=.5+(center-.5)*spread+bend+.0018*(noise(j*3.17,v*18,seed+29)-.5)*Math.sin(v*Math.PI),amp=strength*((major?.32:.22)+(major?.68:.78)*T.MathUtils.smoothstep(noise(j*1.31,v*(major?6:15),seed+17),.25,.80)),radius=width*(.65+.35*v)*w;
   for(let branch=0;branch<2;branch++){
    if(branch&&!(hash(j,16,seed)>.56&&v>branchStart&&v<branchStart+branchLength))continue;
    const bx=(u+(branch?(.004+.007*hash(j,18,seed))*Math.sin((v-branchStart)/branchLength*Math.PI)*(hash(j,19,seed)>.5?1:-1):0))*(w-1),r=radius*(branch?.52:1),a=amp*(branch?.15+.20*hash(j,20,seed):1);
    for(let x=Math.max(0,Math.floor(bx-r*3));x<=Math.min(w-1,Math.ceil(bx+r*3));x++)field[y*w+x]+=a*Math.exp(-(((x-bx)/r)**2));
   }
  }
 }
 return field;
}
export function preloadTulipMaps(){if(loading)return loading;loading=(async()=>{const loader=new T.TextureLoader();for(const [kind,count] of [['petal',6],['leaf',2],['stem',1],['pollen',1],['stigma',1]])for(let variant=0;variant<count;variant++){const maps={};await Promise.all(['map','normalMap','roughnessMap','thinMap'].map(async name=>{const t=await loader.loadAsync(`assets/tissue-tulip-v23/${kind}-${variant}-${name}.png`);t.colorSpace=name==='map'?T.SRGBColorSpace:T.NoColorSpace;t.flipY=false;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;maps[name]=t;}));cache.set(kind+':'+variant,maps);}})().catch(error=>{loading=null;throw error;});return loading;}
export function tulipMaps(kind='petal',variant=0){const key=kind+':'+(variant%(kind==='petal'?6:2));if(cache.has(key))return cache.get(key);const petal=kind==='petal',leaf=kind==='leaf',w=petal?768:leaf?512:kind==='stigma'?384:kind==='pollen'?256:192,h=petal||leaf?1024:kind==='pollen'?768:384,colour=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4),thin=new Uint8Array(w*h*4),height=new Float32Array(w*h),seed=variant*21+3,vascularField=petal?vascularRelief(w,h,seed):null;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/(w-1),v=y/(h-1),warp=u+.006*Math.sin(v*9+seed)+.004*(noise(u*11,v*7,seed)-.5),fibre=noise(warp*210,v*12,seed+3),cell=noise(u*183,v*219,seed+8),broad=noise(u*9,v*5,seed+13),strand=noise(warp*71,v*8,seed+19),vein=Math.exp(-Math.pow((strand-.69)*9,2)),i=(y*w+x)*4;let rgb,r,z,t;
  if(petal){
   // Cellular microrelief and irregular vascular paths use different spatial scales.
   const flow=u+.018*(noise(u*8,v*6,seed+81)-.5)+.004*Math.sin(v*15+seed),vascular=vascularField[y*w+x],cells=.74*noise(flow*370,v*96,seed+91)+.26*noise(flow*217,v*293,seed+92),micro=noise(u*397,v*421,seed+93),cloud=noise(flow*5.3,v*4.2,seed+97),chroma=noise(flow*19,v*8.2,seed+99),grain=(cells-.5)*.72+(micro-.5)*.28,basal=1-T.MathUtils.smoothstep(v,.025,.22),freeEdge=Math.min((1-Math.abs(u*2-1))*.5,1-v),margin=Math.exp(-freeEdge/.055)*(1-basal);
   // Broad pigment ribbons and narrow structural folds are separate fields.
   // A vein is not painted as the same dark line in every material channel.
   const spread=.27+.73*T.MathUtils.smoothstep(v,0,.90),growth=(u-.5)/spread+.5+.012*(noise(u*7,v*4,seed+171)-.5);
   const ribbon=.42*noise(growth*38,v*8.7,seed+173)+.33*noise(growth*79,v*18.3,seed+179)+.25*noise(growth*151,v*44.1,seed+181);
   const tissuePigment=.30*noise(growth*8.5,v*2.2,seed+191)+.70*ribbon;
   const pigment=clamp(.48+.72*(cloud-.5)+.86*(tissuePigment-.5)+.23*(chroma-.5)+.055*grain,.05,.95),density=(.056+.134*(1-(u*2-1)**2)*Math.pow(1-v,.8))*(1+.10*(cells-.5)),transmit=clamp(Math.exp(-density*7.4)*(.90+.16*margin)*(1-.62*basal),.07,.85);
   rgb=[245+grain*20+(ribbon-.5)*22+(cloud-.5)*7-vascular*.4,238+grain*22+(ribbon-.5)*34+(cloud-.5)*14-vascular,240+grain*21+(ribbon-.5)*28+(chroma-.5)*12-vascular*.6];
   r=.43+.105*noise(flow*24,v*33,seed+151)+.045*grain+.038*(cloud-.5)+.018*(ribbon-.5)+.010*vascular;
   z=.0000050*(cells-.5)+.0000009*(micro-.5)+.0000020*(fibre-.5)+.0000050*vascular+.0000032*(noise(growth*39,v*5.4,seed+193)-.5);t=transmit;
   // Preserve the existing R response and opaque alpha. G is embedded pigment;
   // B is soft colour striation, not a thresholded vascular ink mask.
   thin.set([Math.round(t*255),Math.round(pigment*255),Math.round(clamp(.50+.70*(ribbon-.5)+.90*grain)*255),255],i);
  }
  else if(leaf){const mid=Math.exp(-Math.pow((u-.50)/.014,2)),wax=noise(u*23,v*19,seed+31),pigment=(broad-.5)*4+(fibre-.5)*2+(wax-.5)*3,vascular=Math.exp(-Math.pow((noise(warp*39,v*2.1,seed+42)-.68)*12,2)),fine=noise(u*291,v*367,seed+49);rgb=[73+pigment+mid*5+vascular*2,114+pigment+mid*7+vascular*4,64+pigment+mid*3+vascular*2];r=.58+.075*(wax-.5)+.070*(fine-.5)+.015*mid;z=.0000022*(fibre-.5)+.0000032*(strand-.5)+.000015*mid+.0000018*(fine-.5);t=.23;}
  else if(kind==='pollen'){const grains=noise(u*179,v*439,seed+121),dust=Math.pow(grains,3.5)*(.25+.75*noise(u*13,v*19,seed+125)),groove=Math.exp(-(((u-.5)/.036)**2));rgb=[53+dust*116-groove*15,34+dust*101-groove*12,45+dust*49-groove*12];r=.80+.13*(grains-.5);z=.000008*(grains-.5)-.000008*groove+.000003*(fibre-.5);t=0;}
  else if(kind==='stigma'){const papilla=noise(u*137,v*171,seed+137),cluster=noise(u*17,v*21,seed+139),groove=Math.exp(-(((strand-.52)*13)**2));rgb=[204+(cluster-.5)*13+(papilla-.5)*12,205+(cluster-.5)*10+(papilla-.5)*10,146+(cluster-.5)*9+(papilla-.5)*8];r=.83+.11*(papilla-.5);z=.000006*(papilla-.5)+.0000015*(cluster-.5);t=0;}
  else{const pigment=(broad-.5)*4+(fibre-.5)*2;rgb=[82+pigment,119+pigment,60+pigment];r=.54+.040*(cell-.5);z=.0000020*(fibre-.5)+.0000008*(cell-.5);t=0;}
  colour.set([...rgb.map(c=>Math.round(clamp(c,0,255))),255],i);const q=Math.round(clamp(r,.30,.95)*255),a=Math.round(t*255);rough.set([q,q,q,255],i);if(!petal)thin.set([a,a,a,255],i);height[y*w+x]=z;
 }
 const sx=petal?.038:leaf?.030:kind==='stigma'?.005:kind==='pollen'?.005:.010,sy=petal?.048:leaf?.12:kind==='pollen'?.007:kind==='stigma'?.005:.20;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*sx/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*sy/h),len=Math.hypot(dx,dy,1),i=(y*w+x)*4;normal.set([Math.round((.5-dx/len*.5)*255),Math.round((.5-dy/len*.5)*255),Math.round((.5+.5/len)*255),255],i);}
 const maps={map:tex(colour,w,h,true),normalMap:tex(normal,w,h),roughnessMap:tex(rough,w,h),thinMap:tex(thin,w,h)};cache.set(key,maps);return maps;
}
export function applyTulipPalette(material,part,variant='pink'){
 if(part.kind==='stem'&&material.userData.tulipNeckUniforms){const p=TULIP_PALETTES[variant]||TULIP_PALETTES.pink;material.userData.tulipNeckUniforms.tulipNeckTint.value.setRGB(...p.root);return material;}
 if(part.kind!=='petal')return material;const p=TULIP_PALETTES[variant]||TULIP_PALETTES.pink,k=part.source.surfaceVariant||0,phase=k*2.399963;
 material.color.setRGB(p.tint[0]*(.975+.017*Math.sin(phase)),p.tint[1]*(.98+.032*Math.cos(phase+.8)),p.tint[2]*(.98+.022*Math.sin(phase+1.5)));material.userData.tulipPalette=variant;
 const u=material.userData.tulipUniforms;if(u){u.tulipRootTint.value.setRGB(...p.root);u.tulipEdgeTint.value.setRGB(...p.edge);u.tulipPigmentTint.value.setRGB(...p.pigment);u.tulipPhase.value=phase;u.tulipAbsorption.value.fromArray(p.absorption);}return material;
}
function installTissue(material,petal,thinMap){
 const uniforms={tulipThinMap:{value:thinMap},tulipRootTint:{value:new T.Color()},tulipEdgeTint:{value:new T.Color()},tulipPigmentTint:{value:new T.Color()},tulipPhase:{value:0},tulipTransport:{value:1},tulipAbsorption:{value:new T.Vector3()},tulipScatter:{value:8.5},tulipViewToRest:{value:new T.Matrix3()},tulipLocalField:{value:1},tulipSoftWidth:{value:.0026}};material.userData.tulipUniforms=uniforms;
 const cameraToWorld=new T.Matrix3();if(petal)material.onBeforeRender=(_renderer,_scene,camera,_geometry,object)=>{uniforms.tulipViewToRest.value.setFromMatrix4(object.matrixWorld).invert().multiply(cameraToWorld.setFromMatrix4(camera.matrixWorld));};
 material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='attribute vec2 tulipTissue;\nattribute float tulipAmbient;\nvarying vec2 vTulipTissue;\nvarying float vTulipAmbient;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTulipTissue=tulipTissue;\nvTulipAmbient=tulipAmbient;');shader.fragmentShader='varying vec2 vTulipTissue;\nvarying float vTulipAmbient;\nuniform sampler2D tulipThinMap;\nuniform vec3 tulipRootTint;\nuniform vec3 tulipEdgeTint;\nuniform vec3 tulipPigmentTint;\nuniform float tulipPhase;\nuniform float tulipTransport;\nuniform vec3 tulipAbsorption;\nuniform float tulipScatter;\n'+shader.fragmentShader;
  if(petal)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec4 tissueField=texture2D(tulipThinMap,vMapUv);
   float pigmentField=smoothstep(.08,.92,tissueField.g+.025*sin(tulipPhase));
   float rootExtent=.32+.065*(tissueField.g-.5)+.015*sin(tulipPhase);
   float basalPigment=pow(1.0-smoothstep(.015,rootExtent,vMapUv.y),1.65);
   float freeMargin=min((1.0-abs(vMapUv.x*2.0-1.0))*.5,1.0-vMapUv.y);
   float paleMargin=exp(-freeMargin/.014)*smoothstep(.08,.40,vMapUv.y);
   float paleVascular=exp(-pow((vMapUv.x-.50-.035*sin(tulipPhase))/.19,2.0))*(1.0-smoothstep(.08,.72,vMapUv.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,tulipPigmentTint,.48*pigmentField*smoothstep(.10,.60,vMapUv.y));
   float neckFade=pow(1.0-smoothstep(.010,rootExtent*.82,vMapUv.y),1.55);
   float basalFlame=exp(-pow((vMapUv.y-.22)/.18,2.0))*exp(-pow((vMapUv.x-.50-.025*sin(tulipPhase))/.27,2.0))*(.74+.26*tissueField.g);
   diffuseColor.rgb=mix(diffuseColor.rgb,tulipPigmentTint,basalFlame*(.10+.025*sin(tulipPhase+1.0)));
   float rootHeight=vMapUv.y*(.045+.0015*sin(tulipPhase));
   rootHeight-=(.00105+.00012*sin(tulipPhase))*pow(1.0-smoothstep(0.0,.0030,rootHeight),2.0);
   float rootGrowth=smoothstep(-.0015,.0015,rootHeight);
   vec3 attachedTint=mix(vec3(.0844,.1845,.0452),tulipRootTint,.90*pow(rootGrowth,1.30));
   vec3 basalTissueTint=mix(attachedTint,mix(tulipRootTint,tulipEdgeTint,.52*smoothstep(.015,.14,vMapUv.y)),smoothstep(.0015,.0030,rootHeight));
   diffuseColor.rgb=mix(diffuseColor.rgb,basalTissueTint,neckFade*mix(.94,.82,smoothstep(.02,.07,vMapUv.y))+paleVascular*.040);
   float paleBodyLane=exp(-pow((vMapUv.x-.46-.045*sin(tulipPhase)-.015*sin(vMapUv.y*6.0+tulipPhase))/(.16+.045*vMapUv.y),2.0))*smoothstep(.13,.35,vMapUv.y)*(1.0-smoothstep(.78,1.0,vMapUv.y));
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(tulipPigmentTint,tulipEdgeTint,.88),paleBodyLane*(.08+.020*cos(tulipPhase))*(.30+.70*(1.0-tissueField.g)));
   diffuseColor.rgb=mix(diffuseColor.rgb,tulipEdgeTint,paleMargin*.035);
   diffuseColor.rgb*=1.0+.16*(tissueField.b-.5);`);
  if(petal){
   shader.vertexShader=`attribute vec3 tulipVis0;
    attribute vec3 tulipVis1;
    attribute vec3 tulipVis2;
    varying vec3 vTulipVis0;
    varying vec3 vTulipVis1;
    varying vec3 vTulipVis2;
   `+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vTulipVis0=tulipVis0;vTulipVis1=tulipVis1;vTulipVis2=tulipVis2;
   `);
   shader.fragmentShader=`varying vec3 vTulipVis0;
    varying vec3 vTulipVis1;
    varying vec3 vTulipVis2;
    uniform mat3 tulipViewToRest;
    uniform float tulipLocalField;
    uniform float tulipSoftWidth;
   `+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>
    vec3 tulipOpticalTransport(float backCos,float forwardCos){
     vec4 tissue=texture2D(tulipThinMap,vMapUv);float u=vMapUv.x*2.0-1.0;
     float thickness=(.056+.134*(1.0-u*u)*pow(max(0.0,1.0-vMapUv.y),.8))*(.94+.12*tissue.b);
     float path=thickness*inversesqrt(max(.28,backCos));
     vec3 extinction=tulipAbsorption*(.68+.95*tissue.g)+vec3(.16*tulipScatter);
     float g=.22,phase=(1.0-g*g)/pow(max(.2,1.0+g*g-2.0*g*forwardCos),1.5);
     return exp(-extinction*path)*(.62+.20*phase);
    }
    float tulipAreaVisibility(vec3 viewDirection){
     vec3 d=normalize(tulipViewToRest*viewDirection);
     float v=dot(vTulipVis0,vec3(.282095,.488603*d.y,.488603*d.z))
       +dot(vTulipVis1,vec3(.488603*d.x,1.092548*d.x*d.y,1.092548*d.y*d.z))
       +dot(vTulipVis2,vec3(.315392*(3.0*d.z*d.z-1.0),1.092548*d.x*d.z,.546274*(d.x*d.x-d.y*d.y)));
     return mix(1.0,clamp(v,.055,1.0),tulipLocalField);
    }
    #if defined(USE_SHADOWMAP)
    float tulipDepthCompare(sampler2D shadowMap,vec2 uv,float compare){
     return step(compare,unpackRGBAToDepth(textureLod(shadowMap,uv,0.0)));
    }
    float tulipShadowLerp(sampler2D shadowMap,vec2 size,vec2 uv,float compare){
     vec2 texel=1.0/size,coordinate=uv*size-.5,f=fract(coordinate),base=(floor(coordinate)+.5)*texel;
     return mix(mix(tulipDepthCompare(shadowMap,base,compare),tulipDepthCompare(shadowMap,base+vec2(texel.x,0.0),compare),f.x),
       mix(tulipDepthCompare(shadowMap,base+vec2(0.0,texel.y),compare),tulipDepthCompare(shadowMap,base+texel,compare),f.x),f.y);
    }
    vec3 tulipTissueShadow(sampler2D shadowMap,vec2 size,float intensity,float bias,vec4 coordinate){
     vec3 c=coordinate.xyz/coordinate.w;c.z+=bias;
     if(c.x<0.0||c.x>1.0||c.y<0.0||c.y>1.0||c.z>1.0)return vec3(1.0);
     vec3 result=vec3(0.0);
     result+=vec3(0.09453452,0.22902855,0.12952571)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.1767767,0.0000000),c.z);
     result+=vec3(0.08900418,0.17745989,0.11538910)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.2257722,0.2068258),c.z);
     result+=vec3(0.08379738,0.13750256,0.10279537)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.0345581,-0.3937712),c.z);
     result+=vec3(0.07889518,0.10654213,0.09157614)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.2845712,0.3711728),c.z);
     result+=vec3(0.07427976,0.08255283,0.08158140)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.5222232,-0.0923739),c.z);
     result+=vec3(0.06993434,0.06396502,0.07267749)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.4946954,-0.3146847),c.z);
     result+=vec3(0.06584314,0.04956250,0.06474537)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.1654659,0.6155250),c.z);
     result+=vec3(0.06199127,0.03840288,0.05767897)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.3155615,-0.6075944),c.z);
     result+=vec3(0.05836474,0.02975599,0.05138381)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.6846422,0.2500302),c.z);
     result+=vec3(0.05495036,0.02305605,0.04577571)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.7122561,0.2940090),c.z);
     result+=vec3(0.05173573,0.01786469,0.04077969)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.3433545,-0.7337286),c.z);
     result+=vec3(0.04870916,0.01384223,0.03632894)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.2537302,0.8089320),c.z);
     result+=vec3(0.04585964,0.01072548,0.03236395)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.7647459,-0.4431859),c.z);
     result+=vec3(0.04317682,0.00831050,0.02883170)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(0.8971340,-0.1972324),c.z);
     result+=vec3(0.04065095,0.00643929,0.02568497)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.5475069,0.7787722),c.z);
     result+=vec3(0.03827284,0.00498940,0.02288168)*tulipShadowLerp(shadowMap,size,c.xy+tulipSoftWidth*vec2(-0.1264868,-0.9760897),c.z);
     return mix(vec3(1.0),result,intensity);
    }
    vec2 tulipReceiverSlope(vec3 c){
     vec3 dx=dFdx(c),dy=dFdy(c);float det=dx.x*dy.y-dx.y*dy.x;
     return abs(det)>1e-12?vec2(dx.z*dy.y-dy.z*dx.y,dx.x*dy.z-dy.x*dx.z)/det:vec2(0.0);
    }
    float tulipPlaneTap(sampler2D shadowMap,vec2 size,vec3 c,vec2 offset,vec2 slope){
     return tulipShadowLerp(shadowMap,size,c.xy+offset,c.z+clamp(dot(slope,offset),-.006,.006));
    }
    float tulipPenumbra(sampler2D shadowMap,vec3 c,vec2 slope){
     // Orthographic directional map: search depth, then grow the filter only
     // with receiver/blocker separation. Contact retains definition.
     float blockers=0.0,total=0.0;
     for(int k=0;k<8;k++){
      float a=float(k)*2.39996323,r=.0048*sqrt((float(k)+.5)/8.0);
      float d=unpackRGBAToDepth(textureLod(shadowMap,c.xy+r*vec2(cos(a),sin(a)),0.0));
      float receiver=c.z+clamp(dot(slope,r*vec2(cos(a),sin(a))),-.006,.006);
      if(d<receiver-.00012){total+=receiver-d;blockers+=1.0;}
     }
     float gap=blockers>0.0?total/max(1.0,blockers):0.0;
     return clamp(.00085+gap*2.15,.00085,.014);
    }
    float tulipSoftShadow(sampler2D shadowMap,vec2 size,float intensity,float bias,float radius,vec4 coordinate,vec2 slope){
     vec3 c=coordinate.xyz/coordinate.w;c.z+=bias;
     if(c.x<0.0||c.x>1.0||c.y<0.0||c.y>1.0||c.z>1.0)return 1.0;
     float filterWidth=max(tulipPenumbra(shadowMap,c,slope),tulipSoftWidth*(.45+.55*texture2D(tulipThinMap,vMapUv).r));
     float s=(tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.1767767,0.0000000),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.2257722,0.2068258),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.0345581,-0.3937712),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.2845712,0.3711728),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.5222232,-0.0923739),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.4946954,-0.3146847),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.1654659,0.6155250),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.3155615,-0.6075944),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.6846422,0.2500302),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.7122561,0.2940090),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.3433545,-0.7337286),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.2537302,0.8089320),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.7647459,-0.4431859),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(0.8971340,-0.1972324),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.5475069,0.7787722),slope)
       +tulipPlaneTap(shadowMap,size,c,filterWidth*vec2(-0.1264868,-0.9760897),slope))/16.0;
     return mix(1.0,s,intensity);
    }
    #endif
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    float marginDistance=min((1.0-abs(vMapUv.x*2.0-1.0))*.5,1.0-vMapUv.y);
    roughnessFactor=max(roughnessFactor,.43+.10*exp(-marginDistance/.018));
   `);
   const oppositeShadow=`
    #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
    varying vec4 vTulipOppositeShadow[NUM_DIR_LIGHT_SHADOWS];
    #endif
   `;
   shader.vertexShader=oppositeShadow+shader.vertexShader;
   shader.fragmentShader=oppositeShadow+shader.fragmentShader;
   shader.vertexShader=shader.vertexShader.replace('#include <shadowmap_vertex>',`#include <shadowmap_vertex>
    #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
    float tissueU=uv.x*2.0-1.0;
    float tissueThickness=.000056+.000134*(1.0-tissueU*tissueU)*pow(max(0.0,1.0-uv.y),.8);
    vec4 oppositeSurface=worldPosition-vec4(shadowWorldNormal*(tissueThickness+.000025),0.0);
    #pragma unroll_loop_start
    for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
     vTulipOppositeShadow[i]=directionalShadowMatrix[i]*oppositeSurface;
    }
    #pragma unroll_loop_end
    #endif
   `);
  }
  const chunk=T.ShaderChunk.lights_fragment_begin,start=chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),end=chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'),anchor='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';if(start<0||end<0||!chunk.slice(start,end).includes(anchor))throw Error('Tulip light hook changed');
  const transport=petal?`
   // Query the opposite skin in world space, skipping this thin sheet only.
   // Other petals retain their real shadowing; this is opaque diffuse transport.
   float backCos=max(0.0,-dot(nonPerturbedNormal,directLight.direction));
   vec3 tulipVisibility=vec3(1.0);
   #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
   tulipVisibility=(directLight.visible&&receiveShadow)?tulipTissueShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias,vTulipOppositeShadow[i]):vec3(1.0);
   #endif
   vec3 transmittedColour=tulipOpticalTransport(backCos,dot(-directLight.direction,geometryViewDir));
   float backScatter=.68*pow(backCos,.72);
   reflectedLight.directDiffuse+=directionalLight.color*tulipVisibility*BRDF_Lambert(transmittedColour)*backScatter*tulipTransport;
  `:`
   float tulipVisibility=1.0;
   #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
   tulipVisibility=(directLight.visible&&receiveShadow)?getShadow(directionalShadowMap[i],directionalLightShadow.shadowMapSize,directionalLightShadow.shadowIntensity,directionalLightShadow.shadowBias-.00018,directionalLightShadow.shadowRadius,vDirectionalShadowCoord[i]):1.0;
   #endif
   float tulipBack=pow(max(0.0,-dot(geometryNormal,directLight.direction)),1.35);
   float tulipThin=texture2D(tulipThinMap,vMapUv).r;
   reflectedLight.directDiffuse+=directionalLight.color*tulipVisibility*BRDF_Lambert(material.diffuseColor)*tulipBack*tulipThin*.19;
  `;
  let block=chunk.slice(start,end).replace(anchor,anchor+transport),suffix=chunk.slice(end);
  if(petal){
   block=block.replaceAll('getShadow(', 'tulipSoftShadow(');
   block=block.replaceAll('vDirectionalShadowCoord[ i ] )','vDirectionalShadowCoord[ i ], tulipDirSlope[ i ] )');
   const scatterAnchor=anchor+transport;
   block=block.replace(scatterAnchor,`{vec3 tissueBefore=reflectedLight.directDiffuse;
    ${anchor}
    vec3 halfVector=directLight.direction+geometryViewDir;halfVector*=inversesqrt(max(1e-6,dot(halfVector,halfVector)));
    float nl=max(0.0,dot(geometryNormal,directLight.direction)),nv=max(.05,abs(dot(geometryNormal,geometryViewDir))),lh=max(0.0,dot(directLight.direction,halfVector));
    float fl=pow(1.0-nl,5.0),fv=pow(1.0-nv,5.0),fss90=lh*lh*material.roughness;
    float fss=mix(1.0,fss90,fl)*mix(1.0,fss90,fv),ss=1.25*(fss*(1.0/max(.05,nl+nv)-.5)+.5);
    reflectedLight.directDiffuse=tissueBefore+(reflectedLight.directDiffuse-tissueBefore)*mix(1.0,clamp(ss,.78,1.45),.55);
    ${transport}
   }`);
   const areaAnchor='RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
   if(!suffix.includes(areaAnchor))throw Error('Tulip area light hook changed');
   suffix=suffix.replace(areaAnchor,`{vec3 diffuseBefore=reflectedLight.directDiffuse,specularBefore=reflectedLight.directSpecular;
    ${areaAnchor}
    vec3 areaCentre=rectAreaLight.position-geometryPosition;
    vec3 areaU=rectAreaLight.halfWidth*.68,areaV=rectAreaLight.halfHeight*.68;
    float localAreaVisibility=.32*tulipAreaVisibility(areaCentre)
     +.17*(tulipAreaVisibility(areaCentre+areaU+areaV)+tulipAreaVisibility(areaCentre+areaU-areaV)
       +tulipAreaVisibility(areaCentre-areaU+areaV)+tulipAreaVisibility(areaCentre-areaU-areaV));
    vec3 areaSurfaceDiffuse=reflectedLight.directDiffuse-diffuseBefore;
    reflectedLight.directDiffuse=diffuseBefore+areaSurfaceDiffuse*.76*localAreaVisibility;
    reflectedLight.directSpecular=specularBefore+(reflectedLight.directSpecular-specularBefore)*mix(.10,1.0,localAreaVisibility);
    vec3 corners[4];corners[0]=rectAreaLight.position+rectAreaLight.halfWidth-rectAreaLight.halfHeight;
    corners[1]=rectAreaLight.position-rectAreaLight.halfWidth-rectAreaLight.halfHeight;
    corners[2]=rectAreaLight.position-rectAreaLight.halfWidth+rectAreaLight.halfHeight;
    corners[3]=rectAreaLight.position+rectAreaLight.halfWidth+rectAreaLight.halfHeight;
    vec3 areaDirection=normalize(rectAreaLight.position-geometryPosition);
    float areaBackCos=max(0.0,-dot(nonPerturbedNormal,areaDirection));
    // A modest normal-cone convolution approximates lateral tissue diffusion.
    // This only redistributes incident area-light energy; it adds no unlit term.
    vec3 coneFront=normalize(nonPerturbedNormal+areaDirection*.32);
    vec3 diffuseCone=LTC_Evaluate(coneFront,geometryViewDir,geometryPosition,mat3(1.0),corners)/1.32;
    reflectedLight.directDiffuse+=rectAreaLight.color*material.diffuseColor*diffuseCone*.24*localAreaVisibility;
    vec3 areaTissueColour=tulipOpticalTransport(areaBackCos,dot(-areaDirection,geometryViewDir));
    reflectedLight.directDiffuse+=rectAreaLight.color*areaTissueColour*LTC_Evaluate(-nonPerturbedNormal,geometryViewDir,geometryPosition,mat3(1.0),corners)*.61*localAreaVisibility*tulipTransport;
   }
   `);
  }
  const receiverPlanes=petal?`
   #if defined(USE_SHADOWMAP) && (NUM_DIR_LIGHT_SHADOWS > 0)
   vec2 tulipDirSlope[NUM_DIR_LIGHT_SHADOWS];
   #pragma unroll_loop_start
   for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
    tulipDirSlope[i]=tulipReceiverSlope(vDirectionalShadowCoord[i].xyz/vDirectionalShadowCoord[i].w);
   }
   #pragma unroll_loop_end
   #endif
  `:'';
  let lightingBegin=chunk.slice(0,start)+receiverPlanes+block+suffix;
  if(petal){
   const blend='.28+.12*texture2D(tulipThinMap,vMapUv).r';
   lightingBegin=lightingBegin.replace('getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal )',`mix(getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ),getHemisphereLightIrradiance( hemisphereLights[ i ], -geometryNormal ),${blend})`);
   const maps=T.ShaderChunk.lights_fragment_maps.replace('getIBLIrradiance( geometryNormal )',`mix(getIBLIrradiance( geometryNormal ),getIBLIrradiance( -geometryNormal ),${blend})`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>',maps);
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lightingBegin);
  const total='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;';if(!shader.fragmentShader.includes(total))throw Error('Tulip occlusion hook changed');shader.fragmentShader=shader.fragmentShader.replace(total,`float localVisibility=clamp(vTulipAmbient,.08,1.0);
   ${petal?'localVisibility=mix(max(localVisibility,.60),localVisibility,smoothstep(.005,.075,vMapUv.y));':''}
   reflectedLight.directDiffuse*=${petal?'1.0':'mix(.70,1.0,localVisibility)'};
   reflectedLight.indirectDiffuse*=${petal?'mix(vec3(.30)+.16*sqrt(clamp(material.diffuseColor,vec3(0.0),vec3(1.0))),vec3(1.0),localVisibility)':'vec3(mix(.24,1.0,localVisibility))'};
   reflectedLight.indirectSpecular*=mix(.28,1.0,sqrt(localVisibility));
   ${total}`);
 };material.customProgramCacheKey=()=>petal?'tulip-embedded-pigment-soft-fibres-v23':'tulip-waxy-curved-leaf-v13';return material;
}
function installTulipNeck(material,part,variant){
 const uniforms={tulipNeckTint:{value:new T.Color()}};material.userData.tulipNeckUniforms=uniforms;
 material.onBeforeCompile=shader=>{Object.assign(shader.uniforms,uniforms);shader.vertexShader='attribute float tulipNeck;\nvarying float vTulipNeck;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTulipNeck=tulipNeck;');shader.fragmentShader='varying float vTulipNeck;\nuniform vec3 tulipNeckTint;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,tulipNeckTint,.90*pow(clamp(vTulipNeck,0.0,1.0),1.30));');};material.customProgramCacheKey=()=> 'tulip-continuous-neck-v23';return applyTulipPalette(material,part,variant);
}
export function tulipMaterial(part,variant='pink'){
 const kind=part.kind,variation=part.source.surfaceVariant||0;
 if(kind==='petal'||kind==='leaf'){const petal=kind==='petal',maps=tulipMaps(petal?'petal':'leaf',variation%(petal?6:2)),{thinMap,...surface}=maps,m=installTissue(new T.MeshPhysicalMaterial({color:0xffffff,...surface,roughness:1,normalScale:new T.Vector2(petal?.56:.60,petal?.56:.60),ior:petal?1.36:1.43,specularIntensity:petal?.34:.42,envMapIntensity:petal?.48:.48,anisotropy:petal?.07:.19,anisotropyRotation:Math.PI/2,side:T.FrontSide}),petal,thinMap);return applyTulipPalette(m,part,variant);}
 if(kind==='stigma'){const {thinMap,...maps}=tulipMaps('stigma',0);return new T.MeshPhysicalMaterial({...maps,roughness:1,normalScale:new T.Vector2(.50,.50),specularIntensity:.18,ior:1.38});}
 if(kind==='filament')return new T.MeshPhysicalMaterial({vertexColors:true,color:0xffffff,roughness:.65,specularIntensity:.23,ior:1.38});
 if(kind==='anther'){const {thinMap,...maps}=tulipMaps('pollen',0);return new T.MeshPhysicalMaterial({...maps,roughness:1,normalScale:new T.Vector2(.65,.65),specularIntensity:.23,ior:1.38});}
 if(kind==='rachis'&&part.leafKey){const {thinMap,...maps}=tulipMaps('leaf',variation%2);return new T.MeshPhysicalMaterial({color:0xffffff,...maps,roughness:1,normalScale:new T.Vector2(.50,.50),ior:1.43,specularIntensity:.42,envMapIntensity:.48});}
 if(kind==='stem'||kind==='rachis'||kind==='receptacle'){const {thinMap,...maps}=tulipMaps('stem',0),m=new T.MeshPhysicalMaterial({color:0xffffff,...maps,roughness:1,normalScale:new T.Vector2(.40,.40),specularIntensity:.34,ior:1.42});return kind==='stem'&&part.geometry.attributes.tulipNeck?installTulipNeck(m,part,variant):m;}
 return new T.MeshPhysicalMaterial({color:kind==='filament'?0xc5b5a1:kind==='stigma'?0xe0cbb1:0xb1ba83,roughness:kind==='stigma'?.74:.60,specularIntensity:.27,ior:1.40});
}
