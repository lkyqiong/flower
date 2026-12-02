import * as T from 'three';
const cache=new Map(),lerp=(a,b,t)=>a+(b-a)*t;
function hash(x,y,s){const t=Math.sin(x*127.1+y*311.7+s*77.2)*43758.5453;return t-Math.floor(t);}
function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return lerp(lerp(hash(i,j,s),hash(i+1,j,s),a),lerp(hash(i,j+1,s),hash(i+1,j+1,s),a),b);}
function texture(data,w,h,colour=false){const t=new T.DataTexture(data,w,h,T.RGBAFormat);t.colorSpace=colour?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
export function chamomileMaps(kind){if(cache.has(kind))return cache.get(kind);const white=kind==='ray',w=white?512:128,h=white?768:256,c=new Uint8Array(w*h*4),n=new Uint8Array(w*h*4),r=new Uint8Array(w*h*4),o=new Uint8Array(w*h*4),height=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const u=x/(w-1),v=y/(h-1),k=(y*w+x)*4,cloud=noise(u*7,v*9)-.5,drift=u+.008*Math.sin(v*6),fibre=noise(drift*115,v*23,1)-.5;let colour,z,rough;
  if(white){let veins=0;for(const p of [.24,.49,.74])veins+=Math.exp(-Math.pow((u-p-.009*Math.sin(v*4+p*11))/.015,2));const root=1-T.MathUtils.smoothstep(v,.02,.42),grain=noise(u*221,v*193,2)-.5;
   colour=[249-5*root+4*cloud+1.2*fibre,248-6*root+4*cloud+fibre,241-10*root+4*cloud+fibre];z=.0000027*veins+.0000024*fibre+.0000011*grain;rough=.78+.06*cloud+.025*grain;
   const path=Math.round(255*Math.max(0,Math.min(1,.48+.22*fibre+.13*veins+.15*cloud)));o[k]=o[k+1]=o[k+2]=path;o[k+3]=255;
  }else{const stem=kind==='stem',ridge=Math.cos(u*Math.PI*16+v*.3);colour=stem?[89+8*cloud,116+12*cloud,45+6*cloud]:[66+9*cloud,111+13*cloud,40+6*cloud];z=.000002*fibre+(stem?.000003*ridge:0);rough=.81+.06*cloud;}
  height[y*w+x]=z;for(let q=0;q<3;q++)c[k+q]=Math.round(colour[q]);c[k+3]=255;r[k]=r[k+1]=r[k+2]=Math.round(rough*255);r[k+3]=255;
 }
 const sx=white?.0027:.003,sy=white?.0075:.03;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*sx/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*sy/h),len=Math.hypot(dx,dy,1),k=(y*w+x)*4;n[k]=Math.round(127.5-dx/len*127.5);n[k+1]=Math.round(127.5-dy/len*127.5);n[k+2]=Math.round(127.5+127.5/len);n[k+3]=255;}
 const result={map:texture(c,w,h,true),normalMap:texture(n,w,h),roughnessMap:texture(r,w,h)};if(white)result.opticalThickness=texture(o,w,h);cache.set(kind,result);return result;
}
