import {attachTulipLightField} from './tulip-light-field-v23.mjs';
import * as T from 'three';
import {sampleRig} from './physics.mjs';
import {tulipMaterial} from './tulip-surface-v23.mjs';
import {TULIP_OCCLUSION} from './tulip-occlusion-v23.mjs';

// Two watertight skins with a real, rounded, variable-thickness rim.
function shell(nu,nv,point,reverse=false){
 const positions=[],uv=[],tissue=[],indices=[],row=nu+1,size=row*(nv+1);
 for(const side of [1,-1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu*2-1,v=j/nv,p=point(u,v,side);positions.push(...p);uv.push(i/nu,v);tissue.push(side,(1-u*u)*Math.sin(Math.PI*v));}
 for(let side=0;side<2;side++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=side*size+j*row+i,b=a+1,c=a+row,d=c+1;indices.push(...(side?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
 const rim=[];for(let i=0;i<=nu;i++)rim.push(i);for(let j=1;j<=nv;j++)rim.push(j*row+nu);for(let i=nu-1;i>=0;i--)rim.push(nv*row+i);for(let j=nv-1;j>0;j--)rim.push(j*row);
 for(let k=0;k<rim.length;k++){const a=rim[k],b=rim[(k+1)%rim.length],c=a+size,d=b+size;indices.push(a,c,b,b,c,d);}
 if(reverse)for(let k=0;k<indices.length;k+=3)[indices[k+1],indices[k+2]]=[indices[k+2],indices[k+1]];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('tulipTissue',new T.Float32BufferAttribute(tissue,2));g.setIndex(indices);g.computeVertexNormals();g.userData={nu,nv};return g;
}
function tube(points,radius,taper=.10,nodes=[],radial=16){const curve=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(curve,96,radius,radial,false),p=g.attributes.position,uv=g.attributes.uv;for(let k=0;k<p.count;k++){const t=uv.getX(k),c=curve.getPointAt(t),collar=nodes.reduce((s,y)=>s+.045*Math.exp(-(((c.y-y)/.0018)**2)),0),v=new T.Vector3().fromBufferAttribute(p,k).sub(c).multiplyScalar(1-taper*t+collar).add(c);p.setXYZ(k,...v);uv.setXY(k,uv.getY(k),t);}g.computeVertexNormals();return g;}
// Continue the stem's own rings into the buried flower base. There is no
// separate external collar or exposed end rim between stem and perianth.
const TULIP_NECK_PROFILE=[[0,.00150],[.00025,.00148],[.0005,.00140],[.00075,.00124],[.001,.00098],[.0012,.00063],[.00135,.00024],[.0014,.00002]];
function tulipNeckRadius(h){for(let k=1;k<TULIP_NECK_PROFILE.length;k++){const a=TULIP_NECK_PROFILE[k-1],b=TULIP_NECK_PROFILE[k];if(h<=b[0])return T.MathUtils.lerp(a[1],b[1],T.MathUtils.clamp((h-a[0])/(b[0]-a[0]),0,1));}return .00005;}
function continueTulipNeck(g,rig,base,axis){
 const p=g.attributes.position,uv=g.attributes.uv,oldNormal=g.attributes.normal.array.slice(),positions=Array.from(p.array),uvs=Array.from(uv.array),indices=Array.from(g.index.array),neck=[],heights=[],curve=new T.CatmullRomCurve3(rig),row=65,last=96*row,directions=[];
 const neckValue=h=>T.MathUtils.smoothstep(h,-.0015,.0015);
 for(let k=0;k<p.count;k++){
  const c=curve.getPointAt(uv.getY(k)),h=c.clone().sub(base).dot(axis),r=new T.Vector3().fromBufferAttribute(p,k).sub(c),extra=.00014*Math.pow(T.MathUtils.smoothstep(h,-.0065,0),2);
  const q=c.clone().add(r.clone().multiplyScalar(1+extra/r.length()));positions[k*3]=q.x;positions[k*3+1]=q.y;positions[k*3+2]=q.z;neck.push(neckValue(h));heights.push(h);
  if(k>=last)directions.push(r.addScaledVector(axis,-r.dot(axis)).normalize());
 }
 const profile=TULIP_NECK_PROFILE.slice(1);
 for(let j=0;j<profile.length;j++){
  const[h,r]=profile[j],c=base.clone().addScaledVector(axis,h),start=positions.length/3,prior=start-row;
  for(let a=0;a<row;a++){const q=c.clone().addScaledVector(directions[a],r);positions.push(...q);uvs.push(a/64,1+h/.224);neck.push(neckValue(h));}
  for(let a=0;a<64;a++){const x=prior+a,y=x+1,z=start+a,w=z+1;indices.push(x,z,y,z,w,y);}
 }
 const top=positions.length/3-row,pole=positions.length/3,cap=base.clone().addScaledVector(axis,.00142);positions.push(...cap);uvs.push(.5,1+.00142/.224);neck.push(1);for(let a=0;a<64;a++)indices.push(pole,top+a+1,top+a);
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(positions,3));out.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));out.setAttribute('tulipNeck',new T.Float32BufferAttribute(neck,1));out.setIndex(indices);out.computeVertexNormals();
 const n=out.attributes.normal;for(let k=0;k<p.count;k++)if(heights[k]<=-.0065)n.setXYZ(k,oldNormal[k*3],oldNormal[k*3+1],oldNormal[k*3+2]);
 for(let j=0;j<97+profile.length;j++){const a=j*row,b=a+64;if(j<97&&heights[a]<=-.0065)continue;const q=new T.Vector3().fromBufferAttribute(n,a).add(new T.Vector3().fromBufferAttribute(n,b)).normalize();n.setXYZ(a,...q);n.setXYZ(b,...q);}
 out.userData={neckStartY:base.y-.0065,originalVertices:p.count,ringVertices:row,buriedTopMm:1.42};g.dispose();return out;
}
function attachOcclusion(g,name,enabled){const data=enabled&&TULIP_OCCLUSION[name],uv=g.attributes.uv,a=new Float32Array(uv.count).fill(1);if(data){let hash=2166136261;const p=g.attributes.position.array;for(const byte of new Uint8Array(p.buffer,p.byteOffset,p.byteLength)){hash^=byte;hash=Math.imul(hash,16777619);}if(data.nu!==g.userData.nu||data.nv!==g.userData.nv||data.values.length!==a.length||(hash>>>0)!==data.positionHash)throw Error('Tulip occlusion mesh mismatch');for(let k=0;k<a.length;k++)a[k]=data.values[k]/255;}g.setAttribute('tulipAmbient',new T.BufferAttribute(a,1));}
export function makeTulip({occlusion=true,lighting=true}={}){
 const rig=Array.from({length:13},(_,k)=>{const t=k/12;return new T.Vector3(.009*t*t-.003*Math.sin(t*Math.PI),.224*t,.0025*Math.sin(t*Math.PI*.85));}),base=rig.at(-1),headQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),base.clone().sub(rig.at(-2)).normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.3971975512)),meshes=[{geometry:tube(rig,.00160,.15,[.037,.088,.135],64),kind:'stem',source:{kind:'stem',name:'Tulip stem'}}],leafInfo=new Map();
 meshes[0].geometry=continueTulipNeck(meshes[0].geometry,rig,base,new T.Vector3(0,1,0).applyQuaternion(headQ));
 const stemCurve=new T.CatmullRomCurve3(rig),stemProfiles=new Map();
 function stemAtY(y){if(stemProfiles.has(y))return stemProfiles.get(y);let lo=0,hi=1;for(let k=0;k<18;k++){const m=(lo+hi)/2;if(stemCurve.getPointAt(m).y<y)lo=m;else hi=m;}const t=(lo+hi)/2,c=stemCurve.getPointAt(t),collar=[.037,.088,.135].reduce((s,q)=>s+.045*Math.exp(-(((c.y-q)/.0018)**2)),0),result={c,r:.00160*(1-.15*t+collar)};stemProfiles.set(y,result);return result;}
 // Coherent growth warp changes the whole cup smoothly, preserving layer order.
 function grownPoint(x,y,z){const a=Math.atan2(x,z),t=T.MathUtils.clamp(y/.050,0,1),w=Math.sin(Math.PI*t),free=T.MathUtils.smoothstep(t,.28,.80),scale=1+.065*Math.sin(a*2+.9)*(.35*w+.65*free)+.026*Math.cos(a*5+t*3.4)*(.55*w+.45*free);return[x*scale+.0011*w*w,y+(.00055*Math.sin(a*2+1.2)+.00080*Math.sin(a*3+.3))*T.MathUtils.smoothstep(t,.12,.86),z*scale+.00065*w*Math.sin(t*4)];}
 // Round shoulders and shallow central notches, rather than six pointed cutouts.
 const petalSpecs=[{a:.17,h:.0445,w:.85,roll:.00035,skew:-.040,phase:.2,notch:.00040},{a:2.32,h:.0438,w:.88,roll:.00055,skew:.055,phase:2.5,notch:.00064},{a:4.35,h:.0454,w:.86,roll:.00040,skew:-.025,phase:4.8,notch:.00032},{a:1.24,h:.0470,w:.65,roll:.00025,skew:.044,phase:1.4,notch:.00066},{a:3.35,h:.0456,w:.69,roll:.00045,skew:-.052,phase:3.1,notch:.00044},{a:5.40,h:.0462,w:.63,roll:.00015,skew:.034,phase:5.5,notch:.00052}];
 for(let k=0;k<6;k++){const s=petalSpecs[k],inner=k>=3,g=shell(64,88,(u,v,side)=>{
  const shoulder=(inner?.090:.110)*(1+.10*Math.sin(s.phase)),edge=Math.abs(u),tipNotch=s.notch*Math.exp(-((u/.19)**2))*Math.pow(v,14),y=s.h*(v-shoulder*u*u*Math.pow(v,5)+s.skew*u*Math.pow(v,6))-tipNotch+(.00068*Math.sin(u*4.8+s.phase)+.00026*Math.sin(u*10.7-s.phase*.7)+.00008*Math.sin(u*23+s.phase*1.7))*Math.pow(v,10),yv=Math.max(0,y/.050);
  const bladeWidth=(.22+(s.w-.22)*Math.pow(Math.sin(Math.PI*(.12+.60*v)),.72))*(1+.018*u*Math.sin(s.phase)),width=T.MathUtils.lerp(.78,bladeWidth,T.MathUtils.smoothstep(v,0,.16)),theta=s.a+u*width+.010*Math.sin(v*4+s.phase)*Math.sin(Math.PI*v);
  const shared=(.00145+.0235*Math.pow(Math.max(.000001,Math.sin(Math.min(1,yv)*Math.PI*.65)),.82)-.0040*Math.pow(yv,4))*(1+.012*Math.sin(theta*3+.7)+.010*Math.cos(theta*2+yv*7));
  const emerged=T.MathUtils.smoothstep(v,0,.10),roll=s.roll*T.MathUtils.smoothstep(v,.68,1),rib=.000016*Math.cos(u*14+.7*Math.sin(v*4+s.phase))*Math.sin(Math.PI*v),margin=.00014*Math.sin(v*10+s.phase)*Math.pow(edge,8)*Math.sin(Math.PI*v),thickness=.000028+.000067*(1-edge*edge)*Math.pow(1-v,.8),softCrease=(.000075*Math.sin(u*8+v*5+s.phase)+.000035*Math.sin(u*19-v*9+s.phase))*Math.sin(Math.PI*v)*(1-.5*edge),rimTurn=.00024*Math.sin(u*2+s.phase)*Math.pow(edge,6)*T.MathUtils.smoothstep(v,.72,1),r=shared+softCrease+rimTurn+(inner?-.00042-.00068*emerged+.00095*T.MathUtils.smoothstep(v,.40,.90):.00030*emerged)+.00065*(1-u*u)*Math.sin(Math.PI*v)+roll+rib+margin+side*thickness;
  // Continuous growth coordinates keep the overlapping skins in layer order.
  // A curved strip turns its tangent near the lip, with non-periodic-looking
  // broad folds, smaller folds and different truncation heights on each tepal.
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),turnIn=Math.exp(-((wrap(theta-4.55)/.50)**2)),turnOut=Math.exp(-((wrap(theta-1.10)/.56)**2)),turnOutB=Math.exp(-((wrap(theta-3.13)/.60)**2)),turnOutC=Math.exp(-((wrap(theta-5.24)/.57)**2));
  const lipStart=.0362+.0010*Math.sin(theta*2+.9)-.00035*turnIn,length=.012,q=Math.max(0,(y-lipStart)/length),curlAngle=1.45+.35*Math.sin(theta*2+.7)+.10*Math.sin(theta*5-1.1)+.25*turnIn-2.0*turnOut-2.30*turnOutB-1.70*turnOutC,phi=curlAngle*q;
  const sinc=Math.abs(phi)<.0001?1-phi*phi/6:Math.sin(phi)/phi,cosc=Math.abs(phi)<.0001?phi/2-phi*phi*phi/24:(1-Math.cos(phi))/phi;
  const lipR=-length*q*cosc,lipY=length*q*(sinc-1);
  const free=T.MathUtils.smoothstep(y,.031,.046),wave=.00028*Math.sin(theta*7+1.4)+.00009*Math.sin(theta*13-.8)+.00004*Math.sin(theta*29+.4);
  const basalRadius=shared*(.88+.12*T.MathUtils.smoothstep(y,0,.0030)),layer=r-shared,rr=basalRadius+lipR+layer*Math.cos(phi),yy=y+lipY+layer*Math.sin(phi)+wave*free*free-(.00105+.00012*Math.sin(s.phase))*Math.pow(1-T.MathUtils.smoothstep(y,0,.003),2);
  return grownPoint(rr*Math.sin(theta),yy,rr*Math.cos(theta));
 });g.applyQuaternion(headQ);g.translate(...base.toArray());const name=`Tulip ${inner?'inner':'outer'} tepal ${k%3}`;attachOcclusion(g,name,occlusion);attachTulipLightField(g,name,lighting);meshes.push({geometry:g,kind:'petal',attachY:.224,source:{kind:'petal',petal:true,name,surfaceVariant:k}});}
 const specs=[{y:.037,a:3.22,length:.125,reach:.094,width:.0200,twist:.48,phase:.7},{y:.088,a:-.12,length:.108,reach:.072,width:.0170,twist:-.52,phase:2.8},{y:.135,a:1.82,length:.082,reach:.026,width:.0095,twist:.32,phase:4.4}];
 specs.forEach((s,k)=>{
  const root=sampleRig(rig,s.y),key='tulip-leaf:'+k,radial=new T.Vector3(Math.cos(s.a),0,Math.sin(s.a)),cross=new T.Vector3(-Math.sin(s.a),0,Math.cos(s.a));
  // A clasping sheath replaces the previous cylindrical leaf stalk.
  const sheath=shell(40,16,(u,v,side)=>{const profile=stemAtY(s.y+.009*v),angle=s.a+u*(1.08-.25*v),r=T.MathUtils.lerp(profile.r+.00008,.00245,T.MathUtils.smoothstep(v,0,1))+side*T.MathUtils.lerp(.000020,.000055,v);return[profile.c.x+r*Math.cos(angle),profile.c.y,profile.c.z+r*Math.sin(angle)];},true),collarTop=stemAtY(s.y+.009).c,bladeRoot=collarTop.clone().addScaledVector(radial,.00245);
  const centreline=new T.CatmullRomCurve3([[0,0],[.05,.26],[.23,.62],[.62,.88],[.86,k===2?1.00:.87],[1,k===2?1.10:.75]].map(([x,y],j)=>bladeRoot.clone().addScaledVector(radial,s.reach*x).addScaledVector(cross,.003*Math.sin(j*.9+s.phase)*x).add(new T.Vector3(0,s.length*y,0))));
  const baseNormal=centreline.getTangent(0).cross(cross).normalize(),baseCross=baseNormal.clone().cross(centreline.getTangent(0)).normalize();
  const blade=shell(40,96,(u,v,side)=>{const tangent=centreline.getTangent(v).normalize(),R=tangent.clone().cross(cross).normalize(),C=R.clone().cross(tangent).normalize(),turn=s.twist*Math.sin(v*Math.PI*.85)+.10*Math.sin(v*5+s.phase)*Math.sin(Math.PI*v);R.applyAxisAngle(tangent,turn);C.applyAxisAngle(tangent,turn);const width=Math.max(.000035,s.width*Math.pow(Math.sin(Math.PI*(.035+.965*v)),.83)*(1+.035*u*Math.sin(s.phase+v*3))),point=centreline.getPoint(v).addScaledVector(C,u*width),cupping=.0048*(u*u-.16)*Math.sin(Math.PI*v)+.0008*u*Math.sin(v*4+s.phase)*Math.sin(Math.PI*v),midrib=-.00022*Math.exp(-((u/.12)**2))*Math.sin(Math.PI*v),edgeCurl=.0017*(.7+.3*Math.sin(v*8+s.phase))*Math.pow(Math.abs(u),6)*Math.sin(Math.PI*v);point.addScaledVector(R,cupping+midrib+edgeCurl+side*(.000040+.000095*(1-u*u)*Math.sin(Math.PI*v)));const join=1-T.MathUtils.smoothstep(v,0,.12),baseWidth=s.width*Math.pow(Math.sin(Math.PI*.035),.83)*(1+.035*u*Math.sin(s.phase)),angle=u*.83,desiredRoot=collarTop.clone().addScaledVector(radial,(.00245+side*.000055)*Math.cos(angle)).addScaledVector(cross,(.00245+side*.000055)*Math.sin(angle)),oldRoot=bladeRoot.clone().addScaledVector(baseCross,u*baseWidth).addScaledVector(baseNormal,side*.000040);point.addScaledVector(desiredRoot.sub(oldRoot),join);return point.toArray();},true);
  // Continuous shading at the shared sheath/blade boundary, without inflating the tissue.
  for(let side=0;side<2;side++)for(let x=0;x<=40;x++){const a=side*41*97+x,b=side*41*17+16*41+x,n=new T.Vector3().fromBufferAttribute(blade.attributes.normal,a).add(new T.Vector3().fromBufferAttribute(sheath.attributes.normal,b)).normalize();blade.attributes.normal.setXYZ(a,n.x,n.y,n.z);sheath.attributes.normal.setXYZ(b,n.x,n.y,n.z);}
  const meta={leafKey:key,parent:null,attachY:s.y};attachOcclusion(blade,key,occlusion);meshes.push({geometry:sheath,kind:'rachis',...meta,source:{kind:'rachis',name:key+' clasping sheath',surfaceVariant:k}},{geometry:blade,kind:'leaf',...meta,source:{kind:'leaf',name:key,surfaceVariant:k}});leafInfo.set(key,{y:s.y,parent:null,t:0});
 });
 function headPart(g,kind,name){g.applyQuaternion(headQ);g.translate(...base.toArray());meshes.push({geometry:g,kind,attachY:.224,source:{name}});}
 // The receptacle is now the stem's continuous upper surface, buried by tepals.
 const ovary=new T.LatheGeometry([new T.Vector2(.00002,.0018),new T.Vector2(.0010,.0018),new T.Vector2(.00166,.004),new T.Vector2(.00182,.009),new T.Vector2(.00165,.014),new T.Vector2(.00136,.0176),new T.Vector2(.00002,.0178)],64,0,Math.PI*2),op=ovary.attributes.position;
 for(let j=0;j<op.count;j++){const x=op.getX(j),z=op.getZ(j),a=Math.atan2(z,x),f=1+.085*Math.cos(a*3+.2);op.setXYZ(j,x*f,op.getY(j),z*f);}ovary.computeVertexNormals();headPart(ovary,'centre','Tulip three-carpel ovary');
 for(let k=0;k<6;k++){
  const phase=k*2.399963,a=k*Math.PI/3+.22+.038*Math.sin(phase),p=new T.Vector3(Math.sin(a)*.00235,.0022,Math.cos(a)*.00235),tip=new T.Vector3(Math.sin(a)*(.0049+.00035*Math.sin(phase)),.0126+.0011*Math.sin(phase+.7),Math.cos(a)*(.0049+.00035*Math.sin(phase))),filament=tube([p,p.clone().lerp(tip,.55).add(new T.Vector3(.0002*Math.sin(phase),.0003,0)),tip],.00027,.20),colours=[];
  for(let j=0;j<filament.attributes.position.count;j++){const t=filament.attributes.uv.getY(j),f=T.MathUtils.smoothstep(t,.48,.94);colours.push(...new T.Color().setRGB(.63,.65,.33).lerp(new T.Color().setRGB(.37,.22,.30),f).toArray());}filament.setAttribute('color',new T.Float32BufferAttribute(colours,3));headPart(filament,'filament','Tulip filament '+k);
  const anther=new T.SphereGeometry(1,48,44),pa=anther.attributes.position,length=.00355*(1+.09*Math.sin(phase+1.4));
  for(let j=0;j<pa.count;j++){const x=pa.getX(j),y=pa.getY(j),z=pa.getZ(j),theta=Math.atan2(z,x),lobes=1+.095*Math.cos(theta*4+.12),slit=1-.52*Math.exp(-((x/.28)**2)),taper=1+.09*y+.035*Math.sin(y*5+phase);pa.setXYZ(j,x*.00091*lobes*taper,(y+1)*length,z*.00060*lobes*slit*taper);}anther.computeVertexNormals();anther.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.sin(a)*(.36+.11*Math.sin(phase)),.91,Math.cos(a)*(.36+.11*Math.sin(phase))).normalize()));anther.translate(...tip.toArray());headPart(anther,'anther','Tulip anther '+k);
 }
 // A continuous, sessile three-lobed crown; no bead-like separate spheres or long style.
 const stigma=new T.SphereGeometry(1,72,40),sp=stigma.attributes.position;
 for(let j=0;j<sp.count;j++){const x=sp.getX(j),y=sp.getY(j),z=sp.getZ(j),r=Math.hypot(x,z),a=Math.atan2(z,x),lobes=1+.20*Math.cos(a*3+.2),edgeFold=.00016*Math.cos(a*3+.2)*Math.pow(r,4)+.000010*Math.sin(a*11)*Math.pow(r,12);sp.setXYZ(j,x*.00212*lobes,.01815+y*.00042+edgeFold-.00013*(1-r*r),z*.00212*lobes);}for(let j=0;j<sp.count;j++)stigma.attributes.uv.setXY(j,.5+sp.getX(j)/.0058,.5+sp.getZ(j)/.0058);stigma.computeVertexNormals();headPart(stigma,'stigma','Tulip sessile three-lobed stigma');
 for(const part of meshes){part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();}
 return{type:'tulip',rig,head:new T.Vector3(0,.025,0).applyQuaternion(headQ).add(base),height:.278,meshes,leafInfo,material:(part,id,item)=>tulipMaterial(part,item?.variant||'pink')};
}
