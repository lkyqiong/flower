import{visualWind,windLoads}from './wind-v25.mjs';
/* SI units. Reduced-order compliant blooms + XPBD shoot rods.
 * Contacts spend displacement on local compression modes before stem motion.
 * No restitution; compression relaxes with an overdamped, bounded recovery.
 */
const vec=(x=0,y=0,z=0)=>({x,y,z}),copy=a=>vec(a.x,a.y,a.z),dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const sub=(a,b)=>vec(a.x-b.x,a.y-b.y,a.z-b.z),norm=a=>{const l=Math.hypot(a.x,a.y,a.z)||1;return vec(a.x/l,a.y/l,a.z/l);};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function rotation(from,to){
 const a=norm(from),b=norm(to),v=vec(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x),c=dot(a,b),k=1/Math.max(.001,1+c),{x,y,z}=v;
 return [1-(y*y+z*z)*k,-z+x*y*k,y+x*z*k,z+x*y*k,1-(x*x+z*z)*k,-x+y*z*k,-y+x*z*k,x+y*z*k,1-(x*x+y*y)*k];
}
export const rotate=(r,p)=>vec(r[0]*p.x+r[1]*p.y+r[2]*p.z,r[3]*p.x+r[4]*p.y+r[5]*p.z,r[6]*p.x+r[7]*p.y+r[8]*p.z);
export const inverseRotate=(r,p)=>vec(r[0]*p.x+r[3]*p.y+r[6]*p.z,r[1]*p.x+r[4]*p.y+r[7]*p.z,r[2]*p.x+r[5]*p.y+r[8]*p.z);
export class SoftRoseWorld{
 constructor(restNodes,headCenter,supportPoints){
  this.rest=restNodes.map(copy);this.headRest=copy(headCenter);this.supportPoints=supportPoints;
  this.height=this.rest[8].y;this.time=0;this.wind=0;this.wet=0;this.softness=.65;this.contact=true;this.spacing=.078;this.spacingTarget=.078;this.spacingVelocity=0;this.baseSpeed=0;this.lastContacts=[];this.maxSpeed=0;this.maxStep=0;this.steps=0;this.reset(1);
 }
 reset(count=1){this.time=0;this.spacing=.078;this.spacingTarget=.078;this.spacingVelocity=0;this.plants=Array.from({length:count},(_,id)=>({id,base:vec(),phase:id*2.17,nodes:this.rest.map((r,j)=>({p:copy(r),v:vec(),rest:copy(r),w:j===0?0:1/(j===8?.004:.00055),lambda:vec()})),modes:new Map(),lengthLambda:new Float64Array(8),bendLambda:new Float64Array(7),head:null,rotation:null,fields:[]}));this.arrange(true);this.updateHeads();this.petalWind?.reset(this.plants);this.organContact?.reset(this);}
 arrange(initial=false){for(const f of this.plants){const n=this.plants.length,x=n===1?0:n===2?(f.id-.5)*this.spacing:f.id===2?0:(f.id-.5)*this.spacing,z=n===1?0:n===2?(f.id-.5)*.003:(f.id===2?-2:1)*this.spacing*Math.sqrt(3)/6;const dx=x-f.base.x,dz=z-f.base.z;f.base.x=x;f.base.z=z;for(const node of f.nodes){node.p.x+=dx;node.p.z+=dz;node.rest.x+=dx;node.rest.z+=dz;if(initial)node.v=vec();}}}
 updateHeads(){for(const f of this.plants){const tip=f.nodes[8].p,prev=f.nodes[7].p,r=rotation(sub(this.rest[8],this.rest[7]),sub(tip,prev)),offset=rotate(r,sub(this.headRest,this.rest[8]));f.rotation=r;f.head=vec(tip.x+offset.x,tip.y+offset.y,tip.z+offset.z);}}
 support(f,direction){const strained=this.organContact?.strainedSupport?.(f,direction);if(strained!==undefined)return strained;const n=inverseRotate(f.rotation,direction),p=this.supportPoints;let radius=0;for(let i=0;i<p.length;i+=3)radius=Math.max(radius,p[i]*n.x+p[i+1]*n.y+p[i+2]*n.z);return radius;}
 mode(f,id){if(!f.modes.has(id))f.modes.set(id,{q:0,v:0,active:false});return f.modes.get(id);}
 distance(a,b,length,compliance,lambda,dt){const dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,dz=b.p.z-a.p.z,d=Math.hypot(dx,dy,dz);if(d<1e-10)return lambda;const alpha=compliance/(dt*dt),dl=(-(d-length)-alpha*lambda)/(a.w+b.w+alpha);for(const k of ['x','y','z']){const g=(b.p[k]-a.p[k])/d;a.p[k]-=a.w*dl*g;b.p[k]+=b.w*dl*g;}return lambda+dl;}
 step(dt=1/120){
  this.organContact?.beforeStep(this,dt);
  this.time+=dt;this.steps++;this.maxStep=0;this.lastContacts=[];
  const oldSpacing=this.spacing,omega=3.2,a=omega*omega*(this.spacingTarget-this.spacing)-2*omega*this.spacingVelocity;this.spacingVelocity+=a*dt;this.spacing+=this.spacingVelocity*dt;this.baseSpeed=this.plants.length>1?Math.abs(this.spacing-oldSpacing)/dt:0;this.arrange();
  for(const f of this.plants){if(this.windTuning)f.windVisual=visualWind(this.wind);f.lengthLambda.fill(0);f.bendLambda.fill(0);for(const m of f.modes.values()){m.active=false;const accel=-16*m.q-9*m.v;m.v+=accel*dt;m.q=clamp(m.q+m.v*dt,0,.006);if(m.q===0)m.v=0;}
   for(let j=0;j<9;j++){const node=f.nodes[j];node.before=copy(node.p);node.lambda=vec();if(!j){node.p=copy(node.rest);node.v=vec();continue;}const h=j/8,gust=.70+.20*Math.sin(this.time*.95+f.phase*.2)+.10*Math.sin(this.time*2.13+f.phase);const tuned=this.windTuning?windLoads(this.wind,this.time,f.phase):null,force=.013*(tuned?tuned.x:this.wind*gust)*h*h;
    node.v.x+=force*node.w*dt;node.v.z+=(tuned?.013*tuned.z*h*h:force*.24*Math.sin(this.time*.7+.4))*node.w*dt;node.v.y-=9.81*this.wet*.06*dt;const damping=Math.exp(-7.5*dt);node.v.x*=damping;node.v.y*=damping;node.v.z*=damping;for(const k of ['x','y','z'])node.p[k]+=node.v[k]*dt;
   }
  }
  this.updateHeads();const contacts=[];
  for(let i=0;i<this.plants.length;i++)for(let j=i+1;j<this.plants.length;j++){const a=this.plants[i],b=this.plants[j],n=norm(sub(b.head,a.head)),ra=this.support(a,n),rb=this.support(b,vec(-n.x,-n.y,-n.z));const c={a,b,n,ra,rb,qa:this.mode(a,j),qb:this.mode(b,i),lambda:0},detail=this.organContact?.surfaceContact?.(c);if(detail)Object.assign(c,detail);contacts.push(c);}
  for(let iter=0;iter<8;iter++){
   this.organContact?.constrainStems(this,dt);
   for(const f of this.plants){for(let j=1;j<9;j++){const node=f.nodes[j],stiffness=8+60*(1-j/8)**3,alpha=1/stiffness/(dt*dt);for(const k of ['x','y','z']){const dl=(-(node.p[k]-node.rest[k])-alpha*node.lambda[k])/(node.w+alpha);node.lambda[k]+=dl;node.p[k]+=node.w*dl;}}
    for(let j=0;j<8;j++)f.lengthLambda[j]=this.distance(f.nodes[j],f.nodes[j+1],Math.hypot(this.rest[j+1].x-this.rest[j].x,this.rest[j+1].y-this.rest[j].y,this.rest[j+1].z-this.rest[j].z),1e-8,f.lengthLambda[j],dt);
    for(let j=0;j<7;j++)f.bendLambda[j]=this.distance(f.nodes[j],f.nodes[j+2],Math.hypot(this.rest[j+2].x-this.rest[j].x,this.rest[j+2].y-this.rest[j].y,this.rest[j+2].z-this.rest[j].z),.002,f.bendLambda[j],dt);
   }
   this.updateHeads();if(this.contact)for(const c of contacts){const {a,b,n,qa,qb}=c,delta=sub(b.head,a.head),d=dot(delta,n),ca=c.ca??1,cb=c.cb??1,C=c.narrow?c.gap+dot(c.headA?sub(sub(b.head,c.headB),sub(a.head,c.headA)):sub(sub(b.nodes[8].p,c.originB),sub(a.nodes[8].p,c.originA)),n)+ca*(qa.q-c.qa0)+cb*(qb.q-c.qb0):d-c.ra-c.rb+qa.q+qb.q;if(C>=0&&c.lambda===0)continue;
    const capacity=this.organContact?.bloomCapacity(this.softness)??(.0022+.0038*this.softness),wa=qa.q<capacity?10000:0,wb=qb.q<capacity?10000:0,na=a.nodes[8],nb=b.nodes[8],alpha=.0006/(dt*dt),total=wa*ca*ca+wb*cb*cb+na.w+nb.w+alpha;const dl=Math.max(-c.lambda,(-C-alpha*c.lambda)/total);c.lambda+=dl;
    const qda=Math.min(capacity-qa.q,wa*ca*dl),qdb=Math.min(capacity-qb.q,wb*cb*dl);qa.q=clamp(qa.q+qda,0,capacity);qb.q=clamp(qb.q+qdb,0,capacity);
    const pa=clamp(na.w*dl,-.00008,.00008),pb=clamp(nb.w*dl,-.00008,.00008);for(const k of ['x','y','z']){na.p[k]-=n[k]*pa;nb.p[k]+=n[k]*pb;}if(c.lambda>0){qa.active=qb.active=true;qa.v=qb.v=0;}
   }
  }
  this.updateHeads();this.maxSpeed=this.baseSpeed;
  for(const f of this.plants){for(let j=1;j<9;j++){const n=f.nodes[j];for(const k of ['x','y','z'])n.v[k]=(n.p[k]-n.before[k])/dt;const speed=Math.hypot(n.v.x,n.v.y,n.v.z);if(speed>.12){n.v.x*=.12/speed;n.v.y*=.12/speed;n.v.z*=.12/speed;}this.maxStep=Math.max(this.maxStep,Math.hypot(n.p.x-n.before.x,n.p.y-n.before.y,n.p.z-n.before.z));this.maxSpeed=Math.max(this.maxSpeed,Math.hypot(n.v.x,n.v.y,n.v.z));}f.fields=[];}
  for(const c of contacts){const {a,b,n,qa,qb}=c;if(c.lambda>0){const va=a.nodes[8].v,vb=b.nodes[8].v,vn=dot(sub(vb,va),n);if(vn>0)for(const k of ['x','y','z']){va[k]+=n[k]*vn*.5;vb[k]-=n[k]*vn*.5;}this.lastContacts.push({a:a.id,b:b.id,compressionMm:(qa.q+qb.q)*1000});}
   if(qa.q>1e-7)a.fields.push({normal:inverseRotate(a.rotation,n),depth:qa.q,radius:c.ra,peerId:b.id});if(qb.q>1e-7)b.fields.push({normal:inverseRotate(b.rotation,vec(-n.x,-n.y,-n.z)),depth:qb.q,radius:c.rb,peerId:a.id});
  }
  this.organContact?.tick(this,dt);
  this.petalWind?.step(this,dt,contacts);
 }
 diagnostics(){let maxCompression=0,maxStemError=0,rootError=0,finite=true;for(const f of this.plants){for(const m of f.modes.values())maxCompression=Math.max(maxCompression,m.q);for(let j=0;j<9;j++){const n=f.nodes[j];finite&&=Number.isFinite(n.p.x+n.p.y+n.p.z);if(!j)rootError=Math.max(rootError,Math.hypot(n.p.x-n.rest.x,n.p.y-n.rest.y,n.p.z-n.rest.z));if(j)maxStemError=Math.max(maxStemError,Math.abs(Math.hypot(n.p.x-f.nodes[j-1].p.x,n.p.y-f.nodes[j-1].p.y,n.p.z-f.nodes[j-1].p.z)-Math.hypot(this.rest[j].x-this.rest[j-1].x,this.rest[j].y-this.rest[j-1].y,this.rest[j].z-this.rest[j-1].z)));}}
  return {time:this.time,plants:this.plants.length,spacingMm:this.spacing*1000,targetSpacingMm:this.spacingTarget*1000,maxCompressionMm:maxCompression*1000,maxNodeStepMm:this.maxStep*1000,maxSpeedMmPerSec:this.maxSpeed*1000,maxStemLengthErrorMm:maxStemError*1000,rootErrorMm:rootError*1000,finite,contacts:this.lastContacts};}
}
export function sampleFrame(nodes,t){const j=Math.min(7,Math.floor(clamp(t,0,8))),u=clamp(t-j,0,1),u2=u*u,u3=u2*u,p=nodes[j],q=nodes[j+1],prev=nodes[Math.max(0,j-1)],next=nodes[Math.min(8,j+2)],center=vec(),tangent=vec();for(const k of ['x','y','z']){const m0=j===0?q[k]-p[k]:(q[k]-prev[k])*.5,m1=j===7?q[k]-p[k]:(next[k]-p[k])*.5;center[k]=(2*u3-3*u2+1)*p[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*q[k]+(u3-u2)*m1;tangent[k]=(6*u2-6*u)*p[k]+(3*u2-4*u+1)*m0+(-6*u2+6*u)*q[k]+(3*u2-2*u)*m1;}return {center,tangent:norm(tangent)};}
