// Irregular crowded florets on a periodic cylinder. Shared by the geometric
// microrelief and its colour/normal maps; no painted regular rings.
function hash(x,y,s){x=((x%48)+48)%48;const q=Math.sin(x*127.1+y*311.7+s*41.31)*43758.5453;return q-Math.floor(q);}
export function callaFloret(u,v){const x=u*48,y=v*150,ix=Math.floor(x),iy=Math.floor(y);let a=100,b=100,seed=0;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const gx=ix+i,gy=iy+j,cx=gx+.5+.96*(hash(gx,gy,1)-.5),cy=gy+.5+.96*(hash(gx,gy,2)-.5),d=(x-cx)**2+(y-cy)**2;
  if(d<a){b=a;a=d;seed=hash(gx,gy,3);}else if(d<b)b=d;}
 const dome=Math.exp(-a*3.6),boundary=Math.min(1,Math.max(0,(b-a)*2.8));
 return{dome,boundary,seed};
}
