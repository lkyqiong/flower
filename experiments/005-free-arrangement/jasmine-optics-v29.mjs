// Finite homogeneous two-flux layer (Kubelka-Munk). Millimetres throughout.
// Coefficients are appearance parameters, not measured jasmine optical data.
export const JASMINE_ABSORPTION=[.12,.18,.30],JASMINE_SCATTERING=[42,44,48];
export function slabOptics(thicknessMM,absorption=JASMINE_ABSORPTION,scattering=JASMINE_SCATTERING){const reflection=[],transmission=[];for(let k=0;k<3;k++){const a=1+absorption[k]/scattering[k],b=Math.sqrt(a*a-1),x=b*scattering[k]*Math.max(0,thicknessMM),sh=Math.sinh(x),den=a*sh+b*Math.cosh(x);reflection.push(sh/den);transmission.push(b/den);}return{reflection,transmission};}
export const JASMINE_SLAB_GLSL=`void jasmineSlab(float thicknessMM,out vec3 R,out vec3 T){
 vec3 S=vec3(42.0,44.0,48.0),K=vec3(.12,.18,.30),a=vec3(1.0)+K/S,b=sqrt(a*a-vec3(1.0)),x=b*S*max(.00001,thicknessMM),ep=exp(x),em=exp(-x),sh=.5*(ep-em),ch=.5*(ep+em),den=a*sh+b*ch;R=sh/den;T=b/den;
}`;
