import * as T from 'three';
import {callaGrowth} from './calla-growth-v36.mjs';
import {callaFloret} from './calla-florets-v36.mjs';
const cache=new Map(),mix=(a,b,t)=>a+(b-a)*t,sat=x=>Math.max(0,Math.min(1,x));
function hash(x,y,s=0){const v=Math.sin(x*127.1+y*311.7+s*19.3)*43758.5453;return v-Math.floor(v);}
function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b);}
function tex(data,w,h,color=false){const t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.flipY=false;t.needsUpdate=true;return t;}
export function callaMaps(kind){if(cache.has(kind))return cache.get(kind);const w=768,h=1024,colour=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4),height=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),cloud=noise(u*7,v*6),cell=noise(u*91,v*72,2)-.5,fine=noise(u*270,v*210,4)-.5,k=(y*w+x)*4;let rgb,r,z;
  if(kind==='spathe'){
   const drift=u+.003*Math.sin(v*6+u*5),fibre=noise(drift*230,v*13,7)-.5,broad=noise(drift*43,v*3.2,9)-.5,{vascular:vein}=callaGrowth(u,v),epidermis=noise(u*125,v*150,31)-.5;
   const tone=(cloud-.5)*6.5+2.2*fibre+1.3*cell+1.1*broad+.45*vein;rgb=[245+tone,245+tone,237+tone];r=.59+.080*(cloud-.5)+.030*fibre+.055*epidermis;z=.000010*fibre+.000027*vein+.000005*broad+.0000225*epidermis+.00000065*fine;
  }else if(kind==='spadix'){
   const {dome:floret,boundary,seed}=callaFloret(u,v),tone=(cloud-.5)*14+5*cell+5*(seed-.5);
   const male=T.MathUtils.smoothstep(v,.035,.24),femaleColour=[150+tone*.65+floret*10,166+tone*.60+floret*12,59+tone*.3+floret*3];
   rgb=[224+tone+floret*6,151+tone+floret*10,18+tone*.20+floret*3].map((c,i)=>mix(femaleColour[i],c,male));r=.87+.06*cell;z=(.000019*floret+.000008*fine)*(1-T.MathUtils.smoothstep(v,.96,1));
  }else{const fibre=noise(u*88,v*7,9)-.5,tone=(cloud-.5)*10+3*fibre;rgb=[109+tone,143+tone,67+tone*.7];r=.55+.06*(cloud-.5);z=.0000025*fibre+.000001*cell;}
  height[y*w+x]=z;colour.set([...rgb.map(c=>Math.round(Math.max(0,Math.min(255,c)))),255],k);const b=Math.round(sat(r)*255);rough.set([b,b,b,255],k);
 }
 const sx=kind==='spathe'?.12:kind==='spadix'?.010:.012,sy=kind==='spathe'?.055:kind==='spadix'?.032:.238;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*sx/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*sy/h),n=Math.hypot(dx,dy,1),k=(y*w+x)*4;normal.set([(.5-dx/n*.5)*255,(.5-dy/n*.5)*255,(.5+.5/n)*255,255].map(Math.round),k);}
 const maps={map:tex(colour,w,h,true),normalMap:tex(normal,w,h),roughnessMap:tex(rough,w,h)};cache.set(kind,maps);return maps;
}
