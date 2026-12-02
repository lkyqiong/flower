import {sampleFrame,rotation} from './soft-world.mjs';
import {fairLeafEdgeNormals} from './leaf-edge-normals-v27.mjs';
import {fairShellNormals30} from './solid-leaf-v30.mjs';
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
export function decodeRose(manifest,buffer){
 const meshes=manifest.meshes.map((meta,modelIndex)=>({...meta,modelIndex,restPosition:new Float32Array(buffer,meta.position.offset,meta.position.count).slice(),restNormal:new Float32Array(buffer,meta.normal.offset,meta.normal.count).slice(),uvArray:new Float32Array(buffer,meta.uv.offset,meta.uv.count).slice(),indices:new Uint32Array(buffer,meta.indexBuffer.offset,meta.indexBuffer.count).slice()}));
 const stem=meshes.find(m=>m.kind==='stem'),rows=new Map();for(let i=0;i<stem.restPosition.length/3;i++){if(stem.uvArray[i*2]>.9999)continue;const t=Math.round(stem.uvArray[i*2+1]*1e6);if(!rows.has(t))rows.set(t,{t:t/1e6,x:0,y:0,z:0,n:0});const row=rows.get(t);row.x+=stem.restPosition[i*3];row.y+=stem.restPosition[i*3+1];row.z+=stem.restPosition[i*3+2];row.n++;}
 const sorted=[...rows.values()].sort((a,b)=>a.t-b.t);for(const r of sorted){r.x/=r.n;r.y/=r.n;r.z/=r.n;}
 const restNodes=Array.from({length:9},(_,j)=>{const t=j/8,hi=sorted.findIndex(r=>r.t>=t);if(hi<=0)return {...sorted[Math.max(0,hi)]};const a=sorted[hi-1],b=sorted[hi],u=(t-a.t)/(b.t-a.t);return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u};});
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const m of meshes)if(m.petal)for(let i=0;i<m.restPosition.length;i++){const k=i%3;lo[k]=Math.min(lo[k],m.restPosition[i]);hi[k]=Math.max(hi[k],m.restPosition[i]);}const headCenter={x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2};
 const support=[];for(const m of meshes)if(m.petal&&m.fraction<.65)for(let i=0;i<m.restPosition.length;i+=18)support.push(m.restPosition[i]-headCenter.x,m.restPosition[i+1]-headCenter.y,m.restPosition[i+2]-headCenter.z);
 const leaves=new Map();
 for(const m of meshes)if(m.kind==='leaf'){
  let root=0,tip=0,middle=0,min=Infinity;for(let i=0;i<m.restPosition.length/3;i++){const u=m.uvArray[i*2],t=m.uvArray[i*2+1];if(t<.001&&Math.abs(u-.5)<.02)root=i;if(t>.999&&Math.abs(u-.5)<.02)tip=i;const e=Math.abs(u-.5)+Math.abs(t-.5);if(e<min){min=e;middle=i;}}
  const p=m.restPosition,n=m.restNormal,origin=[p[root*3],p[root*3+1],p[root*3+2]],axis=[p[tip*3]-origin[0],p[tip*3+1]-origin[1],p[tip*3+2]-origin[2]],span=Math.hypot(...axis);for(let k=0;k<3;k++)axis[k]/=span;const flex={origin,axis,span,normal:[n[middle*3],n[middle*3+1],n[middle*3+2]],phase:leaves.size*2.413};m.leafFlex=flex;leaves.set(m.name,flex);
 }
 for(const m of meshes)if(m.kind==='vein')m.leafFlex=leaves.get(m.name.replace(/ raised midrib$/,''));
 if(manifest.rigRestNodes){if(manifest.rigRestNodes.length!==9||!manifest.rigRestNodes.every(p=>['x','y','z'].every(k=>Number.isFinite(p[k]))))throw Error('Invalid rest rig');for(let i=0;i<9;i++)Object.assign(restNodes[i],manifest.rigRestNodes[i]);}
 const height=restNodes[8].y,frames=Array.from({length:129},(_,i)=>sampleFrame(restNodes,i/16));
 for(const m of meshes){const count=m.restPosition.length/3;m.bindingIndex=new Uint8Array(count);m.bindingU=new Float32Array(count);m.seamPairs=[];const starts=new Map();for(let i=0;i<count;i++){const t=Math.max(0,Math.min(128,m.restPosition[i*3+1]/height*128)),index=Math.min(127,Math.floor(t));m.bindingIndex[i]=index;m.bindingU[i]=t-index;if(['stem','rachis','vein','calyx'].includes(m.kind)){const u=m.uvArray[i*2],v=m.uvArray[i*2+1];if(u===0)starts.set(v,i);else if(u===1&&starts.has(v)){const j=starts.get(v);if(Math.hypot(m.restPosition[i*3]-m.restPosition[j*3],m.restPosition[i*3+1]-m.restPosition[j*3+1],m.restPosition[i*3+2]-m.restPosition[j*3+2])<1e-7)m.seamPairs.push([j,i]);}}}}
 return {meshes,restNodes,headCenter,supportPoints:new Float32Array(support),frames,height,manifest};
}
export function makeFrames(asset,plant){return Array.from({length:129},(_,i)=>{const f=sampleFrame(plant.nodes.map(n=>n.p),i/16),rest=asset.frames[i];return {center:f.center,rotation:rotation(rest.tangent,f.tangent)};});}
export function deformMesh(asset,source,plant,frames,time,wind,out){
 const p=source.restPosition,uv=source.uvArray,head=asset.headCenter,fields=plant.fields,flex=source.leafFlex,windBinding=source.windFlex,windModes=plant.petalWind?.q,mode=windBinding?windBinding.index*3:0,bend=windModes?windModes[mode]*1.6:0,twist=windModes?windModes[mode+1]*.75:0,curl=windModes?windModes[mode+2]*.75:0,assemblyFreedom=(plant.petalWind?.freedom??1)*(1-smooth(.00005,.00045,fields.reduce((s,f)=>Math.max(s,f.depth),0)));
 const windVisual=plant.windVisual??wind,flutter=.00028*windVisual*(.65*Math.sin(time*3.9+plant.phase)+.35*Math.sin(time*6.1+plant.phase));
 for(let i=0;i<p.length/3;i++){
  let x=p[i*3],y=p[i*3+1],z=p[i*3+2];
  if(source.petal){const u=uv[i*2],t=uv[i*2+1],tip=asset.restNodes[8],fade=smooth(.0025,.009,Math.hypot(x-tip.x,y-tip.y,z-tip.z)),rx=x-head.x,rz=z-head.z,radial=Math.hypot(rx,rz)||1;let compression=0;
   for(const field of fields){const n=field.normal,projection=rx*n.x+(y-head.y)*n.y+rz*n.z,w=smooth(.30,.86,projection/Math.max(.005,field.radius))*fade,depth=field.depth*w;compression+=w*field.depth/.004;x-=n.x*depth;y-=n.y*depth;z-=n.z*depth;
    // Small lateral tissue roll, rooted at the lamina attachment; no rigid bloom shift.
    y+=depth*.075*Math.sin(rx/.018)*Math.sin(rz/.018);
    if(field.buckle){const s=rx*field.side.x+(y-head.y)*field.side.y+rz*field.side.z,b=depth*field.buckle*4*w*(1-w)*Math.sin(s/.014);x+=field.lift.x*b;y+=field.lift.y*b;z+=field.lift.z*b;}
   }
   // A shared smooth spatial field preserves neighbouring lamina ordering.
   // Independent per-petal sine phases used to create fresh crossings in wind.
   const amp=flutter*fade*(1-.8*Math.min(1,compression))*(.8+.2*Math.sin(rx/.02+rz/.018));x+=rx*amp*10;y+=amp;z+=rz*amp*10;
   if(windBinding&&windModes&&(bend||twist||curl)){const side=2*u-1,free=1-smooth(.02,.28,compression),amount=windBinding.cap[i]*Math.tanh(bend+twist*side+curl*(.55*side*side+.45*t*t))*free*assemblyFreedom,n=windBinding.normal;x+=n[0]*amount;y+=n[1]*amount;z+=n[2]*amount;}
  }
  if(flex&&windVisual){const t=Math.max(0,Math.min(1,((x-flex.origin[0])*flex.axis[0]+(y-flex.origin[1])*flex.axis[1]+(z-flex.origin[2])*flex.axis[2])/flex.span)),amount=.00065*windVisual*t*t*(.65*Math.sin(time*5.4+plant.phase+flex.phase+t)+.35*Math.sin(time*8.7+flex.phase));x+=flex.normal[0]*amount;y+=flex.normal[1]*amount;z+=flex.normal[2]*amount;}
  const j=source.bindingIndex[i],u=source.bindingU[i],a=frames[j],b=frames[j+1],ra=asset.frames[j].center,rb=asset.frames[j+1].center;
  const rx=x-(ra.x+(rb.x-ra.x)*u),ry=y-(ra.y+(rb.y-ra.y)*u),rz=z-(ra.z+(rb.z-ra.z)*u),r=a.rotation,s=b.rotation;
  out[i*3]=a.center.x+(b.center.x-a.center.x)*u+(r[0]+(s[0]-r[0])*u)*rx+(r[1]+(s[1]-r[1])*u)*ry+(r[2]+(s[2]-r[2])*u)*rz;
  out[i*3+1]=a.center.y+(b.center.y-a.center.y)*u+(r[3]+(s[3]-r[3])*u)*rx+(r[4]+(s[4]-r[4])*u)*ry+(r[5]+(s[5]-r[5])*u)*rz;
  out[i*3+2]=a.center.z+(b.center.z-a.center.z)*u+(r[6]+(s[6]-r[6])*u)*rx+(r[7]+(s[7]-r[7])*u)*ry+(r[8]+(s[8]-r[8])*u)*rz;
 }
 plant.organState?.deform(source,out);
 return out;
}
export function updateSurfaceNormals(geometry,source){geometry.computeVertexNormals();const n=geometry.attributes.normal;if(source.leafEdgeSmoothing){if(source.leafShellPart==='back')fairShellNormals30(n.array,source);else fairLeafEdgeNormals(n.array,source.uvArray);}for(const [a,b] of source.seamPairs){let x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),len=Math.hypot(x,y,z)||1;x/=len;y/=len;z/=len;n.setXYZ(a,x,y,z);n.setXYZ(b,x,y,z);}n.needsUpdate=true;if(geometry.attributes.tangent){geometry.computeTangents();geometry.attributes.tangent.needsUpdate=true;}}
