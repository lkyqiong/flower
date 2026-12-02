import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {VASE,outerRadius,innerRadius,pose,fitSupport,stemWorld} from './physics.mjs';
import {flexCopy,flexSignature,organ,vertexWorld,vaseClearance} from './organ-flex.mjs';
import {interpolateOrientation,applyTransform} from './transform-ops.mjs';

// Only the plant moves. The vase collider is the actual closed, rigid render mesh,
// including its inner wall, lip and floor. Triangle queries catch wide leaves
// crossing a wall even when every leaf vertex lies outside the ceramic volume.
const box=new T.Box3(),matrix=new T.Matrix4(),point=new T.Vector3(),unit=new T.Vector3(1,1,1);
const copy=i=>({...i,vaseFlex:flexCopy(i.vaseFlex),anchor:i.anchor.slice(),free:i.free.slice(),bend:[...i.bend],fields:i.fields.map(f=>({depth:f.depth,normal:f.normal.clone()}))});
const apply=(i,s)=>Object.assign(i,copy(s));
function blend(a,b,t,rig){const s=copy(b);s.depth=T.MathUtils.lerp(a.depth,b.depth,t);Object.assign(s,interpolateOrientation(a,b,t));for(const key of ['anchor','free','bend'])s[key]=a[key].map((x,k)=>T.MathUtils.lerp(x,b[key][k],t));if(b.rotationPivot&&rig)applyTransform(s,rig,{position:new T.Vector3(...b.rotationPivot.world),quaternion:new T.Quaternion().setFromEuler(new T.Euler(s.tiltX,s.twist,s.tiltZ,'YXZ'))},new T.Vector3(...b.rotationPivot.local),{allowEntry:false});return s;}
const signature=i=>[i.inserted,i.cut,JSON.stringify(i.rotationPivot),JSON.stringify(i.branchCuts),i.removed.join(':'),...i.anchor,...i.free,i.depth,i.tiltX,i.tiltZ,i.twist,...i.bend,...i.fields.flatMap(f=>[f.depth,...f.normal]),flexSignature(i.vaseFlex)].join(',');

export class RigidVaseContacts {
 constructor(vase,{flexible=true}={}){this.flexible=flexible;this.geometry=vase.geometry;this.geometry.computeBoundingBox();this.bounds=this.geometry.boundingBox.clone();this.bvh=new MeshBVH(this.geometry,{indirect:true,maxLeafTris:8});this.previous=new WeakMap();this.pending=new WeakMap();this.relaxSleep=new WeakMap();this.blocked=0;this.queries=0;this.flexContacts=0;this.slides=0;}
 intersects(view){
  view.update();const p=pose(view.item,view.template.rig);matrix.compose(p.position,p.q,unit);
  for(const mesh of view.meshes){if(!mesh.visible)continue;const g=mesh.geometry;if(!g.attributes.position.count)continue;if(!g.boundingBox)g.computeBoundingBox();box.copy(g.boundingBox).applyMatrix4(matrix);if(!box.intersectsBox(this.bounds))continue;
   // Also reject a small organ wholly embedded in the wall or floor; surface
   // intersection alone cannot detect containment. Leave 0.08 mm clearance.
   const pos=g.attributes.position;for(let k=0;k<pos.count;k++){point.fromBufferAttribute(pos,k).applyMatrix4(matrix);if(point.y<-.00008||point.y>VASE.height+.00008)continue;const r=Math.hypot(point.x,point.z);if((point.y<VASE.floor&&r<outerRadius(Math.max(0,point.y))+.00008)||(r>innerRadius(point.y)-.00008&&r<outerRadius(point.y)+.00008)){this.lastHit=mesh;return true;}}
   // A second hierarchy avoids scanning every plant triangle for each vase
   // triangle. It is built lazily only for organs near the bottle.
   if(!g.boundsTree)g.boundsTree=new MeshBVH(g,{indirect:true,maxLeafTris:8});
   this.queries++;if(this.bvh.intersectsGeometry(g,matrix)){this.lastHit=mesh;return true;}
  }return false;
 }
 remember(view){this.previous.set(view,{state:copy(view.item),signature:signature(view.item)});}
 contactSamples(view,mesh){
  const p=pose(view.item,view.template.rig),m=new T.Matrix4().compose(p.position,p.q,unit),pos=mesh.geometry.attributes.position,near=[];
  for(let k=0;k<pos.count;k++){const w=new T.Vector3().fromBufferAttribute(pos,k).applyMatrix4(m);if(w.y<-.002||w.y>VASE.height+.002||Math.hypot(w.x,w.z)>.043)continue;const c=vaseClearance(w);if(c.distance<.0012)near.push({index:k,world:w,...c});}
  near.sort((a,b)=>a.distance-b.distance);const result=[];for(const c of near){if(result.every(p=>p.world.distanceToSquared(c.world)>.000001))result.push(c);if(result.length===14)break;}return result;
 }
 solveFlex(view,passes=7){
  if(!this.flexible)return false;const i=view.item;
  for(let iteration=0;iteration<passes;iteration++){
   const mesh=this.lastHit,samples=this.contactSamples(view,mesh);if(!samples.length)return false;
   this.lastNormal=samples.reduce((n,s)=>n.addScaledVector(s.normal,Math.max(.00005,.0008-s.distance)),new T.Vector3()).normalize();
   let moved=false;
   const keys=mesh.userData.part.vaseFlexKeys||[],localKeys=keys.filter(key=>key!=='shoot');
   // Side foliage first yields at its own petiole/rachis. Do not move the whole
   // high-resolution bloom each time a low leaflet brushes the lip.
   for(const key of localKeys.length?localKeys:keys){const o=organ(view,key);if(!o)continue;const value=i.vaseFlex[key]||[0,0],base=value.slice(),delta=[0,0],eps=.002;
    const current=samples.map(s=>vertexWorld(view,mesh,s.index));
    for(let axis=0;axis<2;axis++){const trial=flexCopy(i.vaseFlex);trial[key]=base.slice();trial[key][axis]+=eps;let numerator=0,denominator=o.stiffness;
     for(let k=0;k<samples.length;k++){const c=vaseClearance(current[k]),error=Math.max(0,.0008-c.distance),derivative=vertexWorld(view,mesh,samples[k].index,trial).sub(current[k]).dot(c.normal)/eps;numerator+=error*derivative;denominator+=derivative*derivative;}
     delta[axis]=T.MathUtils.clamp(numerator/denominator,-.10,.10);
    }
    const maxStep=.00065/(key==='shoot'?view.template.height:o.length+.025),deltaLength=Math.hypot(...delta);if(deltaLength>maxStep)for(let k=0;k<2;k++)delta[k]*=maxStep/deltaLength;
    const cost=flex=>samples.reduce((sum,s)=>sum+Math.max(0,.0008-vaseClearance(vertexWorld(view,mesh,s.index,flex)).distance)**2,0),before=cost(i.vaseFlex);
    for(const scale of [1,.5,.25]){const trial=flexCopy(i.vaseFlex),value=base.map((x,k)=>x+delta[k]*scale),length=Math.hypot(...value);trial[key]=length>o.limit?value.map(x=>x*o.limit/length):value;if(cost(trial)<before-1e-13){i.vaseFlex=trial;moved=true;break;}}
   }
   if(!moved)return false;this.flexContacts++;view.update();if(!this.intersects(view))return true;
  }return false;
 }
 slide(view,safe,wanted){
  if(wanted.rotationPivot||!this.flexible||!this.lastNormal||Math.abs(wanted.tiltX-safe.tiltX)+Math.abs(wanted.tiltZ-safe.tiltZ)>.03)return false;
  const rig=view.template.rig,delta=stemWorld(wanted,rig,wanted.cut).sub(stemWorld(safe,rig,safe.cut)),n=this.lastNormal.clone();delta.addScaledVector(n,-Math.min(0,delta.dot(n))).multiplyScalar(.82);if(delta.length()<.00002)return false;
  for(const scale of [1,.5,.25]){const trial=copy(safe);if(trial.inserted){trial.anchor[0]+=delta.x*scale;trial.anchor[1]+=delta.z*scale;trial.depth-=delta.y*scale/Math.max(.5,new T.Vector3(0,1,0).applyQuaternion(pose(trial,rig).q).y);}else{trial.free=trial.free.map((x,k)=>x+delta.getComponent(k)*scale);}apply(view.item,trial);if(trial.inserted)fitSupport(view.item,rig);if(!this.intersects(view)||this.solveFlex(view,3)){this.slides++;return true;}}
  return false;
 }
 relax(view,dt){
  if(view.bouquetHolding)return;
  const i=view.item,hash=signature(i);if(!this.flexible||!Object.keys(i.vaseFlex||{}).length||this.relaxSleep.get(view)===hash)return;
  let relaxed=false;for(const key of Object.keys(i.vaseFlex)){const before=flexCopy(i.vaseFlex),angle=Math.hypot(...i.vaseFlex[key]),o=organ(view,key),step=.001/(key==='shoot'?view.template.height:o.length+.025),ratio=Math.min(1-Math.exp(-dt*4.5),step/Math.max(angle,1e-8)),value=i.vaseFlex[key].map(x=>x*(1-ratio));if(Math.hypot(...value)<.00008)delete i.vaseFlex[key];else i.vaseFlex[key]=value;if(this.intersects(view)){i.vaseFlex=before;view.update();}else relaxed=true;}
  if(!relaxed)this.relaxSleep.set(view,signature(i));this.remember(view);
 }
 constrain(view,dt=1/60){
  const i=view.item,old=this.previous.get(view),queued=this.pending.get(view);let continuing=false;
  if(old?.signature===signature(i)){
   if(queued&&queued.frames>0){const current=copy(i);apply(i,queued.state);i.vaseFlex=current.vaseFlex;i.fields=current.fields;i.bend=current.bend;queued.frames--;continuing=true;}
   else{this.pending.delete(view);this.relax(view,dt);return false;}
  }else this.pending.delete(view);
  if(!old){if(!this.intersects(view)){this.remember(view);return false;}return true;}
  const desired=copy(i),requested=copy(i);let start=old.state;
  // "Insert" aligns the cut end above the opening, then lowers through it.
  // Never teleport straight to a deep, apparently clear pose below a leaf.
  if(!start.inserted&&desired.inserted){start=copy(desired);start.depth=.001;apply(i,start);fitSupport(i,view.template.rig);start=copy(i);if(this.intersects(view)){apply(i,old.state);view.update();this.blocked++;return true;}}
  else if(start.inserted!==desired.inserted){
   // Extracting lifts clear of the lip before placing the branch beside the vase.
   start=copy(desired);const local=stemWorld(old.state,view.template.rig,old.state.cut);
   start.free=[local.x,Math.max(VASE.height+.012,local.y),local.z];
   apply(i,start);if(this.intersects(view)){apply(i,old.state);view.update();this.blocked++;return true;}
  }
  const pa=pose(start,view.template.rig),pb=pose(desired,view.template.rig),travel=pa.position.distanceTo(pb.position)+pa.q.angleTo(pb.q)*view.template.height+Math.hypot(...desired.bend.map((v,k)=>v-start.bend[k]));
  // Continuous substeps prevent jumping through both sides of a thin wall.
  const steps=Math.max(1,Math.ceil(travel/(this.flexible?.0005:.001))),limit=Math.min(steps,1200);let accepted=copy(start),blocked=false;
  for(let k=1;k<=limit;k++){const candidate=blend(start,desired,k/limit,view.template.rig);candidate.vaseFlex=flexCopy(accepted.vaseFlex);apply(i,candidate);if(i.inserted)fitSupport(i,view.template.rig);if(this.intersects(view)&&!this.solveFlex(view)){
    // Keep safe strain instead of discarding an incomplete contact solve. The
    // branch can progressively yield at the lip over successive mouse steps.
    const yielded=copy(accepted);yielded.vaseFlex=flexCopy(i.vaseFlex);apply(i,yielded);if(!this.intersects(view))accepted=copy(i);
    if(this.slide(view,accepted,candidate)){accepted=copy(i);blocked=true;break;}
    let lo=(k-1)/limit,hi=k/limit;for(let n=0;n<10;n++){const mid=(lo+hi)/2,trial=blend(start,desired,mid,view.template.rig);trial.vaseFlex=flexCopy(accepted.vaseFlex);apply(i,trial);if(i.inserted)fitSupport(i,view.template.rig);if(this.intersects(view))hi=mid;else{lo=mid;accepted=copy(i);}}
    blocked=true;break;
   }accepted=copy(i);
  }
  apply(i,accepted);view.update();
  const currentPose=pose(i,view.template.rig),oldPose=pose(old.state,view.template.rig),moved=currentPose.position.distanceTo(oldPose.position)>1e-6||currentPose.q.angleTo(oldPose.q)>1e-5||flexSignature(i.vaseFlex)!==flexSignature(old.state.vaseFlex);
  // Only a contact-limited target continues over later frames; unobstructed
  // mouse movement follows directly and cannot run out of an animation budget.
  if(this.flexible&&blocked&&moved)this.pending.set(view,{state:requested,frames:continuing?queued.frames:36});else this.pending.delete(view);
  this.remember(view);if(blocked)this.blocked++;return blocked;
 }
}
