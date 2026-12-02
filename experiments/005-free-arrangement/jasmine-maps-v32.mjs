import * as T from 'three';
import {jasmineVeins} from './jasmine-veins-v25.mjs';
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
   let vascular=0;for(let lane=0;lane<9;lane++){const laneSeed=hash(lane,3,seed),start=-.95+lane*.233+.10*(laneSeed-.5),curve=.075*Math.sin(v*(2.1+laneSeed)+lane*1.7+seed)+.026*(noise(v*5,lane,seed+71)-.5),c=start*(.80+.20*v)+curve,spread=.010+.011*v+.003*laneSeed,gate=T.MathUtils.smoothstep(v,.07+.11*laneSeed,.26+.10*laneSeed)*(1-T.MathUtils.smoothstep(v,.77+.12*laneSeed,.98)),fade=gate*(.22+.78*noise(lane*3.1,v*8.3,seed+72));vascular+=Math.exp(-Math.pow((u-c)/spread,2))*fade;const forkAt=.23+.28*hash(lane,7,seed),branch=c+(lane%2?1:-1)*(.10+.11*laneSeed)*T.MathUtils.smoothstep(v,forkAt,.88);vascular+=.32*Math.exp(-Math.pow((u-branch)/(.009+.008*v),2))*fade*T.MathUtils.smoothstep(v,forkAt,forkAt+.18);}
   const epidermis=noise(growth*84,v*25,seed+64)-.5,relief=vascular-.17,shade=(cloud-.5)*4.2+.50*fibre+.60*epidermis+.24*relief;
   rgb=[247+shade-4*base+2*v,247+shade-4*base+2*v,243+shade-9*base+3*v];r=.68+.055*(cloud-.5)+.018*fibre+.012*relief+.012*epidermis; height[y*w+x]=.0000010*(cell-.5)+.0000003*(fine-.5)+.0000036*fibre+.0000030*vein*Math.sin(Math.PI*v)+.0000090*vascular+.0000021*epidermis;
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
