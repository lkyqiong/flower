import * as T from 'three';
import {sampleRig} from './physics.mjs';
import {eucalyptusLamina,eucalyptusShoot} from './eucalyptus-geometry.mjs';
import {eucalyptusMaterial} from './still-life-materials.mjs';
import {EUCALYPTUS_LAYOUT} from './eucalyptus-layout-v10.mjs';

function tube(points,radius,taper=.4){
 const curve=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(curve,40,radius,10,false),p=g.attributes.position,uv=g.attributes.uv;
 for(let k=0;k<p.count;k++){const t=uv.getX(k),centre=curve.getPointAt(t),v=new T.Vector3().fromBufferAttribute(p,k).sub(centre).multiplyScalar(1-taper*t).add(centre);p.setXYZ(k,v.x,v.y,v.z);uv.setXY(k,uv.getY(k),t);}g.computeVertexNormals();return g;
}

export function makeEucalyptus(form=0,{layout=true}={}){
 const seed=(form%3)*1.91,rig=Array.from({length:9},(_,i)=>new T.Vector3(.0025*Math.sin(i*.8),i/8*.224,.0015*Math.sin(i*.9))),nodes=[.039,.060,.079,.104,.123,.149,.170,.191,.211].map((y,k)=>y+(k===0?0:.0012*Math.sin(k*2.6+seed))),meshes=[{geometry:eucalyptusShoot(rig,nodes),kind:'stem',source:{kind:'stem'}}],leafInfo=new Map();
 function addPair({root,k,keyPrefix,parent=null,t=null,attachY,scale=1,angle,pitch}){
  for(let side=0;side<2;side++){
   const phase=k*2.31+side*1.37+seed+(parent===null?0:parent*3.8),a=angle+side*Math.PI+.13*Math.sin(phase),dir=new T.Vector3(Math.cos(a),pitch+.22*Math.sin(phase*1.17),Math.sin(a)).normalize(),base=root.clone().add(new T.Vector3(0,side*.0007,0)),tip=base.clone().addScaledVector(dir,.0030+.0006*Math.sin(phase)),key=`${keyPrefix}:${k}:${side}`,length=(.026-k*.0008)*scale*(1+.12*Math.sin(phase*1.7)),width=(.0108-k*.00023)*scale*(1+.11*Math.cos(phase*1.3));
   const pet=tube([base,base.clone().lerp(tip,.52).add(new T.Vector3(0,.00045,0)),tip],.00023*scale,.30),leaf=eucalyptusLamina(length,width,phase);
   leaf.applyQuaternion(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),.36*Math.sin(phase*1.6)));
   leaf.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir));leaf.translate(tip.x,tip.y,tip.z);
   const correction=layout&&EUCALYPTUS_LAYOUT[form%3]?.[key];if(correction){const q=new T.Quaternion().fromArray(correction),matrix=new T.Matrix4().makeTranslation(...base.toArray()).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-base.x,-base.y,-base.z));pet.applyMatrix4(matrix);leaf.applyMatrix4(matrix);}
   const metadata={leafKey:key,parent,attachY,attachment:base.toArray()};meshes.push({geometry:pet,kind:'rachis',...metadata,source:{kind:'rachis',name:key+' petiole'}},{geometry:leaf,kind:'leaf',...metadata,source:{kind:'leaf',name:key,surfaceVariant:(k+side+(parent??0)+form)%3}});leafInfo.set(key,{y:attachY,parent,t});
  }
 }
 for(let k=0;k<nodes.length;k++){const y=nodes[k];addPair({root:sampleRig(rig,y),k,keyPrefix:'sprig',attachY:y,angle:k*Math.PI*.5+.2+.27*Math.sin(k*1.27+seed),pitch:.24+.17*Math.sin(k*1.51+seed)});}
 const forks=[{y:.066,angle:3.05+.22*Math.sin(seed+.4),reach:.054+.005*Math.sin(seed),rise:.096,pairs:[.22,.43,.66,.88]},{y:.107,angle:.35+.25*Math.sin(seed+1.2),reach:.047+.005*Math.cos(seed),rise:.086,pairs:[.25,.55,.85]}];
 forks.forEach((fork,parent)=>{
  const root=sampleRig(rig,fork.y),radial=new T.Vector3(Math.cos(fork.angle),0,Math.sin(fork.angle)),points=[root,root.clone().addScaledVector(radial,fork.reach*.42).add(new T.Vector3(0,fork.rise*.25,0)),root.clone().addScaledVector(radial,fork.reach*.82).add(new T.Vector3(0,fork.rise*.62,0)),root.clone().addScaledVector(radial,fork.reach).add(new T.Vector3(0,fork.rise,0))],curve=new T.CatmullRomCurve3(points);
  meshes.push({geometry:tube(points,.00051,.58),kind:'rachis',primary:true,parent,attachY:fork.y,source:{kind:'rachis',name:'Eucalyptus lateral '+parent}});
  fork.pairs.forEach((t,k)=>addPair({root:curve.getPointAt(t),k,keyPrefix:'lateral:'+parent,parent,t,attachY:fork.y,scale:.83-.045*k,angle:fork.angle+k*1.43+.5+.23*Math.sin(k*2.2+seed),pitch:.32+.19*Math.sin(k+seed)}));
 });
 return{type:'eucalyptus',form,rig,height:.224,head:null,meshes,leafInfo,material:(part,id,item)=>eucalyptusMaterial(part,id,item?.variant||'silver')};
}
