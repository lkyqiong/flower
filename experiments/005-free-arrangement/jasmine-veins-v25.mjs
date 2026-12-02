const sat=x=>Math.max(0,Math.min(1,x)),gauss=x=>Math.exp(-x*x);
// A shared growth field keeps relief, pigment and roughness registered to the same veins.
export function jasmineVeins(u,v,seed=0){
 const side=u<0?-1:1,a=Math.abs(u),midline=.012*Math.sin(v*5+seed)*Math.sin(Math.PI*v),mid=gauss((u-midline)/.024);let secondary=0,tertiary=0,bulge=0;
 for(let k=0;k<5;k++){
  const start=.13+k*.142+.014*Math.sin(k*2.7+seed+side),bend=.21+.022*Math.cos(k*1.7+seed),line=start+bend*a+.115*a*a+.010*Math.sin(a*4+k+seed),width=.0048+.0020*(1-a),fade=sat(a/.10)*sat((.98-a)/.12),d=v-line;
  secondary=Math.max(secondary,gauss(d/width)*fade);bulge+=gauss((d-.055)/.043)*fade;
  // Short cross connections vary by bay; neither a parallel stripe nor a regular grid.
  const cells=(a*6.5+.23*Math.sin(v*17+seed+k)),distance=Math.abs(cells-Math.round(cells));
  tertiary=Math.max(tertiary,gauss(distance/.055)*Math.exp(-Math.pow((d+.032)/.057,4))*fade*.38);
 }
 return {mid,secondary,tertiary,bulge:sat(bulge),relief:-.000085*mid-.000078*secondary+.000045*sat(bulge)};
}
