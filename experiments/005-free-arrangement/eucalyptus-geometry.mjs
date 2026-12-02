import * as T from 'three';

export function eucalyptusShoot(rig,nodes=Array.from({length:9},(_,j)=>.039+j*.0195)){
 const curve=new T.CatmullRomCurve3(rig),g=new T.TubeGeometry(curve,64,.00070,12,false),pos=g.attributes.position,uv=g.attributes.uv;
 for(let k=0;k<pos.count;k++){
  const t=uv.getX(k),centre=curve.getPointAt(t),point=new T.Vector3().fromBufferAttribute(pos,k),y=centre.y;let collar=0;
  for(const node of nodes)collar+=.055*Math.exp(-Math.pow((y-node)/.0008,2));
  point.sub(centre).multiplyScalar(1-.43*t+collar).add(centre);pos.setXYZ(k,...point.toArray());uv.setXY(k,uv.getY(k),t);
 }g.computeVertexNormals();return g;
}

// One closed, smooth lamina. Top and bottom share a rounded outer rim rather
// than having a flat strip with averaged top/side normals.
export function eucalyptusLamina(length,width,phase){
 const segments=64,rings=20,pos=[],uv=[],colour=[],tissue=[],indices=[],top=[],bottom=[];
 const add=(r,angle,side)=>{
  const sx=Math.sin(angle),cy=Math.cos(angle),v=.5*(1-r*cy),asym=1+.105*sx*Math.sin(phase+1)+.040*Math.sin(3*angle+phase)*r;
  const cordate=.55+.30*Math.sin(phase*.7),basalLobe=.11*length*cordate*Math.pow(r,4)*Math.exp(-Math.pow((cy-.84)/.20,2)),tip=.035*length*Math.pow(r,4)*Math.exp(-Math.pow((cy+1)/.22,2));
  const x=width*r*sx*asym*(1+.10*cy),y=length*v+length*.022*r*r*sx*Math.sin(phase+.6)-basalLobe+tip;
  const camber=.00042*Math.sin(Math.PI*v)+(.00075+.00025*Math.sin(phase))*Math.pow(Math.abs(r*sx),1.8)*Math.sin(Math.PI*v),twist=.00085*r*sx*Math.sin(v*2.1+phase),curl=.00045*r*r*Math.sin(2*angle+phase)*Math.sin(Math.PI*v);
  const midrib=-.00014*Math.exp(-Math.pow(x/.00095,2))*Math.sin(Math.PI*v);
  const halfThickness=.000105*Math.sqrt(Math.max(0,1-Math.pow(r,8)));
  const z=camber+twist+curl+midrib+side*halfThickness;
  const age=.95+.035*Math.sin(phase*1.7),shade=age*(side<0?1.035:.985)*(1+.018*Math.sin(v*4+phase));
  pos.push(x,y,z);tissue.push(side,halfThickness/.000105);uv.push(.5+.5*r*sx,v);colour.push(shade,shade,shade*(side<0?1.01:1));return pos.length/3-1;
 };
 top.push([add(0,0,1)]);bottom.push([add(0,0,-1)]);
 for(let ring=1;ring<=rings;ring++){
  // Concentrate triangles at the rim to resolve the approximately 0.2 mm skin.
  const r=Math.sin(ring/rings*Math.PI/2),a=[],b=[];
  for(let s=0;s<segments;s++){const angle=s/segments*Math.PI*2;a.push(add(r,angle,1));b.push(ring===rings?a.at(-1):add(r,angle,-1));}
  top.push(a);bottom.push(b);
 }
 for(const [grid,reverse] of [[top,false],[bottom,true]])for(let ring=1;ring<=rings;ring++)for(let s=0;s<segments;s++){
  const next=(s+1)%segments,a=grid[ring][s],b=grid[ring][next];
  const tris=ring===1?[[grid[0][0],a,b]]:[[grid[ring-1][s],a,b],[grid[ring-1][s],b,grid[ring-1][next]]];
  for(const tri of tris)indices.push(...(reverse?[tri[0],tri[2],tri[1]]:tri));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colour,3));g.setAttribute('eucTissue',new T.Float32BufferAttribute(tissue,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
