import * as T from 'three';import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';import {sunflowerShell} from './sunflower-v50.mjs';import {chamomileTube as tube} from './chamomile-v55.mjs';import {sampleRig} from './physics.mjs';import {hydrangeaMaterial} from './hydrangea-surface-v66.mjs';import layout from './hydrangea-layout-v66.json';import ambient from './hydrangea-ambient-v66.json';
const Y=new T.Vector3(0,1,0),sm=T.MathUtils.smoothstep;
export const HYDRANGEA_SPEC={species:'Hydrangea macrophylla — mophead cut-flower study',florets:152,outerFlorets:84,innerFlorets:68,sepalsPerFloret:4,branches:5,leaves:4,intention:'相聚'};
export const hydrangeaRand=k=>{const v=Math.sin(k*127.13+19.7)*43758.5453;return v-Math.floor(v);};
const rnd=hydrangeaRand,finish=g=>{g.computeBoundingBox();g.computeBoundingSphere();return g;},merge=gs=>{const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());return finish(g);};
function shell(fn,nu,nv,thickness,seed){const g=sunflowerShell(fn,nu,nv,thickness,true);g.setAttribute('sunflowerSeed',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(seed),1));return finish(g);}
function tintStem(g,young=false){const uv=g.attributes.uv,colors=[];for(let i=0;i<uv.count;i++){const v=uv.getY(i),c=new T.Color(young?0x718c65:0x868565).lerp(new T.Color(young?0x819b79:0x6f9866),v*.75);c.multiplyScalar(.95+.10*rnd(i*1.3));colors.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));return g;}
export function initialHydrangeaLayout(){
 const out=[];for(let i=0;i<HYDRANGEA_SPEC.outerFlorets;i++){const c=1-1.60*(i+.5)/HYDRANGEA_SPEC.outerFlorets,a=i*2.3999632297+.13*(rnd(i+8)-.5),s=Math.sqrt(1-c*c),lobe=1+.028*Math.sin(a*5+.8)*s,center=[.045*lobe*s*Math.cos(a),.311+.033*c+.0022*(rnd(i+21)-.5),.044*lobe*s*Math.sin(a)],normal=new T.Vector3(s*Math.cos(a)/.045+13*(rnd(i+12)-.5),c/.033+9.5*(rnd(i+16)-.5),s*Math.sin(a)/.044+13*(rnd(i+19)-.5)).normalize().toArray();for(let j=0;j<3;j++)center[j]+=normal[j]*.0014*Math.sin(i*2.7+.5);out.push({id:i,layer:0,center,normal,spin:rnd(i+40)*Math.PI*2,scale:1,parent:Math.floor(((a%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*5)});}
 for(const p of out){const near=Math.min(...out.filter(q=>q!==p).map(q=>new T.Vector3(...p.center).distanceTo(new T.Vector3(...q.center))));p.radius=near*(.82+.07*(rnd(p.id+61)-.5));}
 const baseInner=HYDRANGEA_SPEC.innerFlorets-4;for(let j=0;j<baseInner;j++){const id=HYDRANGEA_SPEC.outerFlorets+j,c=1-1.84*(j+.5)/baseInner,a=j*2.3999632297+1.17,s=Math.sqrt(1-c*c);out.push({id,layer:1,center:[(.031+.006*rnd(id+311))*s*Math.cos(a),.307+.027*c,(.031+.006*rnd(id+311))*s*Math.sin(a)],normal:new T.Vector3(s*Math.cos(a)/.038,c/.027,s*Math.sin(a)/.037).normalize().toArray(),spin:rnd(id+40)*Math.PI*2,scale:1,radius:.0082+.0007*rnd(id+61),parent:Math.floor(((a%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*5)});}for(let j=0;j<4;j++){const id=HYDRANGEA_SPEC.outerFlorets+baseInner+j,a=j*Math.PI/2+.34;out.push({id,layer:1,center:[.017*Math.cos(a),.3275+.0005*Math.sin(j),.017*Math.sin(a)],normal:new T.Vector3(.16*Math.cos(a),1,.16*Math.sin(a)).normalize().toArray(),spin:rnd(id+40)*Math.PI*2,scale:1,radius:.0077,parent:j});}return out;
}
export function hydrangeaPlacements(){return layout.placements||initialHydrangeaLayout();}
export function hydrangeaSepalPoint(u,v,k,p){
 // Independent ovate laminas, without angular-sector clipping. Decussate basal
 // levels and bounded local contact bends permit genuine front/back overlap.
 const theta=(u-.5)*Math.PI,t=Math.sin(theta),cap=Math.cos(theta),R=p.radius*p.scale,phase=p.id*1.31+k*2.17;
 const a=k*Math.PI/2+.145*Math.sin(k*Math.PI/2+p.id*1.7)+.035*Math.sin(k*2.9+p.id),s=v*(1-.32*(1-cap)*sm(v,.42,1)),L=R*(.83+.20*rnd(p.id*7+k)),r=R*.016+L*s;
 const env=.018+.982*Math.pow(Math.sin(Math.PI*v*.82),.72),edge=Math.pow(Math.abs(t),6),tip=sm(v,.73,1),curl=sm(rnd(p.id*11+k),.32,.94),roll=.24*(rnd(p.id*19+k)-.5)*sm(v,.36,1)*curl;
 const raw=t*R*(.52+.11*rnd(k+p.id*4))*env*(1+.07*t*Math.sin(phase))*(1+.012*Math.sin(v*21+phase)*edge),w=raw*Math.cos(roll),base=(k%2===0?.00064:-.00020)*sm(v,.035,.36);
 const y=base+raw*Math.sin(roll)+R*(.012*Math.sin(Math.PI*v)+(.020+.030*rnd(p.id+k*31))*t*t*Math.sin(Math.PI*v)+(.018+.035*rnd(p.id*3+k))*v*v+.13*curl*edge*Math.sin(Math.PI*v*.90)+.11*(rnd(k+p.id*9)-.5)*tip+.016*Math.sin(v*10+phase)*edge*Math.sin(Math.PI*v))+(p.sepalLift?.[k]||0)*sm(v,.045,.52)+(p.sepalBend?.[k]||0)*sm(v,.24,.90);
 return new T.Vector3(Math.cos(a)*r-Math.sin(a)*w,y,Math.sin(a)*r+Math.cos(a)*w);
}
export function makeHydrangeaFloret(p){
 const gs=[],ranges=[];let offset=0;
 const tone=.46+.17*Math.sin(p.center[0]*36+p.center[2]*29)+.12*Math.sin(p.center[1]*92)+.035*(rnd(p.id+70)-.5);
 for(let k=0;k<4;k++){const nu=p.layer?5:10,nv=p.layer?8:14,g=shell((u,v)=>hydrangeaSepalPoint(u,v,k,p),nu,nv,(u,v)=>.000025+.000042*(1-v)*(1-Math.abs(u*2-1))+.000020*(1-sm(v,.02,.25)),tone+.045*Math.sin(k*1.7+p.id));ranges.push({offset,count:g.attributes.position.count,nu,nv});offset+=g.attributes.position.count;gs.push(g);}
 // A tiny closed five-lobed bud replaces the conspicuous hollow dark star.
 const bud=new T.SphereGeometry(.00032,10,6);bud.scale(1,1.08,1);bud.translate(0,.00026,0);for(const[name,value]of Object.entries({sunflowerSeed:.14,sunflowerSide:1,sunflowerThickness:.00010,sunflowerAmbient:1,sunflowerBackAmbient:1}))bud.setAttribute(name,new T.Float32BufferAttribute(new Float32Array(bud.attributes.position.count).fill(value),1));gs.push(bud);
 const g=merge(gs),q=new T.Quaternion().setFromUnitVectors(Y,new T.Vector3(...p.normal));g.rotateY(p.spin);g.applyQuaternion(q);g.translate(...p.center);g.userData.sepalRanges=ranges;g.userData.closedThinShell=true;return finish(g);
}
function applyVisibility(g,id){const f=ambient.fields[String(id)],[nx,ny]=ambient.grid||[5,7];if(!f||f.front.length!==g.userData.sepalRanges.length)return;for(const [channel,data]of[['sunflowerAmbient',f.front],['sunflowerBackAmbient',f.back]])for(let k=0;k<g.userData.sepalRanges.length;k++){const r=g.userData.sepalRanges[k],uv=g.attributes.uv,a=g.attributes[channel];for(let i=r.offset;i<r.offset+r.count;i++){const x=uv.getX(i)*(nx-1),y=uv.getY(i)*(ny-1),ix=Math.min(nx-2,Math.floor(x)),iy=Math.min(ny-2,Math.floor(y)),fx=x-ix,fy=y-iy,v=data[k],top=v[iy*nx+ix]*(1-fx)+v[iy*nx+ix+1]*fx,bottom=v[(iy+1)*nx+ix]*(1-fx)+v[(iy+1)*nx+ix+1]*fx;a.setX(i,(top*(1-fy)+bottom*fy)/255);}}}
export function makeHydrangea(){
 const rig=Array.from({length:23},(_,k)=>{const t=k/22;return new T.Vector3(.0026*Math.sin(t*2.8),.277*t,.0018*Math.sin(t*3.1));}),meshes=[],leafInfo=new Map(),flowers=[],leaves=[],placements=hydrangeaPlacements();
 const add=(geometry,kind,name,meta={})=>{finish(geometry);const part={geometry,kind,parent:null,source:{kind,name,...(kind==='petal'?{petal:true}:{}),organ:meta.organ||kind},...meta};meshes.push(part);return part;};
 add(tintStem(tube(rig,.00172,70,12,.25)),'stem','Hydrangea main stem');
 for(let k=0;k<4;k++){
  const attachY=k<2?.148:.210,a=.30+(k%2)*Math.PI+(k>=2?Math.PI/2:0),root=sampleRig(rig,attachY),out=new T.Vector3(Math.cos(a),0,Math.sin(a)),start=root.clone().addScaledVector(out,.014),L=k<2?.072:.055,W=k<2?.025:.020,key='hydrangea-leaf:'+k,meta={leafKey:key,attachY},curve=new T.CatmullRomCurve3([start,start.clone().addScaledVector(out,L*.36).add(new T.Vector3(0,.016,0)),start.clone().addScaledVector(out,L*.77).add(new T.Vector3(0,.020,0)),start.clone().addScaledVector(out,L).add(new T.Vector3(0,.011,0))]);leafInfo.set(key,{y:attachY,parent:null,t:0});
  add(tintStem(tube([root,root.clone().lerp(start,.55).add(new T.Vector3(0,.002,0)),start],.00040,16,7,.40),true),'rachis',key+' petiole',meta);
  const roll=[.65,-.45,.50,-.60][k],side=new T.Vector3(-Math.sin(a)*Math.cos(roll),Math.sin(roll),Math.cos(a)*Math.cos(roll)),g=shell((u,v)=>{const t=u*2-1,c=curve.getPoint(v),env=.012+.988*Math.pow(Math.sin(Math.PI*v),.72),tooth=.028*(Math.sin(v*143+.55*Math.sin(v*37+k)+k)+.43*Math.sin(v*227+k*2))*Math.pow(Math.abs(t),6),w=t*W*env*(1+tooth),p=c.clone().addScaledVector(side,w);const rib=Math.pow(Math.sin(v*27-Math.abs(t)*3.3+k*.17),8)*Math.sin(Math.PI*v);p.y+=.00080*(1-t*t)*Math.sin(Math.PI*v)-.0012*t*t*Math.sin(Math.PI*v)+.00062*Math.sin(v*8+k)*Math.pow(Math.abs(t),3)*Math.sin(Math.PI*v)-.00032*rib*Math.abs(t);return p;},14,32,(u,v)=>.00014+.00012*(1-Math.abs(u*2-1))*(1-.4*v),.5);
  add(g,'leaf',key,meta);const mid=curve.getPoints(24).map(p=>p.clone().add(new T.Vector3(0,.00062,0)));add(tintStem(tube(mid,.00020,28,6,.80),true),'vein',key+' midrib',meta);leaves.push({key,center:g.boundingBox.getCenter(new T.Vector3()).toArray()});
 }
 const branches=[];for(let k=0;k<5;k++){
  const attachY=.266+k*.001,a=(k+.5)*Math.PI*2/5,root=sampleRig(rig,attachY),end=new T.Vector3(.017*Math.cos(a),.296+.002*Math.sin(k*1.8),.017*Math.sin(a)),curve=new T.CatmullRomCurve3([root,root.clone().lerp(end,.52).add(new T.Vector3(0,.004,0)),end]),forks=[],gs=[tintStem(tube(curve.getPoints(12),.00066,28,8,.43),true)];
  for(let j=0;j<3;j++){const angle=a+(j-1)*.39,radius=.027+.002*Math.sin(k*2.1+j),tip=new T.Vector3(radius*Math.cos(angle),.306+.003*Math.sin(k*1.7+j*2),radius*Math.sin(angle));forks.push(tip);gs.push(tintStem(tube([end,end.clone().lerp(tip,.52).add(new T.Vector3(0,.001,0)),tip],.00035,16,6,.58),true));}
  add(merge(gs),'rachis','Hydrangea corymb branch '+k,{primary:true,parent:k,attachY});branches.push({end,forks,attachY});
 }
 const nearestFork=(branch,center)=>branch.forks.reduce((best,x)=>x.distanceToSquared(center)<best.distanceToSquared(center)?x:best,branch.forks[0]);
 for(const p of placements.filter(p=>!p.layer)){
  const b=branches[p.parent],key='hydrangea-flower:'+p.id,center=new T.Vector3(...p.center),axis=new T.Vector3(...p.normal),foot=center.clone().addScaledVector(axis,-.00030),meta={leafKey:key,parent:p.parent,attachY:b.attachY,bloomCenter:center.clone()};leafInfo.set(key,{y:b.attachY,parent:p.parent,t:.98});
  const node=nearestFork(b,foot);add(tintStem(tube([node,node.clone().lerp(foot,.60).add(new T.Vector3(0,-.0015,0)),foot],.000235,12,6,.42),true),'rachis',key+' pedicel',meta);
  const g=makeHydrangeaFloret(p);applyVisibility(g,p.id);add(g,'petal',key+' decorative sepals',{...meta,organ:'sepal'});flowers.push({key,center:p.center.slice(),axis:p.normal.slice(),parent:p.parent,attachY:b.attachY,radius:p.radius*p.scale});
 }
 for(let parent=0;parent<5;parent++){
  const b=branches[parent],key='hydrangea-inner:'+parent,meta={leafKey:key,parent,attachY:b.attachY,bloomCenter:new T.Vector3(0,.31,0)},petals=[],pedicels=[],ranges=[];let offset=0;leafInfo.set(key,{y:b.attachY,parent,t:.98});
  for(const p of placements.filter(p=>p.layer&&p.parent===parent)){const center=new T.Vector3(...p.center),axis=new T.Vector3(...p.normal),foot=center.clone().addScaledVector(axis,-.00030),g=makeHydrangeaFloret(p);for(const r of g.userData.sepalRanges)ranges.push({...r,offset:r.offset+offset});offset+=g.attributes.position.count;petals.push(g);const node=nearestFork(b,foot);pedicels.push(tintStem(tube([node,node.clone().lerp(foot,.60).add(new T.Vector3(0,-.0015,0)),foot],.00018,10,5,.42),true));flowers.push({key,center:p.center.slice(),axis:p.normal.slice(),parent,attachY:b.attachY,radius:p.radius*p.scale});}
  const g=merge(petals);g.userData.sepalRanges=ranges;g.userData.closedThinShell=true;applyVisibility(g,HYDRANGEA_SPEC.outerFlorets+parent);add(g,'petal',key+' young sepals',{...meta,organ:'sepal'});add(merge(pedicels),'rachis',key+' pedicels',meta);
 }
 return{type:'hydrangea',rig,height:.355,head:new T.Vector3(0,.315,0),flowerBase:new T.Vector3(0,.286,0),meshes,leafInfo,flowers,leaves,cutLimit:.245,spec:HYDRANGEA_SPEC,material:part=>hydrangeaMaterial(part)};
}
