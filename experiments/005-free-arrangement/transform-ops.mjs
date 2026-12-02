import * as T from 'three';
import {VASE,innerRadius,pose,sampleRig,stemWorld,quaternion,fitSupport} from './physics.mjs';

// A retained stem point is the free branch's centre of manipulation. Once
// inserted, use the stem's mouth point so rotation never orbits the vase centre.
export function transformPivot(item,rig){return sampleRig(rig,item.cut+(item.inserted?item.depth:Math.max(.012,(rig.at(-1).y-item.cut)*.52)));}
export function readTransform(item,rig,localPivot=transformPivot(item,rig)){
 const p=pose(item,rig);return{position:localPivot.clone().applyQuaternion(p.q).add(p.position),quaternion:p.q.clone(),localPivot:localPivot.clone()};
}
export function setOrientation(item,q){const e=new T.Euler().setFromQuaternion(q,'YXZ');item.tiltX=e.x;item.twist=e.y;item.tiltZ=e.z;}
export function interpolateOrientation(a,b,t){const e=new T.Euler().setFromQuaternion(quaternion(a).slerp(quaternion(b),t),'YXZ');return{tiltX:e.x,twist:e.y,tiltZ:e.z};}

// Find the actual curved stem/neck-plane intersection rather than treating a
// world-Y translation as movement along a tilted, curved stem's axis.
function mouthCrossing(rig,cut,q,position){
 const nodes=[sampleRig(rig,cut),...rig.filter(p=>p.y>cut+1e-9)];
 for(let k=1;k<nodes.length;k++){const a=nodes[k-1].clone().applyQuaternion(q).add(position),b=nodes[k].clone().applyQuaternion(q).add(position);if(a.y<=VASE.height&&b.y>=VASE.height&&b.y-a.y>1e-8){const t=(VASE.height-a.y)/(b.y-a.y);return{localY:T.MathUtils.lerp(nodes[k-1].y,nodes[k].y,t),point:a.lerp(b,t)};}}
 return null;
}
export function applyTransform(item,rig,{position,quaternion:q},localPivot,{allowEntry=true}={}){
 const before=stemWorld(item,rig,item.cut),wasInserted=item.inserted,origin=position.clone().sub(localPivot.clone().applyQuaternion(q)),cutEnd=sampleRig(rig,item.cut).applyQuaternion(q).add(origin),crossing=mouthCrossing(rig,item.cut,q,origin);
 setOrientation(item,q);
 const entry=allowEntry&&!wasInserted&&before.y>=VASE.height-.001&&cutEnd.y<VASE.height+.012&&cutEnd.y<=before.y&&Math.hypot(cutEnd.x,cutEnd.z)<innerRadius(VASE.height)-.0018;
 if(crossing&&(wasInserted||entry)&&cutEnd.y<VASE.height-.0005){item.inserted=true;item.depth=Math.max(.001,crossing.localY-item.cut);item.anchor=[crossing.point.x,crossing.point.z];fitSupport(item,rig);}
 else if(wasInserted&&cutEnd.y<VASE.height+.001&&crossing){item.inserted=true;item.depth=Math.max(.001,crossing.localY-item.cut);item.anchor=[crossing.point.x,crossing.point.z];fitSupport(item,rig);}
 else{item.inserted=false;item.free=cutEnd.toArray();}
 return item;
}
