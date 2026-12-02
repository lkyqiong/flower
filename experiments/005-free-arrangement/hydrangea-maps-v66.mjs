import * as T from 'three';
const cache=new Map(),sm=T.MathUtils.smoothstep,mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i,0,1),v=sm(y-j,0,1);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);};
function reticulum(x,y){const ix=Math.floor(x),iy=Math.floor(y);let first=Infinity,second=Infinity;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const px=ix+i+.15+.70*hash(ix+i,iy+j),py=iy+j+.15+.70*hash(ix+i+21.7,iy+j-14.3),d=(x-px)**2+(y-py)**2;if(d<first){second=first;first=d;}else if(d<second)second=d;}return Math.exp(-Math.pow((Math.sqrt(second)-Math.sqrt(first))/.065,2));}
function texture(a,w,h,color=false){const t=new T.DataTexture(a,w,h);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;}
export function hydrangeaMaps(kind){
 if(cache.has(kind))return cache.get(kind);const leaf=kind==='leaf',w=512,h=512,c=new Uint8Array(w*h*4),n=new Uint8Array(w*h*4),r=new Uint8Array(w*h*4),o=new Uint8Array(w*h*4),z=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/(w-1),v=y/(h-1),xx=u-.5,k=(y*w+x)*4,cloud=noise(u*8.2,v*6.7)-.5,grain=noise(u*299,v*311)-.5,fibre=noise((u+.01*Math.sin(v*7))*169,v*57)-.5,wall=leaf?0:reticulum(u*66+.12*Math.sin(v*13),v*69),tissue=noise(u*71,v*67)-.5;let vein=0;
  if(leaf){vein=Math.exp(-Math.pow(xx/.009,2));for(let q=0;q<8;q++){const base=.10+q*.105+.014*Math.sin(q*2.1),path=base+Math.abs(xx)*(.57+.08*Math.sin(q*1.7));vein+=.62*Math.exp(-Math.pow((v-path)/.004,2))*(1-sm(Math.abs(xx),.32,.49));}}
  else{
   // One main vascular fan with curved branching side veins. Fading branches
   // and fine cross-links break up the evenly spaced comb of the first study.
   vein=.75*Math.exp(-Math.pow((xx-.006*Math.sin(v*8))/.007,2));
   for(let side of[-1,1])for(let q=0;q<5;q++){
    const base=.10+q*.151+.028*Math.sin(q*2.6+side),dist=xx*side,path=base+.50*dist+.28*dist*dist+.017*Math.sin(dist*9+q);
    const gate=sm(dist,-.005,.025)*(1-sm(dist,.39,.49))*(1-sm(v,.91,1));
    vein+=.62*Math.exp(-Math.pow((v-path)/.0055,2))*gate*(.45+.55*noise(dist*26+q*2,v*23));
    for(let branch=1;branch<=3;branch++){const split=.07+branch*.085,branchPath=path+(dist-split)*(.38+.09*Math.sin(q+branch));vein+=.23*Math.exp(-Math.pow((v-branchPath)/.0023,2))*sm(dist,split,split+.025)*gate;}
   }
   vein+=.06*wall;
  }
  let color;if(leaf){color=[53,88,47].map((b,j)=>b+cloud*[15,18,12][j]+fibre*3+grain*2+vein*[12,15,7][j]);z[y*w+x]=.000018*vein+.000004*fibre;}
  else{const root=1-sm(v,.03,.43),tip=sm(v,.24,.95),edge=sm(Math.abs(xx),.40,.50),pigment=noise(u*3.7+.10*Math.sin(v*8),v*4.6)-.5;const margin=Math.max(edge,sm(v,.90,1));color=[88,124,189].map((b,j)=>mix(b,[118,146,203][j],tip)+root*[-5,-11,2][j]+cloud*[20,21,17][j]+pigment*[17,10,13][j]+tissue*[14,15,11][j]+wall*[8,10,7][j]+fibre*1.6+grain*1.2-vein*[8,9,5][j]+margin*[8,11,7][j]);z[y*w+x]=.0000053*vein+.0000022*wall+.0000016*tissue+.0000015*fibre+.0000006*grain;}
  for(let j=0;j<3;j++)c[k+j]=Math.max(0,Math.min(255,Math.round(color[j])));c[k+3]=255;r[k]=r[k+1]=r[k+2]=Math.round(255*((leaf?.78:.84)+cloud*.075+wall*.025-tissue*.025+grain*.025));r[k+3]=255;o[k]=o[k+1]=o[k+2]=Math.round(255*Math.min(.95,.49+.14*vein+.04*wall+.14*(cloud+.5)));o[k+3]=255;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(z[y*w+Math.min(w-1,x+1)]-z[y*w+Math.max(0,x-1)])/(2*(leaf?.055:.009)/w),dy=(z[Math.min(h-1,y+1)*w+x]-z[Math.max(0,y-1)*w+x])/(2*(leaf?.075:.009)/h),len=Math.hypot(dx,dy,1),k=(y*w+x)*4;n[k]=Math.round(127.5-127.5*dx/len);n[k+1]=Math.round(127.5-127.5*dy/len);n[k+2]=Math.round(127.5+127.5/len);n[k+3]=255;}
 const maps={map:texture(c,w,h,true),normalMap:texture(n,w,h),roughnessMap:texture(r,w,h),opticalThickness:texture(o,w,h)};cache.set(kind,maps);return maps;
}
