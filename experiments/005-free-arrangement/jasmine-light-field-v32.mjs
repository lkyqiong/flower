import * as T from 'three';
import {JASMINE_DIRECTIONAL_FIELD} from './jasmine-light-data-v32.mjs';

export function attachJasmineLightField(geometry,name,enabled=true){
 const {nu,nv}=geometry.userData,data=enabled&&JASMINE_DIRECTIONAL_FIELD[name],count=geometry.attributes.position.count,arrays=[new Float32Array(count*3),new Float32Array(count*3),new Float32Array(count*3)];
 if(data){
  let h=2166136261;const p=geometry.attributes.position.array;for(const byte of new Uint8Array(p.buffer,p.byteOffset,p.byteLength)){h^=byte;h=Math.imul(h,16777619);}if((h>>>0)!==data.positionHash)throw Error('Jasmine directional field geometry mismatch: '+name);
  const {sx,sy}=data,gridSize=(sx+1)*(sy+1);
  for(let side=0;side<2;side++)for(let y=0;y<=nv;y++)for(let x=0;x<=nu;x++){
   const u=x/nu*sx,v=y/nv*sy,i=Math.min(sx-1,Math.floor(u)),j=Math.min(sy-1,Math.floor(v)),a=u-i,b=v-j,k=(side*(nv+1)+y)*(nu+1)+x;
   for(let c=0;c<9;c++){const at=(xx,yy)=>data.coefficients[((side*gridSize+yy*(sx+1)+xx)*9)+c]/8192,value=T.MathUtils.lerp(T.MathUtils.lerp(at(i,j),at(i+1,j),a),T.MathUtils.lerp(at(i,j+1),at(i+1,j+1),a),b);arrays[Math.floor(c/3)][k*3+c%3]=value;}
  }
 }else for(let k=0;k<count;k++)arrays[0][k*3]=3.544908;
 for(let c=0;c<3;c++)geometry.setAttribute('tulipVis'+c,new T.BufferAttribute(arrays[c],3));
}
