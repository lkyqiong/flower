import {JASMINE_SLAB_GLSL,slabOptics} from './jasmine-optics-v29.mjs';
export const CHAMOMILE_ABSORPTION=[.08,.12,.24],CHAMOMILE_SCATTERING=[37,39,42];
export const chamomileOptics=d=>slabOptics(d,CHAMOMILE_ABSORPTION,CHAMOMILE_SCATTERING);
// Appearance parameters in mm^-1; not measured flower optical data.
export const CHAMOMILE_SLAB_GLSL=JASMINE_SLAB_GLSL.replace('S=vec3(42.0,44.0,48.0)','S=vec3(37.0,39.0,42.0)').replace('K=vec3(.12,.18,.30)','K=vec3(.08,.12,.24)');
