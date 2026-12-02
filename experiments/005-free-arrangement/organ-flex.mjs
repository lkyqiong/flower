import * as T from 'three';
import {VASE,outerRadius,innerRadius,sampleRig,pose} from './physics.mjs';

const direction=new T.Vector3(),axis=new T.Vector3(),radial=new T.Vector3(),center=new T.Vector3(),rotation=new T.Quaternion();
export const flexCopy=flex=>Object.fromEntries(Object.entries(flex||{}).map(([key,v])=>[key,v.slice()]));
export const flexSignature=flex=>Object.entries(flex||{}).sort(([a],[b])=>a.localeCompare(b)).flatMap(([key,v])=>[key,...v.map(x=>Math.round(x*1e6))]).join(',');
function rootAt(g,t){const p=g.attributes.position,uv=g.attributes.uv,root=new T.Vector3();let count=0;if(uv)for(let k=0;k<p.count;k++)if(Math.abs(uv.getY(k)-t)<1e-5&&uv.getX(k)<.999){root.x+=p.getX(k);root.y+=p.getY(k);root.z+=p.getZ(k);count++;}return count?root.divideScalar(count):null;}
function frame(root,dir,length,limit,stiffness){const u=new T.Vector3(0,1,0);if(Math.abs(dir.dot(u))>.88)u.set(1,0,0);u.addScaledVector(dir,-u.dot(dir)).normalize();return{root,dir,length,u,v:new T.Vector3().crossVectors(dir,u).normalize(),limit,stiffness};}
export function buildOrganRig(template){
 if(template.vaseOrgans)return template.vaseOrgans;const organs=new Map();
 // Metadata also makes diagnostic templates use the same attachments as runtime.
 for(const part of template.meshes){const name=part.source?.name||'',leaf=name.match(/^Leaflet (\d)-(\d)/),branch=name.match(/^Leaf (\d) rachis/),stipule=name.match(/^Node (\d) stipule/);if(leaf){part.leafKey??=`leaf:${leaf[1]}:${leaf[2]}`;part.parent??=+leaf[1];}if(branch){part.parent??=+branch[1]-1;part.primary=true;}if(stipule)part.parent??=+stipule[1]-1;}
 for(const part of template.meshes){if(part.kind!=='rachis')continue;const key=part.primary?'branch:'+part.parent:part.leafKey;if(!key)continue;const root=rootAt(part.geometry,0),tip=rootAt(part.geometry,1);if(!root||!tip||root.distanceTo(tip)<1e-5)continue;const dir=tip.clone().sub(root).normalize();let length=0;for(const p of template.meshes){if(key.startsWith('branch:')?p.parent!==part.parent:p.leafKey!==key)continue;const a=p.geometry.attributes.position;for(let k=0;k<a.count;k++)length=Math.max(length,(a.getX(k)-root.x)*dir.x+(a.getY(k)-root.y)*dir.y+(a.getZ(k)-root.z)*dir.z);}if(((template.type==='jasmine'&&/^jasmine-(flower|bud):/.test(key))||(template.type==='chamomile'&&/^chamomile-(flower|bud):/.test(key))))length=root.distanceTo(tip);organs.set(key,frame(root,dir,Math.max(.008,length),part.primary?.95:1.50,part.primary?1.2e-5:2e-6));}
 for(const part of template.meshes){part.vaseFlexKeys=[];if(part.leafKey&&organs.has(part.leafKey))part.vaseFlexKeys.push(part.leafKey);if(part.parent!=null&&organs.has('branch:'+part.parent))part.vaseFlexKeys.push('branch:'+part.parent);part.vaseFlexKeys.push('shoot');}
 template.vaseOrgans=organs;return organs;
}
export function organ(view,key){if(key!=='shoot')return view.template.vaseOrgans.get(key);const i=view.item,y=Math.max(i.cut,i.cut+(i.inserted?i.depth:0)-.015);if(view.shootOrgan?.y===y)return view.shootOrgan;view.shootOrgan={...frame(sampleRig(view.template.rig,y),new T.Vector3(0,1,0),.075,.22,1.5e-4),y};return view.shootOrgan;}

// Inextensible circular-arc centreline; beyond its tip the rest of the organ
// follows the tip tangent. Leaf skin, underside, midrib and petiole share a map.
export function bendPoint(point,normal,o,value){
 const a=value?.[0]||0,b=value?.[1]||0,angle=Math.hypot(a,b);if(angle<1e-9)return;
 const s=(point.x-o.root.x)*o.dir.x+(point.y-o.root.y)*o.dir.y+(point.z-o.root.z)*o.dir.z;if(s<=0)return;direction.copy(o.u).multiplyScalar(a/angle).addScaledVector(o.v,b/angle);axis.crossVectors(o.dir,direction).normalize();const t=Math.min(s,o.length),theta=angle*t/o.length;
 radial.copy(point).sub(o.root).addScaledVector(o.dir,-s);rotation.setFromAxisAngle(axis,theta);radial.applyQuaternion(rotation);
 center.copy(o.root).addScaledVector(o.dir,o.length*Math.sin(theta)/angle).addScaledVector(direction,o.length*(1-Math.cos(theta))/angle);
 if(s>o.length)center.addScaledVector(o.dir,(s-o.length)*Math.cos(angle)).addScaledVector(direction,(s-o.length)*Math.sin(angle));
 point.copy(center).add(radial);if(normal)normal.applyQuaternion(rotation);
}
export function applyOrganFlex(view,part,point,normal=null,flex=view.item.vaseFlex){for(const key of part.vaseFlexKeys||[]){const value=flex?.[key];if(value&&Math.hypot(...value)>1e-8)bendPoint(point,normal,organ(view,key),value);}return point;}
export function vertexWorld(view,mesh,index,flex=view.item.vaseFlex,state=view.item){
 const a=mesh.userData.restPosition,p=new T.Vector3().fromArray(a,index*3),mouth=state.cut+(state.inserted?state.depth:0),span=Math.max(.035,view.template.height-mouth),f=Math.max(0,(p.y-mouth)/span);
 p.x+=state.bend[0]*Math.min(1.4,f*f);p.z+=state.bend[1]*Math.min(1.4,f*f);
 // Contact organ samples are foliage and stems; bloom compression remains in
 // PlantView and is always checked by the exact final triangle guard.
 applyOrganFlex(view,mesh.userData.part,p,null,flex);const transform=pose(state,view.template.rig);return p.applyQuaternion(transform.q).add(transform.position);
}

// Signed clearance to the union of the exterior air and open inner cavity.
// Profile slope supplies the tangential sliding plane on the curved neck.
export function vaseClearance(p){
 const r=Math.hypot(p.x,p.z),y=Math.max(0,Math.min(VASE.height,p.y)),h=.00008,slope=(outerRadius(Math.min(VASE.height,y+h))-outerRadius(Math.max(0,y-h)))/(Math.min(VASE.height,y+h)-Math.max(0,y-h)||h),n=Math.sqrt(1+slope*slope),rx=r>1e-8?p.x/r:1,rz=r>1e-8?p.z/r:0;
 const outside={distance:(r-outerRadius(y))/n,normal:new T.Vector3(rx,-slope,rz).divideScalar(n)},inner={distance:(innerRadius(y)-r)/n,normal:new T.Vector3(-rx,slope,-rz).divideScalar(n)},floor={distance:p.y-VASE.floor,normal:new T.Vector3(0,1,0)};
 const cavity=inner.distance<floor.distance?inner:floor;
 return[outside,{distance:p.y-VASE.height,normal:new T.Vector3(0,1,0)},{distance:-p.y,normal:new T.Vector3(0,-1,0)},cavity].reduce((a,b)=>a.distance>b.distance?a:b);
}
