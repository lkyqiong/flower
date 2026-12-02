import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {makeSunflowerDisc48} from './sunflower-florets-v48.mjs';
import {sunflowerMaterial} from './sunflower-surface-v50.mjs';
import {sunflowerHeadRadius,sunflowerRearY,sunflowerHeadBody} from './sunflower-head-v48.mjs';
import {SUNFLOWER_BRACT_OFFSETS,SUNFLOWER_BRACT_WIDTHS} from './sunflower-bract-layout-v48.mjs';
import {SUNFLOWER_RAY_AMBIENT,SUNFLOWER_BRACT_AMBIENT} from './sunflower-ambient-v48.mjs';
import {sunflowerRoundCanopy} from './sunflower-canopy-v48.mjs';
import {SUNFLOWER_RAY_OFFSETS,SUNFLOWER_RAY_WIDTHS} from './sunflower-layout-v48.mjs';
const sm=T.MathUtils.smoothstep,rand=n=>{const x=Math.sin(n*127.13+4.7)*43758.5453;return x-Math.floor(x);};
const Y=new T.Vector3(0,1,0);
const sunflowerStemRadius=t=>.00265-.0006*t+.0013*sm(t,.92,1);
// All dimensions are metres. A cut-flower study, not an exact cultivar scan.
export const SUNFLOWER_SPEC={rays:42,discFlorets:1020,bracts:30,discRadius:.022,stemRadius:.00265};
function finish(g){if(!g.userData.authoredLaminaNormals)g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
export function sunflowerShell(fn,nu,nv,thickness,authoredNormals=false){
 const row=nu+1,size=row*(nv+1),centres=[],normals=[],p=[],uv=[],side=[],thick=[],ao=[],ix=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)centres.push(fn(i/nu,j/nv));
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const du=centres[j*row+Math.min(nu,i+1)].clone().sub(centres[j*row+Math.max(0,i-1)]),dv=centres[Math.min(nv,j+1)*row+i].clone().sub(centres[Math.max(0,j-1)*row+i]);normals.push(du.cross(dv).normalize());}
 for(const s of [1,-1])for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,k=j*row+i,d=thickness(u,v);p.push(...centres[k].clone().addScaledVector(normals[k],s*d*.5).toArray());uv.push(u,v);side.push(s);thick.push(d);ao.push(.84+.16*sm(v,0,.30));}
 for(let s=0;s<2;s++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=s*size+j*row+i,b=a+1,c=a+row,d=c+1;ix.push(...(s?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
 const surfaceCount=p.length/3;const rim=[];for(let i=0;i<=nu;i++)rim.push(i);for(let j=1;j<=nv;j++)rim.push(j*row+nu);for(let i=nu-1;i>=0;i--)rim.push(nv*row+i);for(let j=nv-1;j>0;j--)rim.push(j*row);
 const duplicate=id=>{const n=p.length/3;p.push(...p.slice(id*3,id*3+3));uv.push(...uv.slice(id*2,id*2+2));side.push(side[id]);thick.push(thick[id]);ao.push(ao[id]);return n;};
 for(let k=0;k<rim.length;k++){const x=rim[k],y=rim[(k+1)%rim.length],a=authoredNormals?duplicate(x):x,b=authoredNormals?duplicate(y):y,c=authoredNormals?duplicate(x+size):x+size,d=authoredNormals?duplicate(y+size):y+size;ix.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('sunflowerSide',new T.Float32BufferAttribute(side,1));g.setAttribute('sunflowerThickness',new T.Float32BufferAttribute(thick,1));g.setAttribute('sunflowerAmbient',new T.Float32BufferAttribute(ao,1));g.setAttribute('sunflowerBackAmbient',new T.Float32BufferAttribute(ao,1));g.setIndex(ix);g.userData={nu,nv,closedThinShell:true};g.computeVertexNormals();
 if(authoredNormals){const n=g.attributes.normal;for(let k=0;k<surfaceCount;k++){const v=normals[k%size].clone().multiplyScalar(k<size?1:-1);n.setXYZ(k,v.x,v.y,v.z);}g.userData.authoredLaminaNormals=true;g.userData.laminaSurfaceVertices=surfaceCount;}
 return finish(g);
}
function tube(points,radius,segments=42,sides=12){
 const curve=new T.CatmullRomCurve3(points),g=new T.TubeGeometry(curve,segments,1,sides,false),p=g.attributes.position,uv=g.attributes.uv;
 for(let k=0;k<p.count;k++){const t=uv.getX(k),c=curve.getPointAt(t),v=new T.Vector3().fromBufferAttribute(p,k).sub(c).multiplyScalar(radius(t)).add(c);p.setXYZ(k,...v.toArray());uv.setXY(k,uv.getY(k),t);}
 const pos=Array.from(p.array),coords=Array.from(uv.array),ix=Array.from(g.index.array);
 for(const [j,flip]of [[0,false],[segments,true]]){const id=pos.length/3;pos.push(...curve.getPointAt(j/segments).toArray());coords.push(.5,j/segments);for(let k=0;k<sides;k++){const a=j*(sides+1)+k,b=a+1;ix.push(...(flip?[id,b,a]:[id,a,b]));}}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('uv',new T.Float32BufferAttribute(coords,2));out.setIndex(ix);g.dispose();return finish(out);
}
// A flat lamina with bounded torsion and localized distal reflex, not an inflated ribbon.
export function sunflowerRayPoint(u,v,k,layer=SUNFLOWER_RAY_OFFSETS[k],widthScale=SUNFLOWER_RAY_WIDTHS[k]){
 // A single peripheral population: no shared inner/outer length or arch presets.
 // A low-discrepancy insertion order avoids repeated angular gaps while each blade
 // has independent growth, side sweep, opening and reflex.
 const seed=rand(k+51),a=k*2.3999632297+.037*Math.sin(k*3.7),t=u*2-1,
 spread=rand(k+602),maturity=rand(k+126),opening=.08+.84*maturity,
 L=.0350-.0080*opening+.0080*(rand(k+65)-.5)+.0025*Math.sin(a*3+.6),W=.0055*(.82+.37*rand(k+9))*widthScale,
 envelope=(.018+.982*Math.pow(Math.sin(Math.PI*v),.44+.17*seed))*(1+.12*Math.cos(Math.PI*v))*(1-.23*sm(v,.70,1)),
 edge=sm(Math.abs(t),.52,1),tip=sm(v,.48+.25*rand(k+301),1),
 roll=(seed-.5)*.94*sm(v,.05,.78)+.10*Math.sin(v*4.4+k)*Math.sin(Math.PI*v),
 arch=.0018+.0080*opening*opening,
 reflex=-.0095+.0175*spread,
 curl=.00115*Math.sin(v*5.5+seed*8+t*.85)*edge*edge*(.60+.40*t*Math.sin(k*2.2))*sm(v,.22,.82),
 pleat=(.00023*Math.exp(-Math.pow((t+.31+.12*Math.sin(v*3+k))/.35,2))-.00016*Math.exp(-Math.pow((t-.30+.08*Math.sin(v*5+k))/.32,2)))*Math.sin(Math.PI*v),
 r=sunflowerHeadRadius(a)*(.89+.014*Math.sin(k*2.1))+L*v-(.0011+.0023*Math.abs(reflex)/.011)*tip*tip-.00010*sm(v,.90,1)*(.5+.5*Math.cos(t*3*Math.PI+.20*seed)),
 lateral=t*W*envelope*(1+.16*t*Math.sin(v*4.3+k)+.027*Math.sin(v*14+seed)*edge)*Math.cos(roll)+.0035*(2*rand(k+409)-1)*Math.sin(Math.PI*v)+.0020*(2*rand(k+103)-1)*v*v+.0011*Math.sin(v*3.8+k)*Math.sin(Math.PI*v),
 free=-.0030+(-.005+.016*opening)*v+arch*Math.sin(Math.PI*v)*sm(v,0,.45)+.0018*sm(v,.12,.55)+reflex*tip*tip-.0017*Math.sin(a)*v*v+t*W*envelope*Math.sin(roll)+.00035*t*t*Math.sin(Math.PI*v)+curl+pleat,
 depth=free+layer*(.10+.90*sm(v,.02,.36));
 return sunflowerRoundCanopy(new T.Vector3(Math.cos(a)*r-Math.sin(a)*lateral,depth,Math.sin(a)*r+Math.cos(a)*lateral));
}
export function sunflowerRayThickness(u,v,k=0){const body=1-Math.pow(Math.abs(u*2-1),1.6);return .000019+.000085*(1-sm(v,0,.29))+.000034*body*(1-.32*sm(v,.72,1))*(.92+.14*rand(k+104));}
export function sunflowerRayGeometry(k,layer=SUNFLOWER_RAY_OFFSETS[k],widthScale=SUNFLOWER_RAY_WIDTHS[k]){const g=sunflowerShell((u,v)=>sunflowerRayPoint(u,v,k,layer,widthScale),16,48,(u,v)=>sunflowerRayThickness(u,v,k),true);g.setAttribute('sunflowerSeed',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(rand(k+77)),1));
 const baked=SUNFLOWER_RAY_AMBIENT[k];if(baked){const uv=g.attributes.uv;for(const [name,field]of [['sunflowerAmbient',baked.front],['sunflowerBackAmbient',baked.back]]){const attr=g.attributes[name];for(let i=0;i<attr.count;i++){const x=uv.getX(i)*8,y=uv.getY(i)*24,ix=Math.min(7,Math.floor(x)),iy=Math.min(23,Math.floor(y)),fx=x-ix,fy=y-iy,a=field[iy*9+ix]*(1-fx)+field[iy*9+ix+1]*fx,b=field[(iy+1)*9+ix]*(1-fx)+field[(iy+1)*9+ix+1]*fx;attr.setX(i,(a*(1-fy)+b*fy)/255);}}}return g;}
export function sunflowerBractPoint(u,v,k,row,layer=SUNFLOWER_BRACT_OFFSETS[row][k],widthScale=SUNFLOWER_BRACT_WIDTHS[row][k]){
 const index=(row===0?0:row===1?8:18)+k,birth=(index+.5)/30,seed=rand(101+index*3),a=index*2.3999632297+.15*(seed-.5),t=2*u-1,
 r0=.0040+.0097*birth,L=(.0180-.0070*birth)*(.82+.32*seed)*(seed>.90?1.10:1),r=r0+L*v,
 envelope=.025+.975*Math.pow(Math.sin(Math.PI*v),.65)*(1-.68*sm(v,.48,.96)),w=(.0030+.0009*Math.sqrt(birth))*(.82+.32*rand(index+501))*widthScale,
 tangent=t*w*envelope*(1+.09*t*Math.sin(v*3.4+index))+.0006*Math.sin(v*3.7+index)*Math.sin(Math.PI*v),
 x=Math.cos(a)*r-Math.sin(a)*tangent,z=Math.sin(a)*r+Math.cos(a)*tangent,aa=Math.atan2(z,x),rr=Math.hypot(x,z),
 tip=sm(rr,sunflowerHeadRadius(aa)*.86,sunflowerHeadRadius(aa)*1.28),back=sunflowerRearY(Math.min(rr,sunflowerHeadRadius(aa)*.975),aa),
 depth=back-.00032-.00018*seed-(.0015+.0014*seed)*tip+.00024*t*Math.sin(Math.PI*v)*Math.sin(index*1.3)-.00035*(1-t*t)*Math.sin(Math.PI*v)+layer*(.08+.92*sm(v,.08,.4));
 return new T.Vector3(x,depth,z);
}
export function sunflowerBractGeometry(k,row,layer=SUNFLOWER_BRACT_OFFSETS[row][k],widthScale=SUNFLOWER_BRACT_WIDTHS[row][k]){
 const g=sunflowerShell((u,v)=>sunflowerBractPoint(u,v,k,row,layer,widthScale),10,30,(u,v)=>.000055+.00014*(1-v),true);
 g.setAttribute('sunflowerSeed',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(rand(k+row*29+900)),1));
 const baked=SUNFLOWER_BRACT_AMBIENT[row===0?k:row===1?8+k:18+k];if(baked){const uv=g.attributes.uv;for(const [name,field]of [['sunflowerAmbient',baked.front],['sunflowerBackAmbient',baked.back]]){const attr=g.attributes[name];for(let i=0;i<attr.count;i++){const x=Math.max(0,Math.min(10,Math.round(uv.getX(i)*10))),y=Math.max(0,Math.min(30,Math.round(uv.getY(i)*30)));attr.setX(i,field[y*11+x]/255);}}}return g;
}
export function sunflowerLeafPoint(u,v,k){
 const t=u*2-1,L=[.064,.058,.045][k],w=[.025,.022,.016][k],envelope=.004+.996*Math.pow(Math.sin(Math.PI*v),.78),teeth=(.5+.5*Math.sin(v*(51+k*4)*Math.PI+.35*Math.sin(v*23+k)))**2,
 width=w*envelope*(1-.035*teeth*sm(v,.05,.2)*(1-sm(v,.85,1))),x=t*width*(1+.055*Math.sin(v*5+k)),
 y=.0022*(1-t*t)*Math.sin(Math.PI*v)+.0022*t*t*Math.sin(v*4+k)-.014*v*v+.0003*Math.sin(v*31+Math.abs(t)*3)*Math.sin(Math.PI*v),
 z=L*v-.004*(1-sm(v,0,.22))*(1-t*t);return new T.Vector3(x,y,z);
}
export function makeSunflower(){
 const rig=Array.from({length:21},(_,k)=>{const t=k/20;return new T.Vector3(.004*Math.sin(t*2.4),.264*t,.002*Math.sin(t*3)+.006*sm(t,.86,1));}),axis=new T.Vector3(.06,.30,.952).normalize(),rotation=new T.Quaternion().setFromUnitVectors(Y,axis),head=rig.at(-1).clone().addScaledVector(axis,.004),meshes=[],leafInfo=new Map();
 const add=(geometry,kind,name,meta={})=>{finish(geometry);const part={geometry,kind,parent:null,source:{kind,name,...(kind==='petal'?{petal:true}:{})},...meta};meshes.push(part);return part;};
 const atHead=g=>{g.applyQuaternion(rotation);g.translate(...head.toArray());return g;};
 add(tube(rig,sunflowerStemRadius,112,20),'stem','Sunflower coarse stem');
 const hairParts=[],stemCurve=new T.CatmullRomCurve3(rig);
 for(let k=0;k<540;k++){const t=.04+.94*rand(k+470),a=k*2.399963,r=sunflowerStemRadius(t),root=stemCurve.getPointAt(t).add(new T.Vector3(Math.cos(a)*r,0,Math.sin(a)*r)),dir=new T.Vector3(Math.cos(a),.35+.3*rand(k+902),Math.sin(a)).normalize(),length=.00035+.00035*rand(k+1204),g=new T.ConeGeometry(.000018,length,3,1,false);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,dir));g.translate(...root.clone().addScaledVector(dir,length*.5).toArray());g.deleteAttribute('normal');g.deleteAttribute('uv');hairParts.push(g);}
 for(let row=0;row<3;row++)for(let k=0;k<8+row*2;k++)for(let j=0;j<30;j++){
  const seed=rand(k*37+j+row*100),u=j<22?(j%2?.02:.98):(.15+.7*seed),v=.13+.82*rand(k*53+j*7+row*61),at=sunflowerBractPoint(u,v,k,row),du=sunflowerBractPoint(Math.min(1,u+.002),v,k,row).sub(sunflowerBractPoint(Math.max(0,u-.002),v,k,row)),dv=sunflowerBractPoint(u,Math.min(1,v+.002),k,row).sub(sunflowerBractPoint(u,Math.max(0,v-.002),k,row)),normal=du.cross(dv).normalize().negate(),dir=normal.clone().add(new T.Vector3((seed-.5)*.6,.1,(rand(j+k)-.5)*.6)).normalize(),length=.00018+.00022*seed,g=new T.ConeGeometry(.000008,length,3,1,false);
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,dir));g.translate(...at.addScaledVector(normal,.00009).addScaledVector(dir,length*.5).toArray());atHead(g);g.deleteAttribute('normal');g.deleteAttribute('uv');hairParts.push(g);
 }
 const hairs=mergeGeometries(hairParts);hairParts.forEach(g=>g.dispose());hairs.setAttribute('uv',new T.Float32BufferAttribute(Array.from({length:hairs.attributes.position.count},(_,k)=>[.5,hairs.attributes.position.getY(k)/.264]).flat(),2));add(hairs,'stem','Sunflower stem and ciliate bract trichomes');
 const back=sunflowerHeadBody(true);add(atHead(back),'receptacle','Sunflower domed receptacle');
 const disc=sunflowerHeadBody(false);add(atHead(disc),'disc','Sunflower disc bed');
 add(atHead(makeSunflowerDisc48()),'floret','Sunflower 1020 spiral tubular florets');
 const rayParts=Array.from({length:42},(_,k)=>sunflowerRayGeometry(k)),whorl=mergeGeometries(rayParts);rayParts.forEach(g=>g.dispose());whorl.userData.authoredLaminaNormals=true;add(atHead(whorl),'petal','Sunflower 42 thin ray florets',{bloomCenter:head.clone(),rayCount:42});
 for(let row=0;row<3;row++){const gs=[];for(let k=0;k<8+row*2;k++)gs.push(sunflowerBractGeometry(k,row));const g=mergeGeometries(gs);gs.forEach(x=>x.dispose());g.userData.authoredLaminaNormals=true;add(atHead(g),'calyx',`Sunflower involucral bracts ${row+1}`);}
 const attach=[.080,.139,.199];
 for(let k=0;k<3;k++){
  const theta=[2.65,-.15,2.8][k],out=new T.Vector3(Math.cos(theta),0,Math.sin(theta)),center=new T.CatmullRomCurve3(rig).getPoint(k===0?.303:k===1?.527:.754);center.y=attach[k];
  const end=center.clone().addScaledVector(out,[.024,.022,.016][k]).add(new T.Vector3(0,.008,0)),mid=center.clone().lerp(end,.5).add(new T.Vector3(0,.003,0)),key=`sunflower-leaf:${k}`;
  leafInfo.set(key,{parent:null,t:0,y:attach[k]});add(tube([center,mid,end],t=>.00085*(1-.52*t),32,12),'rachis',`Sunflower petiole ${k+1}`,{leafKey:key,attachY:attach[k]});
  const leaf=sunflowerShell((u,v)=>sunflowerLeafPoint(u,v,k),24,66,(u,v)=>.00015+.00016*(1-(2*u-1)**2)*(1-.4*v));
  const bladeDirection=out.clone().add(new T.Vector3(0,-.58-.09*k,0)).normalize(),bladeNormal=new T.Vector3(.10*Math.sin(k*2),1,.65);bladeNormal.addScaledVector(bladeDirection,-bladeNormal.dot(bladeDirection)).normalize();const width=new T.Vector3().crossVectors(bladeNormal,bladeDirection).normalize(),q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(width,bladeNormal,bladeDirection));leaf.applyQuaternion(q);leaf.translate(...end.toArray());add(leaf,'leaf',key,{leafKey:key,attachY:attach[k]});
 }
 return{type:'sunflower',rig,height:.317,head,axis,meshes,leafInfo,cutLimit:.224,material:part=>sunflowerMaterial(part)};
}
