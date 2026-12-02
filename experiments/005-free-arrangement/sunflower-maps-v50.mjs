import * as T from 'three';
const cache=new Map(),mix=(a,b,t)=>a+(b-a)*t,clamp=x=>Math.max(0,Math.min(1,x));
function hash(x,y,s=0){const a=Math.sin(x*127.1+y*311.7+s*23.71)*43758.5453;return a-Math.floor(a);}
function noise(x,y,s=0){const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b);}
// Jittered papillary relief, filtered by the normal-map mip chain. Appearance-scale
// microstructure inspired by epidermis photographs, not a measured cell scan.
let papillaSites=null;
function preparePapillaSites(){if(papillaSites)return;papillaSites=new Float64Array(190*366*2);for(let j=0;j<366;j++)for(let i=0;i<190;i++){const k=(j*190+i)*2;papillaSites[k]=.2+.6*hash(i-4,j-2,24);papillaSites[k+1]=.2+.6*hash(i-4,j-2,25);}}
function papilla(x,y){const i=Math.floor(x),j=Math.floor(y);let d=2;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const k=((j+b+2)*190+i+a+4)*2,cx=i+a+papillaSites[k],cy=j+b+papillaSites[k+1];d=Math.min(d,Math.hypot(x-cx,y-cy));}return Math.max(0,1-d/.78)**1.6;}
export function sunflowerVeins(u,v){
 const t=(u-.5)*2,mid=Math.exp(-Math.pow(t/.022,2)),basal=Math.exp(-Math.pow((Math.abs(t)-.65*v*(1-v)**.3)/.022,2))*(1-T.MathUtils.smoothstep(v,.45,.85));let side=0;
 for(let j=0;j<8;j++){const start=.10+j*.10,curve=start+.37*Math.pow(Math.abs(t),.78)+.014*Math.sin(Math.abs(t)*4+j);side=Math.max(side,Math.exp(-Math.pow((v-curve)/.008,2))*(1-T.MathUtils.smoothstep(Math.abs(t),.80,1)));}
 return mid+.62*basal+.35*side;
}
const veinCentres=[.10,.27,.47,.66,.88],veinWidths=[.014,.010,.016,.012,.013],veinStrengths=[.65,.8,1,.75,.65];
function rayVeinRow(v){return {centres:veinCentres.map((x,j)=>x+.012*Math.sin(v*4.3+j*1.7)+.008*Math.sin(v*9+j)),widths:veinWidths.map((w,j)=>w*(.78+.44*noise(j*2,v*7,31))),strengths:veinStrengths.map((a,j)=>a*(.62+.65*noise(j*3,v*9,32))),envelope:(.58+.42*Math.sin(Math.PI*v))*(1-.40*T.MathUtils.smoothstep(v,.78,1))};}
function rayVeinsAt(u,row){let value=0;for(let j=0;j<5;j++){const d=(u-row.centres[j])/row.widths[j];value+=row.strengths[j]*Math.exp(-d*d)*row.envelope;}return Math.min(1.5,value);}
export function sunflowerRayVeins(u,v){return rayVeinsAt(u,rayVeinRow(v));}
function tex(a,w,h,c=false){const t=new T.DataTexture(a,w,h,T.RGBAFormat);t.colorSpace=c?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=T.RepeatWrapping;t.flipY=false;t.anisotropy=8;t.needsUpdate=true;return t;}
export function sunflowerMaps(kind){
 if(cache.has(kind))return cache.get(kind);if(kind==='ray')preparePapillaSites();const w=kind==='ray'?1024:512,h=kind==='ray'?1024:768,col=new Uint8Array(w*h*4),norm=new Uint8Array(w*h*4),rough=new Uint8Array(w*h*4),optical=kind==='ray'?new Uint8Array(w*h*4):null,height=new Float32Array(w*h);
 for(let y=0;y<h;y++){const rowVeins=kind==='ray'?rayVeinRow(y/(h-1)):null;for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),cloud=noise(u*6,v*7)-.5,grain=noise(u*160,v*150,2)-.5,k=(y*w+x)*4;let rgb,z,r;
  if(kind==='ray'){
   const drift=u+.006*Math.sin(v*7+u*5)+.008*(noise(u*5,v*4,12)-.5),vascular=noise(drift*42,v*5,6)-.5,
   fibre=noise(drift*172,v*18,3)-.5,fineFibre=noise(drift*360,v*51,9)-.5,
   cells=papilla(drift*180,v*360)-.35,pigment=noise(u*15,v*21,14)-.5,
   veins=rayVeinsAt(u,rowVeins),fade=T.MathUtils.smoothstep(v+.17*cloud+.055*Math.sin(u*7),.015,.88),
   // Broad, irregular pigment regions and fine relief share a growth direction,
   // but are not identical dark lines painted onto every vein.
   tone=9*cloud+1.6*fibre+.7*fineFibre+6*vascular+6*pigment,
   edge=T.MathUtils.smoothstep(Math.abs(u*2-1),.64,1),
   // Mesoscopic shallow furrows break up into finer, non-uniform growth lines.
   // Pigment domains are independent of this height field, avoiding ink stripes.
   furrow=noise(drift*79+.20*noise(drift*12,v*8,40),v*11,41)-.5,
   broken=.45+.55*noise(drift*26,v*43,42),
   warm=noise(drift*11,v*4,43)-.5;
   rgb=[250+5*fade+tone*.44+2*warm,185+17*fade+tone*.82+6*warm+2*vascular-1.0*veins+edge,13+9*fade+tone*.24+3*warm];
   z=.000009*fibre+.0000024*fineFibre+.000007*vascular+.000029*veins+.0000042*cells+.000018*furrow*broken;
   r=.755+.060*cloud+.024*fibre+.016*veins+.050*cells+.025*warm;
   const path=Math.round(clamp(.48+.25*fibre+.26*vascular+.20*pigment+.21*veins+.15*furrow-.08*edge)*255);optical[k]=optical[k+1]=optical[k+2]=path;optical[k+3]=255;
  }else if(kind==='bract'){
   const veins=sunflowerVeins(u,v),tone=22*cloud+6*grain,mid=1-Math.abs(2*u-1);
   rgb=[47+tone*.65+8*veins+3*v,78+tone+11*veins-6*v,31+tone*.55+4*veins];z=.000043*veins+.000012*noise(u*58,v*70,7)+.000004*grain;r=.74+.09*cloud+.06*grain+.035*mid;
  }else if(kind==='leaf'){
   const veins=sunflowerVeins(u,v),tone=15*cloud+7*grain,network=Math.sin(u*174+v*83)*Math.sin(v*223-u*39);
   rgb=[51+tone*.65+14*veins,91+tone+18*veins,33+tone*.5+7*veins];z=.000075*veins+.000018*noise(u*58,v*70,7)+.000007*grain+.000002*network;r=.84+.07*cloud+.07*grain;
  }else if(kind==='receptacle'){const fibre=noise(u*53,v*9,4)-.5;rgb=[39+15*cloud,64+21*cloud,25+10*cloud];z=.000025*noise(u*40,v*34)+.000005*fibre;r=.79+.07*grain;
  }else{const fibre=noise(u*88,v*7,4)-.5,tone=12*cloud+5*fibre;rgb=[99+tone,119+tone,49+tone*.5];z=.000007*fibre+.000002*grain;r=.80+.09*cloud;}
  height[y*w+x]=z;for(let c=0;c<3;c++)col[k+c]=Math.round(Math.max(0,Math.min(255,rgb[c])));col[k+3]=255;const a=Math.round(clamp(r)*255);rough[k]=rough[k+1]=rough[k+2]=a;rough[k+3]=255;
 }}
 const sx=kind==='ray'?.010:kind==='stem'?.016:.045,sy=kind==='ray'?.030:kind==='stem'?.264:.060;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*sx/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*sy/h),n=Math.hypot(dx,dy,1),k=(y*w+x)*4;norm[k]=Math.round((.5-dx/n*.5)*255);norm[k+1]=Math.round((.5-dy/n*.5)*255);norm[k+2]=Math.round((.5+.5/n)*255);norm[k+3]=255;}
 const result={map:tex(col,w,h,true),normalMap:tex(norm,w,h),roughnessMap:tex(rough,w,h)};if(optical)result.opticalThickness=tex(optical,w,h);cache.set(kind,result);return result;
}
