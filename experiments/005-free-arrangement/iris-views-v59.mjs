import * as T from 'three';
export function irisFrame(template,view='whole',aspect=1.25){let center=template.head.clone(),direction=new T.Vector3(.15,.20,1).normalize(),distance=.17;
 if(view==='flower'||view==='front')direction.set(.15,.65,1).normalize();if(view==='side')direction.set(1,.14,.05).normalize();if(view==='back')direction.set(.08,.22,-1).normalize();if(view==='top')direction.set(.02,1,.02).normalize();
 if(view==='bud'){center=new T.Vector3(...template.buds[0].center);direction.set(.80,.15,.60).normalize();distance=.073;}
 if(view==='tissue'){center=template.flowerBase.clone().add(new T.Vector3(.027,.001,.009));direction.set(.67,.72,.24).normalize();distance=.072;}
 if(view==='junction'){center=template.flowerBase.clone().add(new T.Vector3(0,-.010,0));direction.set(.75,-.55,.65).normalize();distance=.085;}
 if(view==='junction-back'){center=template.flowerBase.clone().add(new T.Vector3(0,-.010,0));direction.set(-.65,-.35,-.70).normalize();distance=.085;}
 if(view==='leaf'){const p=template.meshes.find(p=>p.source.name==='iris-leaf:0');center=p.geometry.boundingBox.getCenter(new T.Vector3());direction.set(.1,.18,1).normalize();distance=.40;}
 if(view==='whole'||view==='card'){const bounds=new T.Box3();for(const p of template.meshes)bounds.union(p.geometry.boundingBox);if(view==='card')bounds.min.y=.20;center=bounds.getCenter(new T.Vector3());direction.set(.18,.16,1).normalize();const right=new T.Vector3(direction.z,0,-direction.x).normalize(),up=new T.Vector3().crossVectors(direction,right).normalize(),tv=Math.tan(Math.PI/12),th=tv*aspect;distance=.1;for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z]){const r=new T.Vector3(x,y,z).sub(center);distance=Math.max(distance,r.dot(direction)+Math.abs(r.dot(right))/th,r.dot(direction)+Math.abs(r.dot(up))/tv);}distance*=1.12;}
 return{center,direction,distance};
}
