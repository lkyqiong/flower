import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {applyOrganFlex} from './organ-flex.mjs';
const identity=new T.Matrix4(),point=new T.Vector3();
function prepare(view){
 if(view.jasmineContactProxy)return view.jasmineContactProxy;
 const shapes=[];
 for(const mesh of view.meshes){if(!mesh.visible)continue;const part=mesh.userData.part,g=part.contactGeometry||mesh.geometry,skin=['petal','leaf'].includes(part.kind),ids=[],tri=[],p=g.attributes.position,uv=g.attributes.uv;
  if(skin&&g.userData.nu&&p.count===2*(g.userData.nu+1)*(g.userData.nv+1)){
   const {nu,nv}=g.userData,step=4,row=nu+1,size=row*(nv+1),lookup=new Map();
   const add=k=>{if(!lookup.has(k)){lookup.set(k,ids.length);ids.push(k);}return lookup.get(k);};
   for(let side=0;side<2;side++)for(let y=0;y<nv;y+=step)for(let x=0;x<nu;x+=step){if(y/nv<=(part.kind==='petal'?.18:.035))continue;const a=side*size+y*row+x,b=side*size+y*row+Math.min(nu,x+step),c=side*size+Math.min(nv,y+step)*row+x,d=side*size+Math.min(nv,y+step)*row+Math.min(nu,x+step);tri.push(add(a),add(b),add(c),add(b),add(d),add(c));}
  }else{for(let k=0;k<p.count;k++)ids.push(k);tri.push(...g.index.array);}
  const proxy=new T.BufferGeometry();proxy.setAttribute('position',new T.BufferAttribute(new Float32Array(ids.length*3),3));proxy.setIndex(tri);shapes.push({mesh,part,ids,sourceRest:part.contactGeometry?part.contactGeometry.attributes.position.array:mesh.userData.restPosition,g:proxy,box:new T.Box3(),tree:null});
 }
 return view.jasmineContactProxy=shapes;
}
function collision(view,factor,wanted){
 const item=view.item,flex=Object.fromEntries(Object.entries(wanted.flex).map(([k,v])=>[k,v.map(x=>x*factor)])),mouth=item.cut+(item.inserted?item.depth:0),span=Math.max(.035,view.template.height-mouth),shapes=prepare(view);
 for(const shape of shapes){const {mesh,part,g}=shape,rest=shape.sourceRest,a=g.attributes.position;
  const state=[mouth,...wanted.bend.map(x=>x*factor),...(part.vaseFlexKeys||[]).flatMap(key=>flex[key]||[0,0]),...(part.kind==='petal'?wanted.fields.flatMap(f=>[f.depth*factor,...f.normal]):[])].join(',');if(state===shape.deformSignature)continue;shape.deformSignature=state;
  for(let k=0;k<shape.ids.length;k++){point.fromArray(rest,shape.ids[k]*3);const head=part.bloomCenter||view.template.head;if(part.kind==='petal')for(const field of wanted.fields){const projection=point.clone().sub(head).dot(field.normal),w=T.MathUtils.smoothstep(projection/.035,.2,1);point.addScaledVector(field.normal,-field.depth*factor*w);}const f=Math.max(0,(point.y-mouth)/span);point.x+=wanted.bend[0]*factor*Math.min(1.4,f*f);point.z+=wanted.bend[1]*factor*Math.min(1.4,f*f);applyOrganFlex(view,part,point,null,flex);a.setXYZ(k,...point);}
  g.computeBoundingBox();shape.box.copy(g.boundingBox);if(shape.tree)shape.tree.refit();else{shape.tree=new MeshBVH(g,{indirect:true});g.boundsTree=shape.tree;}
 }
 for(let i=0;i<shapes.length;i++)for(let j=0;j<i;j++){
  const a=shapes[i],b=shapes[j],p=a.part,q=b.part,blade=['leaf','petal'].includes(p.kind)||['leaf','petal'].includes(q.kind);if(!blade||!a.box.intersectsBox(b.box))continue;
  // Internal flower lobes move as an organ, and the petiole is the leaf's attachment.
  if(p.leafKey&&p.leafKey===q.leafKey)continue;
  if(a.tree.intersectsGeometry(b.g,identity))return true;
 }return false;
}
export function limitJasmineOrganContact(view){
 if(view.template.type!=='jasmine')return;const item=view.item;
 const signature=()=>JSON.stringify([item.cut,item.inserted?item.depth:0,item.bend,item.vaseFlex,item.fields.map(f=>[f.depth,...f.normal])]);
 const current=signature();if(current===view.jasmineWholeSignature)return;
 if(Math.hypot(...item.bend)<1e-8&&!Object.values(item.vaseFlex||{}).some(v=>Math.hypot(...v)>1e-6)&&!item.fields.some(f=>f.depth>1e-7)){view.jasmineWholeSignature=current;return;}
 const wanted={bend:item.bend.slice(),flex:Object.fromEntries(Object.entries(item.vaseFlex||{}).map(([k,v])=>[k,v.slice()])),fields:item.fields.map(f=>({...f,normal:f.normal.clone()}))};let scale=1;
 if(collision(view,1,wanted)){let lo=0,hi=1;for(let k=0;k<7;k++){const m=(lo+hi)/2;if(collision(view,m,wanted))hi=m;else lo=m;}scale=Math.max(0,lo-.015);item.bend=wanted.bend.map(x=>x*scale);item.vaseFlex=Object.fromEntries(Object.entries(wanted.flex).map(([k,v])=>[k,v.map(x=>x*scale)]));item.fields.forEach((f,k)=>f.depth=wanted.fields[k].depth*scale);}
 view.jasmineWholeSignature=signature();view.jasmineWholeContact={limited:scale<1,scale,method:'Sparse two-skin blade triangles against unrelated organs; full geometry checked separately in sampled validation.'};
}
export function disposeJasmineContact(view){for(const s of view.jasmineContactProxy||[])s.g.dispose();view.jasmineContactProxy=null;view.jasmineWholeSignature=null;}
