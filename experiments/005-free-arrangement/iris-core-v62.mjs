import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {sunflowerShell} from './sunflower-v50.mjs';
import {chamomileTube} from './chamomile-v55.mjs';
const sm=T.MathUtils.smoothstep,Y=new T.Vector3(0,1,0);
const finish=g=>{g.computeBoundingBox();g.computeBoundingSphere();return g;};
const curve=new T.CatmullRomCurve3([[.00095,.0030,0],[.0030,.0068,0],[.0082,.0135,0],[.0148,.0164,0],[.0230,.0142,0]].map(p=>new T.Vector3(...p)));
const azimuth=k=>.34+k*2*Math.PI/3;
const polar=(r,y,w,a)=>new T.Vector3(Math.cos(a)*r-Math.sin(a)*w,y,Math.sin(a)*r+Math.cos(a)*w);
function shell(fn,nu,nv,thickness,seed){const g=sunflowerShell(fn,nu,nv,thickness,true);g.setAttribute('sunflowerSeed',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(seed),1));return finish(g);}

// A keeled roof over each fall, ending in two small crests. Dimensions are an appearance study.
export function irisStylePoint(u,v,k){
 const theta=(u-.5)*Math.PI,t=Math.sin(theta),cap=Math.cos(theta),s=v*(1-.13*(1-cap)*sm(v,.58,1)),c=curve.getPoint(s),free=sm(v,.12,.75),lip=sm(v,.70,1);
 const halfWidth=(.00048+.00455*sm(v,.08,.70))*(1-.06*sm(v,.90,1))*[1.03,.94,.88][k];
 let w=t*halfWidth,r=c.x-.00175*Math.exp(-Math.pow(t/.31,2))*lip,
     y=c.y+.00064*(1-t*t)*Math.sin(Math.PI*v)+.00165*Math.exp(-Math.pow((Math.abs(t)-.66)/.25,2))*lip;
 w+=.00032*Math.sin(v*3+k*1.7)*Math.sin(Math.PI*v)*free;
 y+=.00013*Math.sin(t*13.1+1.2*Math.sin(t*5+k)+k)*lip+.00010*Math.sin(v*23+k)*Math.pow(Math.abs(t),3)*free;
 const roll=[-.075,.055,-.035][k]*free;y+=w*Math.sin(roll);w*=Math.cos(roll);
 const a=azimuth(k)+[-.045,.115,-.075][k]*.65*sm(v,.12,.68);
 return polar(r,y,w,a);
}

export function irisStyleGeometry(k){return shell((u,v)=>irisStylePoint(u,v,k),22,46,(u,v)=>.000026+.000018*(1-v)*(1-Math.abs(u*2-1)),.31+k*.17);}

// The small receptive lip attaches to the underside; it is not an extra upright petal.
export function irisStigmaGeometry(k){
 return shell((u,v)=>{
  const uu=.08+.84*u,vv=.84+.032*v,p=irisStylePoint(uu,vv,k),
        du=irisStylePoint(uu+.0001,vv,k).sub(irisStylePoint(uu-.0001,vv,k)),
        dv=irisStylePoint(uu,vv+.0001,k).sub(irisStylePoint(uu,vv-.0001,k)),
        normal=du.cross(dv).normalize();
  return p.addScaledVector(normal,-(.000090+.00024*sm(v,0,.8)));
 },16,8,(u,v)=>.000018+.000012*(1-v),.44+k*.11);
}

export function irisStyleBaseGeometry(){
 const nu=36,nv=30,pos=[],uv=[],colors=[],ix=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const v=j/nv,a=i/nu*2*Math.PI,y=-.0004+.0060*v,
        shoulder=1+.13*sm(v,.16,.7)*Math.cos(3*(a-.34)),
        radius=(.00130+.00022*Math.sin(Math.PI*v))*(1-.965*sm(v,.48,1))*shoulder;
  pos.push(Math.cos(a)*radius,y,Math.sin(a)*radius);uv.push(i/nu,v);
  const c=new T.Color(0x5c4389).lerp(new T.Color(0x7560a8),v*.48);colors.push(c.r,c.g,c.b);
 }
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;ix.push(a,c,b,b,c,d);}
 for(const[j,flip]of[[0,false],[nv,true]]){const id=pos.length/3;pos.push(0,-.0004+.006*j/nv,0);uv.push(.5,j/nv);const c=new T.Color(j?0x695198:0x5c4389);colors.push(c.r,c.g,c.b);for(let i=0;i<nu;i++){const a=j*(nu+1)+i;ix.push(...(flip?[id,a+1,a]:[id,a,a+1]));}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ix);g.computeVertexNormals();return finish(g);
}

export function irisAntherGeometry(k){
 const a=azimuth(k),p0=irisStylePoint(.5,.43,k).add(new T.Vector3(0,-.00085,0)),p1=irisStylePoint(.5,.70,k).add(new T.Vector3(0,-.00085,0)),axis=p1.clone().sub(p0),centre=p0.clone().add(p1).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(Y,axis.clone().normalize()),parts=[];
 for(const side of[-1,1]){
  const g=new T.SphereGeometry(1,10,20);g.scale(.00019,axis.length()*.48,.00016);g.applyQuaternion(q);g.translate(...centre.clone().add(polar(0,0,side*.00019,a)).toArray());
  const uv=g.attributes.uv,colors=[];for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i),grain=.5+.5*Math.sin(u*97+v*143+k*2.3),c=new T.Color(0xc5b786).lerp(new T.Color(0xe4d9b1),grain*.55);colors.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(g);
 }
 const filament=chamomileTube([polar(.0014,.0043,0,a),polar(.0036,.0076,0,a),p0.clone().lerp(p1,.22)],.000078,22,6,.32),colors=[];
 for(let i=0;i<filament.attributes.position.count;i++){const c=new T.Color(0xb8a5bb);colors.push(c.r,c.g,c.b);}filament.setAttribute('color',new T.Float32BufferAttribute(colors,3));parts.push(filament);
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return finish(g);
}
