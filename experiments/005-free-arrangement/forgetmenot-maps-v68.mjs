import * as T from 'three';
const cache=new Map(),mix=T.MathUtils.lerp,sm=T.MathUtils.smoothstep;
const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=sm(x-i,0,1),b=sm(y-j,0,1);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
function texture(a,w,h,color=false){const t=new T.DataTexture(a,w,h);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
export function forgetMaps(kind='corolla',palette=0){const key=kind+palette;if(cache.has(key))return cache.get(key);const leaf=kind==='leaf',eye=kind==='eye',w=leaf?512:1024,h=leaf?512:384,C=new Uint8Array(w*h*4),N=new Uint8Array(w*h*4),R=new Uint8Array(w*h*4),O=new Uint8Array(w*h*4),height=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),a=u*Math.PI*2,k=(y*w+x)*4,px=Math.cos(a)*v,py=Math.sin(a)*v,
  cloud=leaf?noise(u*13,v*11)-.5:noise(px*7.3+11,py*7.3+11)-.5,
  grain=leaf?noise(u*161,v*249)-.5:noise(px*117+141,py*117+141)-.5,
  cells=leaf?noise(u*73,v*107)-.5:noise(px*53+95,py*53+95)-.5;let color,relief,rough;
  if(leaf){const xx=Math.abs(u-.5),mid=Math.exp(-Math.pow(xx/.014,2));let vein=mid;for(let j=0;j<6;j++){const path=.13+j*.135+xx*(.47+.035*Math.sin(j*1.8))+.014*Math.sin(xx*9+j*1.8);vein+=.35*Math.exp(-Math.pow((v-path)/.008,2))*(1-sm(xx,.35,.49));}const net=(noise(u*47,v*73)-.5);color=[65,100,51].map((b,j)=>b+cloud*[9,12,7][j]+cells*3+vein*[8,11,4][j]+net*2);relief=.000009*vein+.000002*cells;rough=.88+grain*.06;}
  else if(eye){color=[255,255,255].map(b=>b+grain*10+cells*6);relief=.0000022*grain+.0000015*cells;rough=.91+grain*.05;}
  else{const guide=Math.exp(-Math.pow((1+Math.cos(a*5))/.18,2))*(1-sm(v,.31,.54)),root=1-sm(v,.19,.36),white=Math.min(.92,root*.65+guide*.79),
   pigment=(.45+.55*noise(px*3.7+5,py*3.7+7))*(1-sm(v,.77,1)),pale=sm(v,.82,1)*(.5+.5*noise(px*9+3,py*9+5)),
   bases=[[112,151,224],[104,153,226],[132,161,225],[124,159,222]][palette%4],
   vein=Math.pow(Math.max(0,Math.cos(a*25+.65*Math.sin(v*7)+.25*Math.sin(a*5))),20)*sm(v,.31,.51)*(1-sm(v,.86,1));
   color=bases.map((b,j)=>mix(b+cloud*[10,12,10][j]+cells*[3,3,2][j]+grain*5.0-pigment*[5,8,2][j]+pale*[9,8,5][j]-vein*[1.6,2.3,1.0][j],[235,238,232][j],white));
   relief=.0000050*grain+.0000018*cells+.0000008*vein;rough=.87+cells*.045+grain*.065;
  }
  for(let j=0;j<3;j++)C[k+j]=Math.max(0,Math.min(255,Math.round(color[j])));C[k+3]=255;height[y*w+x]=relief;R[k]=R[k+1]=R[k+2]=Math.round(255*rough);R[k+3]=255;O[k]=O[k+1]=O[k+2]=Math.round(255*(.48+.15*(cloud+.5)));O[k+3]=255;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const spanX=leaf?.016:eye?.005:.025,spanY=leaf?.04:eye?.0007:.004,dx=(height[y*w+Math.min(w-1,x+1)]-height[y*w+Math.max(0,x-1)])/(2*spanX/w),dy=(height[Math.min(h-1,y+1)*w+x]-height[Math.max(0,y-1)*w+x])/(2*spanY/h),n=new T.Vector3(-dx,-dy,1).normalize(),k=(y*w+x)*4;N[k]=Math.round(127.5+127.5*n.x);N[k+1]=Math.round(127.5+127.5*n.y);N[k+2]=Math.round(127.5+127.5*n.z);N[k+3]=255;}
 const maps={map:texture(C,w,h,true),normalMap:texture(N,w,h),roughnessMap:texture(R,w,h),opticalThickness:texture(O,w,h)};cache.set(key,maps);return maps;
}
