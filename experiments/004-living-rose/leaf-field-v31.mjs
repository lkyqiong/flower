import data from './leaf-routes-v31.json' with {type:'json'};
export const smooth31=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
function hash(x,y,s){let a=Math.imul(x,374761393)^Math.imul(y,668265263)^s;a=Math.imul(a^(a>>>13),1274126177);return((a^(a>>>16))>>>0)/4294967296;}
export function noise31(x,y,s){const a=Math.floor(x),b=Math.floor(y),u=smooth31(0,1,x-a),v=smooth31(0,1,y-b);return(hash(a,b,s)*(1-u)+hash(a+1,b,s)*u)*(1-v)+(hash(a,b+1,s)*(1-u)+hash(a+1,b+1,s)*u)*v;}
export function variant31(name){let s=0;for(const c of name)s=(Math.imul(s,31)+c.charCodeAt(0))|0;return(s>>>0)%2;}
// All three material maps and the solid leaf construction share these routes.
export function leafField31(u,t,variant){
 const a=Math.abs(2*u-1),side=u<.5?-1:1,fade=smooth31(.045,.16,t)*(1-smooth31(.91,.995,t)),center=smooth31(.06,.22,a),edge=1-smooth31(.77,.98,a);let vein=0,fineVein=0,lo=-.08,hi=1.08;
 for(const r of data.variants[variant].routes)if(r.side===side){
  const path=r.base+r.slope*a+r.curve*a*a+.012*Math.sin(a*Math.PI)*(hash(Math.floor(r.base*100),variant,31)-.5),d=t-path,reach=1-smooth31(r.reach-.17,r.reach,a),v=Math.exp(-((d/(r.width*1.7+.003*a))**2))*reach*r.amplitude;
  vein=Math.max(vein,v);fineVein=Math.max(fineVein,Math.exp(-((d/(r.width*.65))**2))*reach*r.amplitude);if(path<t)lo=Math.max(lo,path);else hi=Math.min(hi,path);
 }
 const cell=Math.sin(Math.PI*Math.max(0,Math.min(1,(t-lo)/Math.max(.03,hi-lo))))**2,patch=noise31(u*8,t*12,211+variant)-.5,network=Math.exp(-((Math.abs(noise31(u*43,t*68,311+variant)-.5)/.035)**2));
 return{vein,fineVein,cell,patch,network,geometry:fade*center*edge*(.000045*cell-.000020*vein+.000024*patch),extraDepth:fade*center*edge*.000020*vein,fade,edge};
}
