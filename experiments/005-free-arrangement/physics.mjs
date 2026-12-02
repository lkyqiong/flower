import * as T from 'three';
export const VASE_PRESETS={vase:{id:'vase',height:.103,floor:.006,wall:.0022,profile:[[0,.022],[.003,.026],[.010,.030],[.025,.0345],[.045,.035],[.062,.031],[.078,.022],[.091,.018],[.103,.0185]]},cylinder:{id:'cylinder',height:.142,floor:.0055,wall:.002,profile:[[0,.0175],[.003,.019],[.012,.020],[.040,.021],[.073,.020],[.100,.0165],[.119,.0115],[.136,.0113],[.142,.012]]}};
export const VASE={...VASE_PRESETS.vase};
export const vaseDefinition=id=>{const p=VASE_PRESETS[id];if(!p)throw Error('Unknown vase: '+id);return p;};
export function setVaseProfile(id){const p=vaseDefinition(id);Object.assign(VASE,p,{profile:p.profile.map(row=>row.slice())});}
export function outerRadius(y,definition=VASE){const a=definition.profile;for(let i=1;i<a.length;i++)if(y<=a[i][0]){const left=a[i-1],right=a[i],previous=a[Math.max(0,i-2)],next=a[Math.min(a.length-1,i+1)],h=right[0]-left[0],t=T.MathUtils.clamp((y-left[0])/h,0,1),m0=(right[1]-previous[1])/(right[0]-previous[0]),m1=(next[1]-left[1])/(next[0]-left[0]);return(2*t*t*t-3*t*t+1)*left[1]+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*right[1]+(t*t*t-t*t)*h*m1;}return a.at(-1)[1];}
export const innerRadius=y=>Math.max(0,outerRadius(y)-VASE.wall);
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function sampleRig(rig,y){if(y<=rig[0].y)return new T.Vector3(rig[0].x,y,rig[0].z);for(let i=1;i<rig.length;i++)if(y<=rig[i].y){const t=(y-rig[i-1].y)/(rig[i].y-rig[i-1].y);return new T.Vector3().lerpVectors(rig[i-1],rig[i],t);}const p=rig.at(-1);return new T.Vector3(p.x,y,p.z);}
export function quaternion(item){return new T.Quaternion().setFromEuler(new T.Euler(item.tiltX,item.twist,item.tiltZ,'YXZ'));}
export function pose(item,rig){const q=quaternion(item),local=sampleRig(rig,item.cut+(item.inserted?item.depth:0)).applyQuaternion(q),anchor=item.inserted?new T.Vector3(item.anchor[0],VASE.height,item.anchor[1]):new T.Vector3(...item.free);return{q,position:anchor.sub(local)};}
export function stemWorld(item,rig,y){const p=pose(item,rig);return sampleRig(rig,y).applyQuaternion(p.q).add(p.position);}
export function stemRadius(item){return Number.isFinite(item.cutRadius)&&item.cutRadius>0?item.cutRadius:item.type==='iris'?.00125:item.type==='chamomile'?.00088:item.type==='sunflower'?.00265:item.type==='calla'?.00185:item.type==='rose'?.00145:item.type==='tulip'?.0016:.00105;}
export function supportError(item,rig){if(!item.inserted)return 0;let e=0;for(let k=0;k<=32;k++){const p=stemWorld(item,rig,item.cut+item.depth*k/32);if(p.y<VASE.floor)e=Math.max(e,VASE.floor-p.y);if(p.y<=VASE.height+.00001)e=Math.max(e,Math.hypot(p.x,p.z)+stemRadius(item)-innerRadius(p.y));}return Math.max(0,e);}
export function fitSupport(item,rig){if(!item.inserted)return;const mouth=innerRadius(VASE.height)-stemRadius(item)-.0004,len=Math.hypot(...item.anchor);if(len>mouth){item.anchor[0]*=mouth/len;item.anchor[1]*=mouth/len;}item.tiltX=clamp(item.tiltX,-.7,.7);item.tiltZ=clamp(item.tiltZ,-.7,.7);item.depth=clamp(item.depth,.001,Math.max(.001,Math.min(VASE.height+.012,rig.at(-1).y-item.cut-(item.cutReserve??.044))));let p=stemWorld(item,rig,item.cut);if(p.y<VASE.floor+.0008){let lo=.001,hi=item.depth;for(let k=0;k<24;k++){item.depth=(lo+hi)/2;p=stemWorld(item,rig,item.cut);if(p.y<VASE.floor+.0008)hi=item.depth;else lo=item.depth;}item.depth=lo;}
 if(supportError(item,rig)>.00003){const tx=item.tiltX,tz=item.tiltZ;let lo=0,hi=1;for(let k=0;k<22;k++){const s=(lo+hi)/2;item.tiltX=tx*s;item.tiltZ=tz*s;if(supportError(item,rig)>.00003)hi=s;else lo=s;}item.tiltX=tx*lo;item.tiltZ=tz*lo;}
 // If an off-centre cut end remains near a narrow neck, retract smoothly until feasible.
 if(supportError(item,rig)>.00005){for(let k=0;k<80&&supportError(item,rig)>.00005;k++)item.depth=Math.max(.001,item.depth-.0008);}
 // Curved shoots can touch the neck even with a vertical axis. Project the
 // mouth anchor inward, and recheck the floor after the tilt has been limited.
 for(let iteration=0;iteration<18&&supportError(item,rig)>.000035;iteration++){
  let wall=0,worst=null,floor=0;
  for(let k=0;k<=32;k++){const p=stemWorld(item,rig,item.cut+item.depth*k/32),r=Math.hypot(p.x,p.z),error=r+stemRadius(item)-innerRadius(p.y);floor=Math.max(floor,VASE.floor+.0001-p.y);if(error>wall&&r>1e-10){wall=error;worst=p.multiplyScalar(1/r);}}
  if(floor>0)item.depth=Math.max(.001,item.depth-floor/Math.max(.45,new T.Vector3(0,1,0).applyQuaternion(quaternion(item)).y)-.00002);
  if(worst){item.anchor[0]-=worst.x*(wall+.00003);item.anchor[1]-=worst.z*(wall+.00003);}
  const r=Math.hypot(...item.anchor);if(r>mouth){item.anchor[0]*=mouth/r;item.anchor[1]*=mouth/r;}
 }
}
export function closestSegments(p1,q1,p2,q2){const d1=q1.clone().sub(p1),d2=q2.clone().sub(p2),r=p1.clone().sub(p2),a=d1.dot(d1),e=d2.dot(d2),f=d2.dot(r);let s=0,t=0;if(a<=1e-14&&e<=1e-14)return{a:p1.clone(),b:p2.clone(),distance:p1.distanceTo(p2)};if(a<=1e-14)t=clamp(f/e,0,1);else{const c=d1.dot(r);if(e<=1e-14)s=clamp(-c/a,0,1);else{const b=d1.dot(d2),den=a*e-b*b;if(den!==0)s=clamp((b*f-c*e)/den,0,1);t=(b*s+f)/e;if(t<0){t=0;s=clamp(-c/a,0,1);}else if(t>1){t=1;s=clamp((b-c)/a,0,1);}}}const A=p1.clone().addScaledVector(d1,s),B=p2.clone().addScaledVector(d2,t);return{a:A,b:B,distance:A.distanceTo(B)};}
export class ArrangementPhysics{
 constructor(getRig,{flowerContacts=true,stemContacts=true}={}){this.stemContacts=stemContacts;this.flowerContacts=flowerContacts;this.getRig=getRig;this.contacts=0;this.lastSupportError=0;}
 step(items,dt=1/60,dragged=null){this.contacts=0;this.lastSupportError=0;for(const item of items){fitSupport(item,this.getRig(item.type));item.bend??=[0,0];item.fields=[];}
  if(this.stemContacts)for(let it=0;it<4;it++)for(let a=0;a<items.length;a++)for(let b=a+1;b<items.length;b++){const A=items[a],B=items[b];if(!A.inserted||!B.inserted)continue;const ra=this.getRig(A.type),rb=this.getRig(B.type),points=i=>Array.from({length:9},(_,k)=>stemWorld(i,this.getRig(i.type),i.cut+(this.getRig(i.type).at(-1).y-i.cut)*k/8));const pa=points(A),pb=points(B);let deepest=0,normal=null;
   for(let j=0;j<8;j++)for(let k=0;k<8;k++){const c=closestSegments(pa[j],pa[j+1],pb[k],pb[k+1]),gap=stemRadius(A)+stemRadius(B)+.00025-c.distance;if(gap>deepest){deepest=gap;normal=c.a.clone().sub(c.b);normal.y=0;if(normal.length()<1e-8)normal.set(Math.cos((A.id+B.id)*2.4),0,Math.sin((A.id+B.id)*2.4));normal.normalize();}}
   if(deepest>0){this.contacts++;const shift=Math.min(.0007,deepest*.55);for(const[i,sign,rig]of[[A,1,ra],[B,-1,rb]]){const w=i.id===dragged?.18:.82;i.anchor[0]+=normal.x*shift*sign*w;i.anchor[1]+=normal.z*shift*sign*w;fitSupport(i,rig);}}
  }
  const goals=new Map(items.map(i=>[i,[0,0]]));
  if(this.flowerContacts)for(let a=0;a<items.length;a++)for(let b=a+1;b<items.length;b++){
   const A=items[a],B=items[b],flower=type=>type==='rose'?{y:.211,r:.035}:type==='tulip'?{y:.249,r:.027}:type==='jasmine'?{y:.239,r:.012}:null,fa=flower(A.type),fb=flower(B.type);if(!fa||!fb||!A.inserted||!B.inserted)continue;
   const ca=stemWorld(A,this.getRig(A.type),fa.y),cb=stemWorld(B,this.getRig(B.type),fb.y),d=cb.clone().sub(ca),dist=d.length(),radius=fa.r+fb.r;if(dist>=radius||dist<1e-8)continue;
   const n=d.normalize(),depth=Math.min(.0032,(radius-dist)*.28);this.contacts++;
   const qa=quaternion(A).invert(),qb=quaternion(B).invert();A.fields.push({normal:n.clone().applyQuaternion(qa),depth});B.fields.push({normal:n.clone().negate().applyQuaternion(qb),depth});
   for(const[i,sign]of[[A,-1],[B,1]]){
    const g=goals.get(i),q=quaternion(i).invert(),v=n.clone().multiplyScalar(Math.min(.007,(radius-dist)*.45)*sign).applyQuaternion(q);g[0]+=v.x;g[1]+=v.z;
    // Slow, non-bouncing contact response rotates the free stem above the mouth.
    const height=Math.max(.055,(i.type==='tulip'?.249:i.type==='jasmine'?.239:.211)-i.cut-i.depth),weight=i.id===dragged?.10:.58,delta=n.clone().multiplyScalar((radius-dist)*sign*weight*(1-Math.exp(-dt*7))/height);delta.y=0;
    const axis=new T.Vector3(0,1,0).applyQuaternion(quaternion(i)).add(delta).normalize(),euler=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis),'YXZ');i.tiltX=euler.x;i.tiltZ=euler.z;fitSupport(i,this.getRig(i.type));
   }
  }
  for(const item of items){const g=goals.get(item),k=1-Math.exp(-dt*9);item.bend[0]+=(clamp(g[0],-.008,.008)-item.bend[0])*k;item.bend[1]+=(clamp(g[1],-.008,.008)-item.bend[1])*k;this.lastSupportError=Math.max(this.lastSupportError,supportError(item,this.getRig(item.type)));}
 }
}
export function newItem(type,id){return{id,type,...(type==='eucalyptus'?{variant:'silver',form:0}:type==='tulip'?{variant:'pink'}:{}),cut:0,branchCuts:{},removed:[],inserted:false,depth:.045,anchor:[0,0],tiltX:0,tiltZ:0,twist:0,free:[.082,VASE.height+.012,0],bend:[0,0],fields:[],vaseFlex:{}};}
export function serializeItem(i){const {fields,bend,rotationPivot,...x}=i;return JSON.parse(JSON.stringify(x));}
export function shortenStem(item,cut,rig){
 const original=pose(item,rig),oldCut=item.cut,newEnd=sampleRig(rig,cut).applyQuaternion(original.q).add(original.position);item.cut=cut;
 if(item.inserted){item.depth-=cut-oldCut;if(item.depth<=.001){item.inserted=false;item.free=newEnd.toArray();}else fitSupport(item,rig);}
 else item.free=newEnd.toArray();
}
