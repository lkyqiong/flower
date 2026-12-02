import * as T from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls.js';
import {readTransform,applyTransform,transformPivot} from './transform-ops.mjs';

export class PlantTransformGizmo {
 constructor(camera,element,scene,{getItem,getRig,remember,changed,dragging}){
  this.getItem=getItem;this.getRig=getRig;this.changed=changed;this.proxy=new T.Object3D();scene.add(this.proxy);
  this.controls=new TransformControls(camera,element);this.controls.setSize(.68);this.helper=this.controls.getHelper();scene.add(this.helper);this.itemId=null;this.gesture=null;this.mode='translate';
  // Retain familiar axis colours, softened to fit the arrangement space.
  this.helper.traverse(object=>{if(!object.material?.color)return;const c=object.material.color;if(c.r>.95&&c.g<.05&&c.b<.05)c.setHex(0xbb7769);else if(c.g>.95&&c.r<.05&&c.b<.05)c.setHex(0x7e9c68);else if(c.b>.95&&c.r<.05&&c.g<.05)c.setHex(0x729ab9);});
  this.controls.addEventListener('change',()=>changed(false));
  this.controls.addEventListener('dragging-changed',event=>dragging(event.value));
  this.controls.addEventListener('mouseDown',()=>{const item=getItem();if(!item)return;remember();this.gesture={itemId:item.id,localPivot:transformPivot(item,getRig(item.type)),worldPivot:this.proxy.position.clone()};});
  this.controls.addEventListener('objectChange',()=>{const item=getItem();if(!item||this.gesture?.itemId!==item.id)return;const rotating=this.mode==='rotate',position=rotating?this.gesture.worldPivot:this.proxy.position;applyTransform(item,getRig(item.type),{position,quaternion:this.proxy.quaternion},this.gesture.localPivot,{allowEntry:!rotating});if(rotating)item.rotationPivot={local:this.gesture.localPivot.toArray(),world:position.toArray()};else delete item.rotationPivot;changed(true);});
  this.controls.addEventListener('mouseUp',()=>{this.gesture=null;this.sync();if(!this.stopping)changed(true);});
  element.addEventListener('pointercancel',()=>{if(this.dragging){this.controls.pointerUp(null);this.gesture=null;}});
 }
 get dragging(){return this.controls.dragging;}
 finish(){if(this.dragging){this.stopping=true;this.controls.pointerUp(null);this.stopping=false;}this.gesture=null;}
 hover(pointer){if(this.controls.enabled&&this.controls.object&&!this.dragging){this.helper.updateMatrixWorld(true);this.controls.pointerHover(pointer);}return this.controls.enabled&&this.controls.axis!==null;}
 setVisible(visible,mode='translate'){
  this.mode=mode;
  if(!visible){this.finish();this.controls.enabled=false;if(this.controls.object)this.controls.detach();this.itemId=null;return;}
  this.controls.enabled=true;
  this.controls.setMode(mode);this.controls.setSpace(mode==='rotate'?'local':'world');if(!this.controls.object)this.controls.attach(this.proxy);this.sync();
 }
 sync(){const item=this.getItem();if(!item||!this.controls.object)return;const pivot=this.gesture?.itemId===item.id?this.gesture.localPivot:undefined,t=readTransform(item,this.getRig(item.type),pivot);this.proxy.position.copy(t.position);this.proxy.quaternion.copy(t.quaternion);this.proxy.scale.setScalar(1);this.proxy.updateMatrixWorld();this.itemId=item.id;}
}
