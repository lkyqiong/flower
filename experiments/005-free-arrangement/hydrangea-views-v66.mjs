import * as T from 'three';
export function hydrangeaFrame(template,view='whole',aspect=1.25){
 let center=template.head.clone(),direction=new T.Vector3(.18,.40,1).normalize(),distance=.255;
 if(view==='side')direction.set(1,.10,.08).normalize();if(view==='top')direction.set(.02,1,.02).normalize();if(view==='underside')direction.set(.25,-.75,1).normalize();
 if(view==='junction'){center.set(0,.287,0);direction.set(.55,-.35,1).normalize();distance=.14;}
 if(view==='floret'){const f=[...template.flowers].sort((a,b)=>b.center[2]-a.center[2])[0];center.set(...f.center);direction.set(...f.axis).add(new T.Vector3(.12,.20,.1)).normalize();distance=.075;}
 if(['leaf','leaf-back','leaf-root'].includes(view)){const p=template.meshes.find(p=>p.kind==='leaf');center=p.geometry.boundingBox.getCenter(new T.Vector3());direction.set(.18,1,.55).normalize();distance=.23;if(view==='leaf-back')direction.negate();if(view==='leaf-root'){center.set(0,0,0);let count=0;const pos=p.geometry.attributes.position,uv=p.geometry.attributes.uv;for(let k=0;k<pos.count;k++)if(uv.getY(k)<1e-6){center.add(new T.Vector3().fromBufferAttribute(pos,k));count++;}center.divideScalar(count);distance=.065;}}
 if(view==='whole'||view==='card'){
  const bounds=new T.Box3();for(const p of template.meshes)if(view!=='card'||p.kind==='petal'||p.primary)bounds.union(p.geometry.boundingBox);center=bounds.getCenter(new T.Vector3());direction.set(.18,.15,1).normalize();const right=new T.Vector3(direction.z,0,-direction.x).normalize(),up=new T.Vector3().crossVectors(direction,right).normalize(),tv=Math.tan(Math.PI/12),th=tv*aspect;distance=.1;
  for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z]){const p=new T.Vector3(x,y,z).sub(center);distance=Math.max(distance,p.dot(direction)+Math.abs(p.dot(right))/th,p.dot(direction)+Math.abs(p.dot(up))/tv);}distance*=1.12;
 }return{center,direction,distance};
}
