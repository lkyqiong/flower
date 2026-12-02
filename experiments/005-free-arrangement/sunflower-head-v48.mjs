import * as T from 'three';
export const sunflowerHeadRadius=a=>.022*(1+.030*Math.sin(3*a+.3)+.018*Math.sin(7*a-.8)+.008*Math.sin(11*a));
export function sunflowerDiscTop(x,z){const a=Math.atan2(z,x),q=Math.min(1,Math.hypot(x,z)/sunflowerHeadRadius(a));return .00065+.0027*(1-q*q)+.0012*Math.exp(-Math.pow((q-.62)/.27,2))+q*q*(.00036*Math.sin(3*a+.5)+.00019*Math.sin(7*a));}
export function sunflowerRearY(r,a){const q=Math.min(1,r/(sunflowerHeadRadius(a)*.975));return -.0088+.0080*Math.pow(q,1.65)+.00020*q*q*Math.sin(3*a+.4);}
// A continuous shallow head, with an irregular living outline and tapered lip.
// The green rear swells gradually into the peduncle, rather than forming a washer.
export function sunflowerHeadBody(rear=false){
 const nu=64,nv=16,p=[],uv=[],ix=[],rings=[];
 const surface=(q,a,back)=>{const r=sunflowerHeadRadius(a)*q*(rear?.975:1),x=r*Math.cos(a),z=r*Math.sin(a),top=sunflowerDiscTop(x,z);
  return new T.Vector3(x,rear?(back?sunflowerRearY(r,a):top-.00045-.0013*(1-q*q)):(back?top-.00042-.00145*(1-q*q):top),z);};
 for(let s=0;s<2;s++){
  const start=p.length/3; p.push(...surface(0,0,s).toArray());uv.push(.5,.5);const ids=[];
  for(let j=1;j<=nv;j++)for(let i=0;i<nu;i++){const q=j/nv,a=i*2*Math.PI/nu;ids.push(p.length/3);p.push(...surface(q,a,s).toArray());uv.push(.5+.5*q*Math.cos(a),.5+.5*q*Math.sin(a));}
  for(let i=0;i<nu;i++){const a=start+1+i,b=start+1+(i+1)%nu;ix.push(...(s?[start,a,b]:[start,b,a]));}
  for(let j=0;j<nv-1;j++)for(let i=0;i<nu;i++){const a=start+1+j*nu+i,b=start+1+j*nu+(i+1)%nu,c=a+nu,d=b+nu;ix.push(...(s?[a,c,b,b,c,d]:[a,b,c,b,d,c]));}
  rings.push(ids.slice(-nu));
 }
 for(let i=0;i<nu;i++){const a=rings[0][i],b=rings[0][(i+1)%nu],c=rings[1][i],d=rings[1][(i+1)%nu];ix.push(a,c,b,b,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();g.userData.closedHead=true;return g;
}
