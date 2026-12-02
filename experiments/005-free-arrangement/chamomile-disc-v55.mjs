import * as T from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const sm=T.MathUtils.smoothstep,rnd=k=>{const v=Math.sin(k*127.13+19.7)*43758.5453;return v-Math.floor(v);},TAU=Math.PI*2;
function clip(poly,nx,nz,limit){const out=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],da=a[0]*nx+a[1]*nz-limit,db=b[0]*nx+b[1]*nz-limit;if(da<=0)out.push(a);if((da<0)!==(db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
export function chamomileDisc(scale,serial,age){const R=.0033*scale,H=(.0018+.0021*age)*scale,power=.63,young=scale<.6,count=young?144:300+Math.round(25*age),cdf=[0];
 const radialShape=a=>1+.011*Math.sin(a*3+serial)+.006*Math.sin(a*5-serial*.3),top=(x,z)=>{const a=Math.atan2(z,x),r=Math.min(1,Math.hypot(x,z)/(R*radialShape(a)));return H*Math.pow(Math.max(0,1-r*r),power)+.000035*scale*Math.sin(a*3+serial)*r*(1-r);};
 let total=0;for(let k=1;k<=160;k++){const r=(k-.5)/160*.97,slope=2*power*H/R*r*Math.pow(Math.max(.001,1-r*r),power-1);total+=r*Math.sqrt(1+slope*slope);cdf.push(total);}for(let k=1;k<cdf.length;k++)cdf[k]/=total;
 const inverse=f=>{let j=1;while(j<cdf.length-1&&cdf[j]<f)j++;return ((j-1)+(f-cdf[j-1])/(cdf[j]-cdf[j-1]))/160*.97;};
 const cells=Array.from({length:count},(_,k)=>{const r=inverse((k+.5)/count),a=k*2.39996323+serial*.7+.025*Math.sin(k*2.17),rr=R*r*radialShape(a);return{r,x:Math.cos(a)*rr,z:Math.sin(a)*rr};});
 // Each corolla has a broad tissue footprint mapped onto the dome, rather
 // than a narrow stalk projecting out of an exposed smooth substrate.
 const boundary=Array.from({length:80},(_,j)=>{const a=j*TAU/80;return[Math.cos(a)*R*radialShape(a)*.993,Math.sin(a)*R*radialShape(a)*.993];});
 for(let k=0;k<count;k++){const c=cells[k];let poly=boundary;for(let j=0;j<count;j++)if(j!==k){const b=cells[j],nx=b.x-c.x,nz=b.z-c.z;poly=clip(poly,nx,nz,(b.x*b.x+b.z*b.z-c.x*c.x-c.z*c.z)/2);if(!poly.length)throw Error('Empty chamomile corolla footprint');}c.poly=poly.map(p=>[c.x+(p[0]-c.x)*.978,c.z+(p[1]-c.z)*.978]);let radius=Infinity;for(let j=0;j<c.poly.length;j++){const a=c.poly[j],b=c.poly[(j+1)%c.poly.length];radius=Math.min(radius,Math.abs((b[0]-a[0])*(a[1]-c.z)-(a[0]-c.x)*(b[1]-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1]));}c.radius=radius;}
 const core=new T.SphereGeometry(1,24,12),cp=core.attributes.position,col=[];
 for(let k=0;k<cp.count;k++){const x=cp.getX(k),y=cp.getY(k),z=cp.getZ(k),a=Math.atan2(z,x),xx=x*R*radialShape(a),zz=z*R*radialShape(a);cp.setXYZ(k,xx,y>=0?top(xx,zz)-.00011*scale:y*.000065*scale-.00011*scale,zz);const tint=.96+.025*Math.sin(a*7+Math.hypot(x,z)*23);col.push(.44*tint,.32*tint,.015);}
 core.computeVertexNormals();core.setAttribute('color',new T.Float32BufferAttribute(col,3));const pieces=[core],ranges=[];let vertices=cp.count,indices=core.index.count;
 const angle=(x,z,c)=>{const a=Math.atan2(z-c.z,x-c.x);return a<0?a+TAU:a;};let footprintArea=0,innerOpening=0,outerOpening=0,innerCount=0,outerCount=0;
 for(let k=0;k<count;k++){const c=cells[k],phase=rnd(k+serial*77)*TAU,opened=sm(c.r+.045*(rnd(k+serial*39)-.5),.20,.78)*(age<.1?.16:.68+.30*age),radius=c.radius*(.65+.24*opened),len=(.000105+.000095*opened+.000050*rnd(k+serial*33))*scale,p=[],uv=[],colors=[],ix=[];
  const tone=.94+.10*rnd(k+serial*100),colour=young?[(.50+.04*opened)*tone,(.53-.025*opened)*tone,(.045+.025*(1-opened))*tone]:[(.64+.10*opened)*tone,(.51-.025*opened)*tone,(.018+.025*(1-opened))*tone];
  const append=(x,y,z,color=colour)=>{const id=p.length/3;p.push(x,y,z);uv.push((x-c.x)/(c.radius*2)+.5,(z-c.z)/(c.radius*2)+.5);colors.push(...color);return{id,a:angle(x,z,c)};};
  const base=c.poly.map(([x,z])=>append(x,top(x,z)-.00007*scale,z,colour.map(v=>v*.94))).sort((a,b)=>a.a-b.a),rim=[],throat=[];
  const stitch=(outer,inner)=>{let a=0,b=0;for(let step=0;step<outer.length+inner.length;step++){const na=a<outer.length?outer[(a+1)%outer.length].a+(a+1>=outer.length?TAU:0):Infinity,nb=b<inner.length?inner[(b+1)%inner.length].a+(b+1>=inner.length?TAU:0):Infinity;if(na<nb){ix.push(outer[a%outer.length].id,inner[b%inner.length].id,outer[(a+1)%outer.length].id);a++;}else{ix.push(outer[a%outer.length].id,inner[b%inner.length].id,inner[(b+1)%inner.length].id);b++;}}};
  if(young){for(let j=0;j<5;j++){const a=j*TAU/5+phase,x=c.x+Math.cos(a)*c.radius*.70,z=c.z+Math.sin(a)*c.radius*.70;rim.push(append(x,top(x,z)+.000032*scale,z));}rim.sort((a,b)=>a.a-b.a);stitch(base,rim);const cap=append(c.x,top(c.x,c.z)+.000057*scale,c.z);for(let j=0;j<5;j++)ix.push(rim[j].id,cap.id,rim[(j+1)%5].id);}
  else{
  for(let j=0;j<10;j++){const a=j*TAU/10+phase,lobe=j%2===0?1:0,r=radius*(.72+.28*lobe),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r;rim.push(append(x,top(x,z)+len+(lobe*.000065+.000012*Math.sin(j*2.1+k))*scale*opened,z));}
  const aperture=.11+.41*opened;
  for(let j=0;j<5;j++){const a=j*TAU/5+phase,x=c.x+Math.cos(a)*radius*aperture,z=c.z+Math.sin(a)*radius*aperture;throat.push(append(x,top(x,z)+len*(.56-.16*opened),z,colour.map(v=>v*.82)));}
  rim.sort((a,b)=>a.a-b.a);throat.sort((a,b)=>a.a-b.a);
  stitch(base,rim);stitch(rim,throat);
  const floor=append(c.x,top(c.x,c.z)+len*.30,c.z,colour.map(v=>v*.79));for(let j=0;j<5;j++)ix.push(throat[j].id,floor.id,throat[(j+1)%5].id);
  if(opened>.55&&k%6===0)for(const sign of[-1,1]){const x=c.x+sign*radius*.13,z=c.z,y=top(x,z)+len*.87,tip=append(x+sign*.000012*scale,y+.000055*scale,z),base=[];for(let j=0;j<3;j++){const a=j*TAU/3;base.push(append(x+Math.cos(a)*.000014*scale,y,z+Math.sin(a)*.000014*scale));}for(let j=0;j<3;j++)ix.push(base[j].id,tip.id,base[(j+1)%3].id);}}
  let area=0;for(let j=0;j<c.poly.length;j++){const a=c.poly[j],b=c.poly[(j+1)%c.poly.length];area+=a[0]*b[1]-a[1]*b[0];}footprintArea+=Math.abs(area)/2;if(c.r<.3){innerOpening+=opened;innerCount++;}if(c.r>.75){outerOpening+=opened;outerCount++;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();
  // The joined bases share the smooth receptacle normal. Averaging each
  // isolated polygon's faces instead creates a hard diamond-tile pattern.
  const e=.000004*scale,normals=g.attributes.normal;for(const b of base){const x=p[b.id*3],z=p[b.id*3+2],nx=-(top(x+e,z)-top(x-e,z))/(2*e),nz=-(top(x,z+e)-top(x,z-e))/(2*e),n=new T.Vector3(nx,1,nz).normalize();normals.setXYZ(b.id,n.x,n.y,n.z);}
  pieces.push(g);ranges.push({start:vertices,end:vertices+p.length/3,indexStart:indices,indexEnd:indices+ix.length,centre:[c.x,top(c.x,c.z),c.z],radius:c.radius,footprint:c.poly,opened,height:len});vertices+=p.length/3;indices+=ix.length;
 }
 const g=mergeGeometries(pieces);pieces.forEach(p=>p.dispose());g.computeBoundingBox();g.computeBoundingSphere();let boundaryArea=0;for(let j=0;j<boundary.length;j++){const a=boundary[j],b=boundary[(j+1)%boundary.length];boundaryArea+=a[0]*b[1]-a[1]*b[0];}g.userData={florets:count,floretRanges:ranges,denseTubularFlorets:true,equalSurfaceArea:true,correctOutwardWalls:true,packedCorollaCoverage:footprintArea/(Math.abs(boundaryArea)/2),innerOpening:innerOpening/innerCount,outerOpening:outerOpening/outerCount};return g;
}
