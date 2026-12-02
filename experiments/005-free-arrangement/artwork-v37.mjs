import * as T from 'three';
import {PlantView} from './models.mjs';
import {newItem,fitSupport} from './physics.mjs';
import {captureCutting} from './cuttings-v37.mjs';

// Saved works describe real pruning operations, rather than storing rendered
// impostors or detached geometry. They replay the same cutting implementation.
export function materialiseWorkEntry(entry,source,store){
 let template=source,item;
 if(entry.detach){
  const original=newItem(source.type,-100-entry.id);
  Object.assign(original,{free:[0,0,0],form:entry.form||0,variant:entry.variant||'silver',branchCuts:{...(entry.sourcePruning||{})}});
  const view=new PlantView(source,original),key='branch:'+entry.detach.parent;
  const part=source.meshes.find(p=>p.primary&&p.parent===entry.detach.parent);
  if(!part)throw Error('Saved work branch is missing');
  const plan={kind:'branch',key,threshold:entry.detach.threshold,targetPart:part,after:{...original,branchCuts:{...original.branchCuts,[key]:entry.detach.threshold},removed:[]}};
  const capture=captureCutting(view,plan),result=store.create(capture,entry.id);
  view.dispose();if(!result)throw Error('Saved work cutting is empty');
  template=result.template;item=result.item;
 }else item=newItem(source.type,entry.id);
 Object.assign(item,structuredClone(entry.pose),{id:entry.id,form:entry.form??item.form,variant:entry.variant??item.variant,bend:[0,0],fields:[]});
 item.branchCuts={...(entry.pose.branchCuts||{})};item.removed=[...(entry.pose.removed||[])];
 fitSupport(item,template.rig);
 return{template,item};
}

export const WORK_ANGLES={front:[.20,.23,1],left:[-.80,.27,.65],right:[.94,.27,.45],back:[-.15,.25,-1],top:[.15,1,.38]};
export function frameWork(camera,controls,root,vase,angle='front',options={}){
 root.updateMatrixWorld(true);const box=new T.Box3();root.traverseVisible(object=>{if(object.isMesh){object.geometry.computeBoundingBox();box.union(object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));}});box.expandByObject(vase);
 const centre=box.getCenter(new T.Vector3()),direction=new T.Vector3(...(options.angles?.[angle]||WORK_ANGLES[angle]||WORK_ANGLES.front)).normalize(),right=new T.Vector3(direction.z,0,-direction.x).normalize(),up=new T.Vector3().crossVectors(direction,right),tan=Math.tan(camera.fov*Math.PI/360);let distance=.16;
 for(const x of[box.min.x,box.max.x])for(const y of[box.min.y,box.max.y])for(const z of[box.min.z,box.max.z]){const p=new T.Vector3(x,y,z).sub(centre);distance=Math.max(distance,p.dot(direction)+Math.max(Math.abs(p.dot(right))/(tan*camera.aspect),Math.abs(p.dot(up))/tan));}
 controls.target.copy(centre);camera.position.copy(centre).addScaledVector(direction,distance*T.MathUtils.clamp(options.framing??1.12,1.0,1.3));controls.update();
}
