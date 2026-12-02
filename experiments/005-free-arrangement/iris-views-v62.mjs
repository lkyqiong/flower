import * as T from 'three';
import {irisFrame as baseFrame} from './iris-views-v59.mjs';
export function irisFrame(template,view='whole',aspect=1.25){
 if(!['core','core-side','core-top'].includes(view))return baseFrame(template,view,aspect);
 const axis=new T.Vector3(.10,.84,.53).normalize(),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis),center=template.flowerBase.clone().add(new T.Vector3(.005,.010,.002).applyQuaternion(q));
 const direction=new T.Vector3(...(view==='core-side'?[.90,.30,.42]:view==='core-top'?[.03,1,.03]:[.22,.68,.70])).normalize().applyQuaternion(q);
 return{center,direction,distance:view==='core-side'?.085:.090};
}
