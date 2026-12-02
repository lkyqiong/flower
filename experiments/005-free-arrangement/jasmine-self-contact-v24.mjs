import * as T from 'three';
import {applyOrganFlex} from './organ-flex.mjs';

// Preserve the inextensible organ bend, rather than stretching individual skin
// vertices away from the stem. A swept joint limit stops the leaf before contact.
const prepared=new WeakMap();
function prepare(template){
 if(prepared.has(template))return prepared.get(template);
 const stem=template.meshes.find(p=>p.kind==='stem'),g=stem.geometry,p=g.attributes.position,uv=g.attributes.uv,rings=new Map();
 for(let k=0;k<p.count;k++){if(uv.getX(k)>.999)continue;const key=uv.getY(k),row=rings.get(key)||[];row.push(new T.Vector3().fromBufferAttribute(p,k));rings.set(key,row);}
 const profile=[...rings.entries()].sort(([a],[b])=>a-b).map(([,points])=>{const c=points.reduce((v,p)=>v.add(p),new T.Vector3()).divideScalar(points.length);return{c,r:Math.max(...points.map(p=>p.distanceTo(c)))};});
 const value={stem,profile};prepared.set(template,value);return value;
}
function deform(view,part,point,flex){
 const i=view.item,mouth=i.cut+(i.inserted?i.depth:0),span=Math.max(.035,view.template.height-mouth),f=Math.max(0,(point.y-mouth)/span);
 point.x+=i.bend[0]*Math.min(1.4,f*f);point.z+=i.bend[1]*Math.min(1.4,f*f);
 return applyOrganFlex(view,part,point,null,flex);
}
export function limitJasmineSelfContact(view){
 if(view.template.type!=='jasmine')return;
 const i=view.item,active=Object.keys(i.vaseFlex||{}).filter(k=>k.startsWith('jasmine-leaf:')&&Math.hypot(...i.vaseFlex[k])>1e-5);
 if(!active.length)return;
 const signature=()=>[i.cut,i.inserted?i.depth:0,...i.bend,...(i.vaseFlex.shoot||[0,0]),...active.flatMap(k=>[k,...i.vaseFlex[k]])].join(',');
 if(view.jasmineSelfApplied===signature())return;
 const {stem,profile}=prepare(view.template),line=profile.map(p=>({c:deform(view,stem,p.c.clone(),i.vaseFlex),r:p.r})),bounds=new T.Box3().setFromPoints(line.map(p=>p.c)).expandByScalar(.0035);
 let limited=0;
 for(const key of active){
  const mesh=view.meshes.find(m=>m.visible&&m.userData.part.kind==='leaf'&&m.userData.part.leafKey===key);if(!mesh)continue;
  const part=mesh.userData.part,g=mesh.geometry,uv=g.attributes.uv,rest=mesh.userData.restPosition,samples=[],row=g.userData.nu+1;
  // Both skins, including boundary columns/rows; dense enough for the 0.2 mm guard.
  for(let k=0;k<uv.count;k++){const u=uv.getX(k),v=uv.getY(k),x=Math.round(u*g.userData.nu),y=Math.round(v*g.userData.nv);if((x%2&&x!==g.userData.nu)||(y%2&&y!==g.userData.nv))continue;samples.push(k);}
  const wanted=i.vaseFlex[key].slice(),trial={...i.vaseFlex},point=new T.Vector3(),delta=new T.Vector3(),relative=new T.Vector3();
  function safe(factor){trial[key]=wanted.map(x=>x*factor);for(const k of samples){point.fromArray(rest,k*3);deform(view,part,point,trial);if(!bounds.containsPoint(point))continue;
    for(let j=0;j<line.length-1;j++){const a=line[j],b=line[j+1];delta.subVectors(b.c,a.c);relative.subVectors(point,a.c);const t=T.MathUtils.clamp(relative.dot(delta)/delta.lengthSq(),0,1),r=Math.max(a.r,b.r)+.00020;relative.addScaledVector(delta,-t);if(relative.lengthSq()<r*r)return false;}
   }return true;}
  const steps=Math.max(1,Math.ceil(Math.hypot(...wanted)/.10));let last=0;
  for(let step=1;step<=steps;step++){const next=step/steps;if(safe(next)){last=next;continue;}let lo=last,hi=next;for(let n=0;n<9;n++){const mid=(lo+hi)/2;if(safe(mid))lo=mid;else hi=mid;}i.vaseFlex[key]=wanted.map(x=>x*lo);limited++;break;}
 }
 view.jasmineSelfApplied=signature();view.jasmineSelfContact={limitedJoints:limited,skinClearanceMm:.20,sweptJointLimit:true};
}
