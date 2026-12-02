import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sunflowerShell} from './sunflower-v50.mjs';
import {sampleRig} from './physics.mjs';
import {chamomileInvolucre as involucreGeometry,chamomileBud,chamomileFoldedBudRays} from './chamomile-calyx-v55.mjs';
import {chamomileDisc as discGeometry} from './chamomile-disc-v55.mjs';
import {chamomileMaterial} from './chamomile-surface-v55.mjs';
const Y=new T.Vector3(0,1,0),sm=T.MathUtils.smoothstep;
const rnd=k=>{const v=Math.sin(k*127.13+19.7)*43758.5453;return v-Math.floor(v);};
export const CHAMOMILE_SPEC={species:'Matricaria chamomilla',heads:6,buds:2,branches:4,rays:[15,14,13,15,12,11],intention:'安宁'};
function finish(g){g.computeBoundingBox();g.computeBoundingSphere();return g;}
function merge(gs){const g=mergeGeometries(gs);for(const a of gs)a.dispose();return finish(g);}
export function chamomileTube(points,radius,segments=28,sides=8,taper=.55){const curve=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(curve,segments,1,sides,false),p=g.attributes.position,uv=g.attributes.uv;
 for(let k=0;k<p.count;k++){const t=uv.getX(k),c=curve.getPointAt(t),a=Math.atan2(p.getZ(k)-c.z,p.getX(k)-c.x),r=radius*(1-taper*t)*(1+.035*Math.cos(5*a+t*4)),q=new T.Vector3().fromBufferAttribute(p,k).sub(c).multiplyScalar(r).add(c);p.setXYZ(k,...q.toArray());uv.setXY(k,uv.getY(k),t);}
 const positions=Array.from(p.array),coords=Array.from(uv.array),ix=Array.from(g.index.array);
 for(const [j,flip]of [[0,false],[segments,true]]){const id=positions.length/3;positions.push(...curve.getPointAt(j/segments).toArray());coords.push(.5,j/segments);for(let k=0;k<sides;k++){const a=j*(sides+1)+k,b=a+1;ix.push(...(flip?[id,b,a]:[id,a,b]));}}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(positions,3));out.setAttribute('uv',new T.Float32BufferAttribute(coords,2));out.setIndex(ix);out.computeVertexNormals();g.dispose();return finish(out);
}
export function chamomileRayPoint(u,v,k,serial=0,scale=1,age=1){const a=k*Math.PI*2/CHAMOMILE_SPEC.rays[serial]+serial*.71+.030*Math.sin(k*2.3+serial),t=Math.sin((u-.5)*Math.PI),seed=rnd(k+serial*31),L=(.0065+.0015*seed)*scale,W=(.00118+.00028*rnd(k+70))*scale,
 // A broad strap ends in a rounded, three-toothed cap. The v=1 boundary
 // remains wide; it is not collapsed into the pointed tip of a leaf.
 envelope=.045+.955*sm(v,0,.42)*(.52+.48*Math.sin(Math.PI*v*.85)),
 cap=.00078*scale*(1-Math.sqrt(Math.max(0,1-t*t)))*sm(v,.72,1),
 notch=.00013*scale*sm(v,.84,1)*Math.exp(-Math.pow((Math.abs(t)-.35)/.13,2)),
 r=.00302*scale+L*v-cap-notch,
 w=t*Math.min(W*envelope,.40*Math.PI*2*r/CHAMOMILE_SPEC.rays[serial])*(1+.055*t*Math.sin(v*3.7+serial))+.00016*scale*Math.sin(v*3+k)*Math.sin(Math.PI*v),
 edge=Math.pow(Math.abs(t),4)*Math.sin(Math.PI*v),
 droop=.00055+.0027*age+.00075*seed,
 // The narrow insertion lies under the disc rim. Release the lamina with
 // zero initial slope, rather than an abrupt upright white root flange.
 depth=scale*(-.00019+.00023*sm(v,0,.23)+.000035*Math.sin(v*6+k)*Math.sin(Math.PI*v)*sm(v,.2,.55)+.00023*Math.sin(Math.PI*v)*sm(v,0,.16)-droop*v*v+.00025*t*Math.sin(k*1.9)*Math.sin(Math.PI*v)*sm(v,0,.22)+.00010*Math.sin(v*5+k)*edge+.000017*Math.cos(t*3*Math.PI+.3)*Math.sin(Math.PI*v)+(.00022*(2*rnd(k+161)-1))*Math.pow(sm(v,.58,1),2));
 return new T.Vector3(Math.cos(a)*r-Math.sin(a)*w,depth,Math.sin(a)*r+Math.cos(a)*w);
}
export function chamomileRayGeometry(k,serial,scale,age){const g=sunflowerShell((u,v)=>chamomileRayPoint(u,v,k,serial,scale,age),12,20,(u,v)=>scale*(.000009+.000020*(1-v)*(1-Math.abs(Math.sin((u-.5)*Math.PI))))+.000014*(1-sm(v,0,.2))*scale,true),n=g.attributes.position.count;
 g.setAttribute('sunflowerSeed',new T.Float32BufferAttribute(new Float32Array(n).fill(rnd(k+serial*39+501)),1));return finish(g);
}
export function makeChamomile(){const rig=Array.from({length:19},(_,k)=>{const t=k/18;return new T.Vector3(.0025*Math.sin(t*3),.245*t,.0017*Math.sin(t*4));}),meshes=[],leafInfo=new Map(),flowers=[],leaves=[],buds=[];
 const add=(geometry,kind,name,meta={})=>{finish(geometry);const p={geometry,kind,parent:null,source:{kind,name,...(kind==='petal'?{petal:true}:{})},...meta};meshes.push(p);return p;};
 add(chamomileTube(rig,.00088,80,16,.57),'stem','Chamomile main stem');
 function foliage(root,direction,serial,attachY,parent=null,t=0,scale=1){const key='chamomile-leaf:'+serial,meta={leafKey:key,attachY,parent},L=.037*scale,dir=direction.clone().normalize(),end=root.clone().addScaledVector(dir,L),curve=new T.CatmullRomCurve3([root,root.clone().lerp(end,.50).add(new T.Vector3(0,.0025*scale,0)),end]);leafInfo.set(key,{y:attachY,parent,t});
  add(chamomileTube(curve.getPoints(12),.00017*scale,24,6,.85),'rachis',key+' rachis',meta);const gs=[],side=new T.Vector3().crossVectors(dir,new T.Vector3(.13,1,.08)).normalize();
  for(let j=0;j<7;j++)for(const sign of[-1,1]){const s=.10+j*.112+sign*(.012+.012*rnd(j+serial*13)),base=curve.getPointAt(s),width=(.0105*(1-s)*(.85+.3*rnd(j+serial*7))+.0015)*scale,tip=base.clone().addScaledVector(side,width*sign).addScaledVector(dir,L*.13).add(new T.Vector3(0,.0013*Math.sin(j+serial),0));
   gs.push(chamomileTube([base,base.clone().lerp(tip,.55).add(new T.Vector3(0,.0006*scale,0)),tip],(.00023+.000025*rnd(j+serial))*scale,8,6,.80));
   for(let q=0;q<(rnd(j+serial*9+sign)> .40?3:2);q++){const at=base.clone().lerp(tip,.24+q*.24+.035*rnd(j+q+serial)),out=at.clone().addScaledVector(dir,(.0028+.0017*rnd(q+j+serial*3))*scale).addScaledVector(side,sign*.0017*scale*(1-s));gs.push(chamomileTube([at,at.clone().lerp(out,.6).add(new T.Vector3(0,.0005*scale,0)),out],(.000155+.00002*rnd(q+j))*scale,5,5,.80));}
  }
  const g=merge(gs);add(g,'leaf',key,meta);leaves.push({key,root:root.toArray(),tip:end.toArray()});
 }
 for(let k=0;k<5;k++){const y=[.064,.102,.141,.174,.211][k],a=.5+k*2.399963;foliage(sampleRig(rig,y),new T.Vector3(Math.cos(a),.33,Math.sin(a)),k,y,null,0,[1,.95,.84,.66,.48][k]);}
 const branches=[{y:.128,a:2.7,reach:.045,rise:.100},{y:.158,a:-.4,reach:.042,rise:.090},{y:.190,a:4.6,reach:.032,rise:.080},{y:.207,a:1.2,reach:.032,rise:.052}],ends=[];
 for(const [parent,b]of branches.entries()){const root=sampleRig(rig,b.y),out=new T.Vector3(Math.cos(b.a),0,Math.sin(b.a)),end=root.clone().addScaledVector(out,b.reach).add(new T.Vector3(0,b.rise,0)),curve=new T.CatmullRomCurve3([root,root.clone().lerp(end,.45).addScaledVector(out,.004),end]);add(chamomileTube(curve.getPoints(12),.00047,36,12,.60),'rachis','Chamomile lateral '+parent,{primary:true,parent,attachY:b.y});foliage(curve.getPointAt(.37),out.clone().add(new T.Vector3(0,.34,0)),5+parent,b.y,parent,.37,.50);ends.push({root:end,parent,attachY:b.y,curve});}
 function flower(endpoint,offset,dir,serial,scale,age){const key='chamomile-flower:'+serial,center=endpoint.root.clone().add(new T.Vector3(...offset)),axis=new T.Vector3(...dir).normalize(),q=new T.Quaternion().setFromUnitVectors(Y,axis),foot=center.clone().addScaledVector(axis,-.00165*scale),meta={leafKey:key,parent:endpoint.parent,attachY:endpoint.attachY,bloomCenter:center.clone()},at=g=>{g.applyQuaternion(q);g.translate(...center.toArray());return g;};leafInfo.set(key,{y:endpoint.attachY,parent:endpoint.parent,t:.98});
  add(chamomileTube([endpoint.root,endpoint.root.clone().lerp(foot,.52).add(new T.Vector3(.0008,0,.0004)),foot],.00026,24,10,.25),'rachis',key+' pedicel',meta);
  const rays=Array.from({length:CHAMOMILE_SPEC.rays[serial]},(_,k)=>chamomileRayGeometry(k,serial,scale,age));add(at(merge(rays)),'petal',key+' rays',{...meta,rayCount:rays.length});
  add(at(discGeometry(scale,serial,age)),'floret',key+' domed disc',meta);add(at(involucreGeometry(scale,serial)),'calyx',key+' involucre',meta);flowers.push({key,center:center.toArray(),axis:axis.toArray(),scale,age,parent:endpoint.parent,attachY:endpoint.attachY});
 }
 flower({root:rig.at(-1).clone(),parent:null,attachY:.245},[.002,.020,.002],[.12,.72,.68],0,1,.72);
 flower(ends[0],[-.003,.013,.002],[-.30,.82,.49],1,.95,1);
 flower(ends[1],[.002,.014,.003],[.38,.72,.58],2,.88,.54);
 flower(ends[2],[.001,.008,-.002],[-.14,.95,-.25],3,1.02,.85);
 flower(ends[3],[.001,.010,.003],[.20,.83,.52],4,.86,.43);
 flower({...ends[0],root:ends[0].curve.getPointAt(.68)},[.015,.033,.023],[-.25,.68,.69],5,.72,.24);
 for(let k=0;k<2;k++){const ep=ends[k+1],root=ep.curve.getPointAt(.56),center=root.clone().add(new T.Vector3(k?-.013:.017,.026,.013)),key='chamomile-bud:'+k,meta={leafKey:key,parent:ep.parent,attachY:ep.attachY},axis=center.clone().sub(root).normalize(),q=new T.Quaternion().setFromUnitVectors(Y,axis);buds.push({center:center.toArray(),axis:axis.toArray(),stage:k?"opening":"closed"});leafInfo.set(key,{y:ep.attachY,parent:ep.parent,t:.80});add(chamomileTube([root,root.clone().lerp(center,.6),center],.00018,22,7,.25),'rachis',key+' pedicel',meta);
  const opening=k?.55:.10,g=chamomileBud(1,k,opening);g.applyQuaternion(q);g.translate(...center.toArray());add(g,'calyx',key+' wrapped bud',meta);if(k){const rays=chamomileFoldedBudRays(1,k);rays.applyQuaternion(q);rays.translate(...center.toArray());add(rays,'petal',key+' folded white tips',meta);}
  if(k){const young=discGeometry(.43,k,.02);young.applyQuaternion(q);young.translate(...center.clone().addScaledVector(axis,k?.00042:.00080).toArray());add(young,'floret',key+' emerging florets',meta);}
 }
 return{type:'chamomile',rig,height:.293,head:new T.Vector3(...flowers[0].center),meshes,leafInfo,flowers,leaves,buds,cutLimit:.190,spec:CHAMOMILE_SPEC,material:part=>chamomileMaterial(part)};
}
