import {JASMINE_SLAB_GLSL,slabOptics} from './jasmine-optics-v29.mjs';
// Appearance coefficients in mm^-1, not measured sunflower spectroscopy.
export const SUNFLOWER_ABSORPTION=[.18,.55,3.7];
export const SUNFLOWER_SCATTERING=[25,29,33];
export const sunflowerOptics=d=>slabOptics(d,SUNFLOWER_ABSORPTION,SUNFLOWER_SCATTERING);
export const SUNFLOWER_SLAB_GLSL=JASMINE_SLAB_GLSL
 .replace('S=vec3(42.0,44.0,48.0)','S=vec3(25.0,29.0,33.0)')
 .replace('K=vec3(.12,.18,.30)','K=vec3(.18,.55,3.7)');
