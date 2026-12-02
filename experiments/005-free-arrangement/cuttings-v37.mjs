import * as T from 'three';
import {clipGeometry} from './cut.mjs';
import {pruningState} from './pruning-state-v37.mjs';
import {applyOrganFlex} from './organ-flex.mjs';
import {newItem,pose,sampleRig,stemRadius,clamp} from './physics.mjs';

export const MAX_RETAINED_ITEMS=24;
function restHitY(mesh,hit){const local=mesh.worldToLocal(hit.point.clone()),face=hit.face,p=mesh.geometry.attributes.position,a=new T.Vector3().fromBufferAttribute(p,face.a),b=new T.Vector3().fromBufferAttribute(p,face.b),c=new T.Vector3().fromBufferAttribute(p,face.c),w=T.Triangle.getBarycoord(local,a,b,c,new T.Vector3());return w?mesh.userData.restPosition[face.a*3+1]*w.x+mesh.userData.restPosition[face.b*3+1]*w.y+mesh.userData.restPosition[face.c*3+1]*w.z:local.y;}
export function planCut(view,hit){const i=view.item,t=view.template,part=hit.object.userData.part,after={...i,branchCuts:{...i.branchCuts},removed:[...i.removed]};let key=null,kind,threshold;
 if(part.kind==='stem'){kind='stem';const max=t.cutLimit??t.height-.060;if(max<=i.cut+.004)return null;threshold=clamp(restHitY(hit.object,hit),i.cut+.004,max);if(threshold<=i.cut+.003)return null;after.cut=threshold;}
 else if(part.primary){kind='branch';key='branch:'+part.parent;threshold=clamp(hit.uv?.y??.35,.04,.94);if(threshold>=(i.branchCuts[key]??1)-.002)return null;after.branchCuts[key]=threshold;}
 else if(part.leafKey){kind='leaf';key=part.leafKey;threshold=part.kind==='rachis'?clamp(hit.uv?.y??.15,.06,.9):.12;if(part.kind==='rachis'&&threshold>=(i.branchCuts[key]??1)-.002)return null;after.branchCuts[key]=threshold;}
 else return null;
 return{kind,key,threshold,after,targetPart:part};
}
function clippedDisplay(mesh,clip){const geometry=mesh.geometry.clone();let options={...clip,keepAbove:clip.keepAbove===false};
 if((clip.axis??'y')==='y'){geometry.setAttribute('cutHeight',new T.Float32BufferAttribute(Array.from({length:geometry.attributes.position.count},(_,k)=>mesh.userData.restPosition[k*3+1]),1));options={...options,attribute:'cutHeight'};}
 const result=clipGeometry(geometry,options).geometry;result.deleteAttribute('cutHeight');geometry.dispose();return result;
}
export function captureCutting(view,plan){const records=[];let carrier=null;
 for(const mesh of view.meshes){if(!mesh.visible)continue;const part=mesh.userData.part,state=pruningState(view.template,plan.after,part),before=pruningState(view.template,view.item,part);let geometry;
  if(!state.visible)geometry=mesh.geometry.clone();
  else if(state.clip&&JSON.stringify(state.clip)!==JSON.stringify(before.clip))geometry=clippedDisplay(mesh,state.clip);
  if(!geometry)continue;if(geometry.attributes.position.count<3){geometry.dispose();continue;}
  const record={part,geometry};records.push(record);
  if((plan.kind==='stem'&&part.kind==='stem')||(plan.kind==='branch'&&part.primary&&'branch:'+part.parent===plan.key)||(plan.kind==='leaf'&&part.leafKey===plan.key&&part.kind==='rachis'))carrier=record;
 }
 carrier??=records.find(r=>r.part===plan.targetPart)||records[0];if(!carrier){for(const r of records)r.geometry.dispose();return null;}
 const captured={records,carrier,plan,source:view,sourceState:{...view.item,anchor:[...view.item.anchor],free:[...view.item.free]},originalPose:pose(view.item,view.template.rig),dispose(){for(const r of records)r.geometry.dispose();}};
 captured.points=sourceCentres(captured);return captured;
}
function ringCentres(g){const uv=g.attributes.uv,p=g.attributes.position,rows=new Map();if(!uv)return[];
 for(let k=0;k<p.count;k++){const t=Math.round(uv.getY(k)*1e6)/1e6;if(!rows.has(t))rows.set(t,new Map());const v=new T.Vector3().fromBufferAttribute(p,k);rows.get(t).set(v.toArray().map(x=>Math.round(x*1e8)).join(':'),v);}
 return [...rows].sort(([a],[b])=>a-b).map(([t,points])=>({t,p:[...points.values()].reduce((a,b)=>a.add(b),new T.Vector3()).divideScalar(points.size)}));
}
function bentRigPoint(view,part,p){const i=view.item,mouth=i.cut+(i.inserted?i.depth:0),span=Math.max(.035,view.template.height-mouth),f=Math.max(0,(p.y-mouth)/span);p.x+=i.bend[0]*Math.min(1.4,f*f);p.z+=i.bend[1]*Math.min(1.4,f*f);return applyOrganFlex(view,part,p);}
function sourceCentres(capture){const {source:view,carrier,plan}=capture;
 if(plan.kind==='stem')return Array.from({length:17},(_,k)=>bentRigPoint(view,carrier.part,sampleRig(view.template.rig,T.MathUtils.lerp(view.item.cut,plan.threshold,k/16))));
 return ringCentres(carrier.geometry).map(r=>r.p);
}

export class CuttingStore{
 constructor(){this.serial=0;this.templates=new Map();}
 create(capture,id){const {source,sourceState,records,carrier,points}=capture;if(points.length<2)return null;
  const origin=points[0].clone(),tip=points.at(-1).clone(),length=origin.distanceTo(tip);if(length<.0005)return null;
  const align=new T.Quaternion().setFromUnitVectors(tip.clone().sub(origin).normalize(),new T.Vector3(0,1,0)),matrix=new T.Matrix4().makeRotationFromQuaternion(align).multiply(new T.Matrix4().makeTranslation(...origin.clone().negate().toArray())),rig=[];
  for(const point of points){const p=point.clone().applyMatrix4(matrix);if(!rig.length||p.y>rig.at(-1).y+.000002)rig.push(p);}if(rig.length<2)return null;rig[0].set(0,0,0);
  const type='cutting:'+ ++this.serial,baseType=source.template.baseType||source.item.type,meshes=records.map(record=>{const original=record.part,materialOrigin=original.materialOrigin||{part:original,factory:source.template.material};record.geometry.applyMatrix4(matrix);record.geometry.computeBoundingBox();record.geometry.computeBoundingSphere();return{...original,geometry:record.geometry,kind:record===carrier?'stem':original.kind,primary:record===carrier?false:original.primary,parent:record===carrier?null:original.parent,leafKey:record===carrier?null:original.leafKey,attachY:null,vaseFlexKeys:undefined,materialOrigin,source:{...original.source,name:'Cutting · '+(original.source?.name||original.kind)},...(original.bloomCenter?{bloomCenter:original.bloomCenter.clone().applyMatrix4(matrix)}:{}),...(original.attachment?{attachment:new T.Vector3(...original.attachment).applyMatrix4(matrix).toArray()}:{})};});
  const primaryRoots=new Map(),leafRoots=new Map();for(const part of meshes){const rows=ringCentres(part.geometry);if(part.primary)primaryRoots.set(part.parent,rows[0]?.p.y??0);if(part.leafKey&&part.kind==='rachis')leafRoots.set(part.leafKey,rows[0]?.p.y??0);}
  const leafInfo=new Map(),ownLeaf=carrier.part.leafKey;
  for(const part of meshes){if(part.kind==='stem')continue;const own=ownLeaf&&part.leafKey===ownLeaf;let y=own?rig.at(-1).y:part.parent!=null&&primaryRoots.has(part.parent)?primaryRoots.get(part.parent):leafRoots.get(part.leafKey);
   if(y==null&&part.primary)y=primaryRoots.get(part.parent);if(y!=null)part.attachY=Math.max(0,y);
   if(part.leafKey){const old=source.template.leafInfo.get(part.leafKey);leafInfo.set(part.leafKey,{parent:part.parent,t:old?.t??0,y:part.attachY??0});}
  }
  const bounds=new T.Box3();for(const part of meshes)bounds.union(part.geometry.boundingBox);
  const hasFlower=meshes.some(p=>p.source?.petal),head=hasFlower&&source.template.head?source.template.head.clone().applyMatrix4(matrix):null;
  const template={type:'cutting',baseType,isCutting:true,rig,height:Math.max(.005,bounds.max.y),head,cutLimit:Math.max(.0004,rig.at(-1).y-.003),meshes,leafInfo,material:(part,id,item)=>part.materialOrigin.factory(part.materialOrigin.part,id,{...item,type:baseType})};
  const item=newItem(type,id),originalPose=capture.originalPose,q=originalPose.q.clone().multiply(align.clone().invert()),e=new T.Euler().setFromQuaternion(q,'YXZ');
  Object.assign(item,{variant:sourceState.variant,form:sourceState.form||0,tiltX:e.x,twist:e.y,tiltZ:e.z,free:origin.clone().applyQuaternion(originalPose.q).add(originalPose.position).toArray(),cutReserve:.002,cutRadius:capture.plan.kind==='stem'?stemRadius(sourceState):carrier.part.kind==='leaf'?.0002:carrier.part.primary?.00060:.00035,cutting:{baseType,sourceId:sourceState.id,kind:capture.plan.kind}});
  capture.owned=true;this.templates.set(type,template);return{type,template,item,sourceWorldRoot:new T.Vector3(...item.free),alignment:align};
 }
 collect(keep){const removed=[];for(const [type,t]of this.templates)if(!keep.has(type)){for(const part of t.meshes)part.geometry.dispose();this.templates.delete(type);removed.push(type);}return removed;}
}

// Staging keeps the original branch fixed, and uses real vase and organ
// triangles to find a clear, visible position beside it for the retained part.
export function stageCutting(view,others,{vase,bouquet,right=new T.Vector3(1,0,0)}){const original=view.item.free.slice(),horizontal=right.clone().setY(0).normalize(),side=new T.Vector3(-horizontal.z,0,horizontal.x),base=new T.Vector3(...original);base.y=Math.max(base.y,.012+(vase.bounds?.max.y||.103));
 const candidates=[];for(const distance of [.016,.032,.064,.10,.16,.24,.36]){candidates.push(base.clone().addScaledVector(horizontal,distance),base.clone().addScaledVector(horizontal,distance).addScaledVector(side,.04),base.clone().addScaledVector(horizontal,-distance));}
 for(const point of candidates){view.item.free=point.toArray();view.update(true);view.group.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(view.group);if(bounds.min.y<.004){view.item.free[1]+=.004-bounds.min.y;view.update(true);}if(!vase.intersects(view)&&!bouquet.intersects(view,others)){vase.pending.delete(view);bouquet.pending.delete(view);vase.relaxSleep.delete(view);vase.remember(view);bouquet.remember(view);return true;}}
 view.item.free=original;view.update(true);return false;
}
