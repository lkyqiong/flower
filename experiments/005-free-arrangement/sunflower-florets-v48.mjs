import * as T from 'three';
import {sunflowerHeadRadius,sunflowerDiscTop} from './sunflower-head-v48.mjs';
const sm=T.MathUtils.smoothstep,fract=x=>x-Math.floor(x),random=k=>fract(Math.sin(k*127.13+4.7)*43758.5453);
// A fixed moment during anthesis: the spiral stays ordered while the organs
// develop in bands. This is an appearance study, not a growth simulation.
export function sunflowerFloretGrowth(k,count=1020){
 const q=(k+.5)/count,rho=Math.sqrt(q),a=k*2.3999632297,seed=random(k+113),x=rho+.032*Math.sin(a*3)+.017*Math.sin(a*7)+.009*(random(k+52)-.5),
 open=sm(x,.28,.49),spent=sm(x,.94,1),female=sm(x,.75,.91),active=Math.exp(-Math.pow((x-.63)/.23,2));
 return{q,rho,a,seed,x,open:open*(1-.68*spent),spent,female,active,height:(.00095+.00230*active-.00030*spent)*(.82+.33*random(k+410)),width:(.00061+.000025*rho)*(.86+.25*random(k+718)),stage:x<.31?'bud':x<.49?'opening':x<.75?'staminate':x<.94?'pistillate':'spent'};
}
export function makeSunflowerDisc48(count=1020,R=.022){
 const p=[],uv=[],colors=[],ix=[],stageCounts={},ranges=[],centres=Array.from({length:count},(_,k)=>{
  const {rho,a}=sunflowerFloretGrowth(k,count),r=sunflowerHeadRadius(a)*rho*.987;
  return [r*Math.cos(a)+.00008*(random(k+917)-.5)+.00010*Math.sin(rho*9+a*2),r*Math.sin(a)+.00008*(random(k+411)-.5)+.00010*Math.cos(rho*8-a*3)];
 });
 const put=(at,c,u=0,v=0)=>{const id=p.length/3;p.push(at.x,at.y,at.z);uv.push(u,v);colors.push(...c);return id;};
 function filament(points,radius,c0,c1,sides=5){
  const start=p.length/3;
  for(let j=0;j<points.length;j++){
   const t=j/(points.length-1),dir=points[Math.min(points.length-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize(),ref=Math.abs(dir.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0),e1=new T.Vector3().crossVectors(dir,ref).normalize(),e2=new T.Vector3().crossVectors(dir,e1).normalize();
   for(let i=0;i<sides;i++){const a=i*Math.PI*2/sides,r=radius*(1-.52*t),at=points[j].clone().addScaledVector(e1,Math.cos(a)*r).addScaledVector(e2,Math.sin(a)*r),color=c0.map((x,k)=>x+(c1[k]-x)*sm(t,.65,1));put(at,color,i/sides,t);}
  }
  for(let j=0;j<points.length-1;j++)for(let i=0;i<sides;i++){const a=start+j*sides+i,b=start+j*sides+(i+1)%sides,c=a+sides,d=b+sides;ix.push(a,b,c,b,d,c);}
  for(const [j,flip]of [[0,true],[points.length-1,false]]){const id=put(points[j],j?c1:c0);for(let i=0;i<sides;i++){const a=start+j*sides+i,b=start+j*sides+(i+1)%sides;ix.push(...(flip?[id,b,a]:[id,a,b]));}}
 }
 for(let k=0;k<count;k++){
  const g=sunflowerFloretGrowth(k,count),{q,rho,a,seed,open,spent,female,active,height:h,width:w}=g;stageCounts[g.stage]=(stageCounts[g.stage]||0)+1;
  const [cx,cz]=centres[k],base=sunflowerDiscTop(cx,cz)-.00008,rotation=a+6.283*seed,lean=.55*(seed-.5)+.12*open+.10*Math.sin(a*3),
  baseColor=[.045+.070*open-.015*spent,.052+.006*open-.020*spent,.009+.003*open],tipColor=[.080+.270*open-.090*spent,.100+.040*open-.060*spent,.014+.002*open],start=p.length/3,indexStart=ix.length,nu=open>.2?15:10,nv=4;
  for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){
   const u=i/nu,t=j/nv,angle=u*Math.PI*2+rotation,lip=sm(t,.57,1),rib=Math.cos((angle-rotation)*5),lobe=Math.floor((i+1)/3)%5,
   variation=.65+.7*random(k*13+lobe+280),budShape=(1.17+.11*Math.sin(t*Math.PI))*(1-.97*sm(t,.44,1)),
   openShape=.60+.13*Math.sin(t*Math.PI)-.11*sm(t,.35,.65)+.12*lip*variation,
   shape=budShape+(openShape-budShape)*open,r=w*shape*(1+lip*open*(.02+.12*rib)+.085*(1-open)*Math.sin(Math.PI*t)*rib+.05*Math.cos((angle-rotation)*2)),
   y=base+h*t+lip*open*(.00040*rib*variation+.00016*Math.sin(angle*3+seed*4)),at=new T.Vector3(cx+Math.cos(angle)*r+Math.cos(a)*h*t*(lean-.16*(1-open)*t),y,cz+Math.sin(angle)*r+Math.sin(a)*h*t*(lean-.16*(1-open)*t)),
   tint=.76+.40*seed+.09*Math.sin(k*2.4),c=baseColor.map((x,n)=>(x+(tipColor[n]-x)*sm(t,.54,1))*tint);
   put(at,c,u,t);
  }
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=start+j*nu+i,b=start+j*nu+(i+1)%nu,c=a+nu,d=b+nu;ix.push(a,c,b,b,c,d);}
  for(const [j,flip]of [[0,false],[nv,true]]){
   const at=new T.Vector3(cx+Math.cos(a)*h*(j/nv)*(lean-.16*(1-open)*(j/nv)),base+h*(j/nv)+(j===nv?.000055*(1-open)-.00072*open:0),cz+Math.sin(a)*h*(j/nv)*(lean-.16*(1-open)*(j/nv))),c=baseColor.map(x=>x*(j===nv?.72-.25*open:1)),id=put(at,c,.5,j/nv);
   for(let i=0;i<nu;i++){const a=start+j*nu+i,b=start+j*nu+(i+1)%nu;ix.push(...(flip?[id,b,a]:[id,a,b]));}
  }
  const neck=new T.Vector3(cx+Math.cos(a)*h*lean,base+h-.00025*open,cz+Math.sin(a)*h*lean),dark=[.11+.07*seed,.035+.025*seed,.007],pollen=[.53+.10*seed,.24+.065*seed,.016];
  if(open>.28&&spent<.7){
   const length=.00060+.00080*active*(1-.3*female),end=neck.clone().add(new T.Vector3(.00013*Math.cos(rotation),length,.00013*Math.sin(rotation)));
   filament([neck,neck.clone().lerp(end,.48),end],.000105,dark,female>.4?dark:pollen,5);
   // Separate, uneven pollen grains rather than a uniformly painted golden tip.
   if(female<.65)for(let n=0;n<4;n++){
    const angle=rotation+n*2.39996,r=.000070*Math.sqrt((n+.5)/4),c=end.clone().add(new T.Vector3(Math.cos(angle)*r,.000025+.000035*random(k*7+n),Math.sin(angle)*r)),sz=.000030+.000016*random(k*9+n),ids=[];
    for(const d of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]])ids.push(put(c.clone().add(new T.Vector3(...d).multiplyScalar(sz)),pollen));
    for(const f of [[0,2,4],[4,2,1],[1,2,5],[5,2,0],[4,3,0],[1,3,4],[5,3,1],[0,3,5]])ix.push(...f.map(j=>ids[j]));
   }
   if(female>.22){for(const sign of [-1,1]){
    const angle=rotation+sign*Math.PI*.5,root=end.clone().add(new T.Vector3(0,-.00003,0)),pts=[root];for(let j=1;j<=4;j++){const t=j/4,spread=.00036*t*t,up=.00055*Math.sin(t*Math.PI*.70);pts.push(root.clone().add(new T.Vector3(Math.cos(angle)*spread,up,Math.sin(angle)*spread)));}filament(pts,.000062,[.17,.072,.012],[.34,.18,.032],4);
   }}
  }
  ranges.push({start,end:p.length/3,indexStart,indexEnd:ix.length,centre:[cx,cz]});
 }
 // Every floret, including pollen and styles, remains in its own separated convex
 // growth cell. This bounds actual triangle surfaces, not just bounding spheres.
 const margin=.000018;let maxCompression=0;
 for(let k=0;k<count;k++){
  const [cx,cz]=centres[k],near=centres.map(([x,z],j)=>({j,dx:x-cx,dz:z-cz,d2:(x-cx)**2+(z-cz)**2})).filter(n=>n.j!==k).sort((a,b)=>a.d2-b.d2).slice(0,12);
  ranges[k].neighbours=near.map(n=>n.j);
  for(let id=ranges[k].start;id<ranges[k].end;id++){
   const x=p[id*3]-cx,z=p[id*3+2]-cz;let scale=1;
   for(const n of near){const dot=x*n.dx+z*n.dz;if(dot>0)scale=Math.min(scale,(.5*n.d2-margin*Math.sqrt(n.d2))/dot);}
   scale=Math.max(.02,scale);maxCompression=Math.max(maxCompression,1-scale);p[id*3]=cx+x*scale;p[id*3+2]=cz+z*scale;
  }
 }
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(p,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.setAttribute('color',new T.Float32BufferAttribute(colors,3));out.setIndex(ix);out.computeVertexNormals();out.computeBoundingBox();out.computeBoundingSphere();out.userData={floretCount:count,stageCounts,ranges,growthCellMargin:margin,maxCompression};return out;
}
