const lanes=[.035,.095,.173,.264,.376,.501,.624,.741,.858,.948];
export function callaGrowth(u,v){let vascular=0,fold=0;
 for(let k=0;k<lanes.length;k++){const seed=Math.sin(k*7.31)*.5+.5,c=.5+(lanes[k]-.5)*(.79+.21*v)+.009*Math.sin(v*(3+k*.13)+k*1.71),fade=Math.sin(Math.PI*Math.min(1,v*1.02))*(.66+.34*Math.sin(v*8+k*2.1)**2),d=u-c;
  vascular+=Math.exp(-Math.pow(d/(.0025+.0024*v),2))*fade*(.7+.3*seed);
  fold+=(.55+.45*seed)*Math.exp(-Math.pow(d/(.024+.015*seed),2))*fade;
 }
 return{vascular,fold};
}
