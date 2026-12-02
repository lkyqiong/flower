import * as T from 'three';
import {callaMaterial} from './calla-surface-v36.mjs';
import {callaGrowth} from './calla-growth-v36.mjs';
import {CALLA_AMBIENT} from './calla-ambient-data-v36.mjs';
import {callaFloret} from './calla-florets-v36.mjs';

export function callaSpathePoint(u,v){
 const spread=T.MathUtils.smoothstep(v,.40,1),theta=(2*Math.PI+.42-.88*spread)*(u-.5)+Math.PI,
 back=(1-Math.cos(theta))*.5,side=Math.sin(theta),tip=Math.exp(-Math.pow((theta-Math.PI+.13)/.29,2)),
 height=.034+.023*Math.pow(back,1.22)+.0045*tip+.0020*Math.sin(theta+.35)+.0007*Math.sin(theta*3+.6),
 rimRadius=.022-.0035*back+.0030*side*side,
 opening=Math.pow(T.MathUtils.smoothstep(v,.10,1),1.40),lip=T.MathUtils.smoothstep(v,.76,1),
 spiral=.00070*(u-.5)*(1-T.MathUtils.smoothstep(v,.55,1)),
 vein=.00048*(callaGrowth(u,v).fold-.24)*T.MathUtils.smoothstep(v,.12,.38)+.000055*Math.sin(theta*17+v*8)*Math.sin(Math.PI*v)*T.MathUtils.smoothstep(v,.20,.50),tipTurn=.0042*tip*T.MathUtils.smoothstep(v,.86,1)**2,
 seamTurn=.00025*(.9*Math.exp(-Math.pow((1-u)/.032,2))-Math.exp(-Math.pow(u/.035,2)))*T.MathUtils.smoothstep(v,.18,.50)*(1-T.MathUtils.smoothstep(v,.84,1)),
 basalRadius=.00110+.00085*T.MathUtils.smoothstep(v,0,.14),radius=basalRadius+(rimRadius-.00195)*opening+spiral+.0025*lip*lip*(.7+.3*side*side)*(1+.18*side)+vein+seamTurn+.00055*Math.sin(theta*2+.8)*lip*lip,
 y=v*height-.0042*(1-T.MathUtils.smoothstep(v,0,.23))-.0042*lip*lip*(1-.8*tip)*(.68+.32*side*side)+.00036*Math.sin(theta*3+.5)*Math.sin(Math.PI*v)-.45*tipTurn,
 x=radius*Math.sin(theta)+.0034*v*v+.55*tipTurn,
 z=radius*Math.cos(theta)-.0032*v*v-tipTurn;
 return new T.Vector3(x,y,z);
}
export function callaSpatheThickness(u,v){u=T.MathUtils.clamp(u,0,1);v=T.MathUtils.clamp(v,0,1);return .000070+.00025*Math.pow(1-v,2.2)+.000025*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);}
function spathe(){
 const nu=112,nv=88,row=nu+1,size=row*(nv+1),centres=[],normals=[],p=[],uv=[],tissue=[],thickness=[],ix=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)centres.push(callaSpathePoint(i/nu,j/nv));
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const du=centres[j*row+Math.min(nu,i+1)].clone().sub(centres[j*row+Math.max(0,i-1)]),dv=centres[Math.min(nv,j+1)*row+i].clone().sub(centres[Math.max(0,j-1)*row+i]);normals.push(du.cross(dv).normalize());
 }
 for(const side of [1,-1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const u=i/nu,v=j/nv,d=callaSpatheThickness(u,v),k=j*row+i; p.push(...centres[k].clone().addScaledVector(normals[k],side*d*.5).toArray());uv.push(u,v);tissue.push(side);thickness.push(d);
 }
 for(let side=0;side<2;side++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=side*size+j*row+i,b=a+1,c=a+row,d=c+1;ix.push(...(side?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
 const rim=[];for(let i=0;i<=nu;i++)rim.push(i);for(let j=1;j<=nv;j++)rim.push(j*row+nu);for(let i=nu-1;i>=0;i--)rim.push(nv*row+i);for(let j=nv-1;j>0;j--)rim.push(j*row);
 for(let k=0;k<rim.length;k++){const a=rim[k],b=rim[(k+1)%rim.length];ix.push(a,a+size,b,b,a+size,b+size);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('callaSide',new T.Float32BufferAttribute(tissue,1));g.setAttribute('callaThickness',new T.Float32BufferAttribute(thickness,1));g.setIndex(ix);g.computeVertexNormals();
 // At the anatomical attachment the exposed bract and peduncle share a
 // smooth radial shading field; the rolled rim above remains untouched.
 for(let k=0;k<p.length/3;k++){const v=uv[k*2+1],w=1-T.MathUtils.smoothstep(v,.10,.20);if(!w)continue;const radial=new T.Vector3(p[k*3],0,p[k*3+2]).normalize();radial.y=-.04;radial.normalize().multiplyScalar(tissue[k]);const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,k).lerp(radial,w).normalize();g.attributes.normal.setXYZ(k,...n.toArray());}
 g.userData={nu,nv,closedThinShell:true};return g;
}
function stem(rig){
 const curve=new T.CatmullRomCurve3(rig),g=new T.TubeGeometry(curve,144,1,28,false),p=g.attributes.position,uv=g.attributes.uv;
 for(let k=0;k<p.count;k++){const t=uv.getX(k),c=curve.getPointAt(t),radius=.00172-.00028*t+.00010*Math.sin(t*Math.PI)+.00035*T.MathUtils.smoothstep(t,.94,1)-.00019*T.MathUtils.smoothstep(t,.975,1),v=new T.Vector3().fromBufferAttribute(p,k).sub(c).multiplyScalar(radius).add(c);p.setXYZ(k,...v.toArray());uv.setXY(k,uv.getY(k),t);}
 // Close both cut ends; the existing clipping path supplies new caps after pruning.
 const positions=Array.from(p.array),coords=Array.from(uv.array),ix=Array.from(g.index.array),rings=29;
 for(const [ring,flip]of [[0,false],[144,true]]){const center=curve.getPointAt(ring/144),id=positions.length/3;positions.push(...center.toArray());coords.push(.5,ring/144);for(let k=0;k<28;k++){const a=ring*rings+k,b=a+1;ix.push(...(flip?[id,b,a]:[id,a,b]));}}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(positions,3));out.setAttribute('uv',new T.Float32BufferAttribute(coords,2));out.setIndex(ix);out.computeVertexNormals();
 for(let k=0;k<p.count;k++){const t=coords[k*2+1],w=T.MathUtils.smoothstep(t,.965,.985);if(!w)continue;const radial=new T.Vector3().fromBufferAttribute(out.attributes.position,k).sub(curve.getPointAt(t)).normalize().addScaledVector(curve.getTangentAt(t),-.04).normalize(),n=new T.Vector3().fromBufferAttribute(out.attributes.normal,k).lerp(radial,w).normalize();out.attributes.normal.setXYZ(k,...n.toArray());}
 g.dispose();return out;
}
function spadix(){
 const nu=80,nv=144,p=[],uv=[],ix=[];
 for(let j=0;j<=nv;j++)for(let k=0;k<=nu;k++){
  const u=k/nu,t=j/nv,a=u*Math.PI*2,cap=t>.92?Math.sqrt(Math.max(.00002,1-((t-.92)/.08)**2)):1,
  flower=callaFloret(u,t).dome,
  foot=T.MathUtils.smoothstep(t,0,.055),female=1-T.MathUtils.smoothstep(t,.10,.24),
  r=(.00148+.00008*Math.sin(t*4)+.00017*Math.exp(-Math.pow((t-.12)/.13,2)))*cap*(.65+.35*foot)+(.000020+.000035*female)*flower*Math.sin(Math.PI*t)+.000005*Math.sin(a*73+t*559)*Math.sin(Math.PI*t);
  p.push(r*Math.sin(a)+.0018*t*t,.0008+t*.0367,r*Math.cos(a)+.0015*t*t);uv.push(u,t);
 }
 for(let j=0;j<nv;j++)for(let k=0;k<nu;k++){const a=j*(nu+1)+k,b=a+1,c=a+nu+1,d=c+1;ix.push(a,b,c,b,d,c);}
 for(const [j,flip]of [[0,true],[nv,false]]){const id=p.length/3,t=j/nv;p.push(.0018*t*t,.0008+t*.0367,.0015*t*t);uv.push(.5,t);for(let k=0;k<nu;k++){const a=j*(nu+1)+k,b=a+1;ix.push(...(flip?[id,b,a]:[id,a,b]));}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function makeCalla({ambient=true}={}){
 const rig=Array.from({length:17},(_,k)=>{const t=k/16;return new T.Vector3(.0048*Math.sin(t*2.0)-.0030*t,.238*t,.0028*Math.sin(t*3.2));}),base=rig.at(-1).clone(),axis=rig.at(-1).clone().sub(rig.at(-2)).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis),meshes=[];
 const add=(geometry,kind,name,meta={})=>{geometry.computeBoundingBox();geometry.computeBoundingSphere();const part={geometry,kind,parent:null,source:{kind,name,...(kind==='petal'?{petal:true}:{})},...meta};meshes.push(part);return part;};
 const transform=g=>{g.applyQuaternion(q);g.translate(...base.toArray());return g;};
 add(stem(rig),'stem','Calla smooth flower stalk');
 // Internal connecting tissue. The descending spathe joins the stalk itself;
 // an exposed sphere at this junction would create a false annular cuff.
 const collar=new T.SphereGeometry(.00140,40,26);collar.scale(1,1.9,1);collar.translate(0,.0016,0);add(transform(collar),'corolla','Calla internal receptacle');
 const blade=transform(spathe()),count=blade.attributes.position.count,half=count/2;let ao=new Float32Array(count).fill(1);
 if(ambient&&CALLA_AMBIENT.values){let hash=2166136261;for(const b of new Uint8Array(blade.attributes.position.array.buffer)){hash^=b;hash=Math.imul(hash,16777619);}if((hash>>>0)!==CALLA_AMBIENT.positionHash)throw Error('Calla ambient geometry mismatch');ao=Float32Array.from(CALLA_AMBIENT.values,x=>x/255);if(ao.length!==count)throw Error('Calla ambient vertex count mismatch');}
 blade.setAttribute('callaAmbient',new T.BufferAttribute(ao,1));blade.setAttribute('callaBackAmbient',new T.Float32BufferAttribute(Array.from(ao,(_,k)=>ao[(k+half)%count]),1));
 add(blade,'petal','Calla convolute spathe',{bloomCenter:base.clone().add(new T.Vector3(.002,.027,0).applyQuaternion(q))});
 add(transform(spadix()),'throat','Calla granular spadix');
 return{type:'calla',rig,height:.310,head:base.clone().add(new T.Vector3(.002,.028,0).applyQuaternion(q)),base,axis,meshes,leafInfo:new Map(),material:part=>callaMaterial(part)};
}
