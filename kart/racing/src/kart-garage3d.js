/* 车库卡片 3D 快照：单个离屏渲染器逐辆渲染 makeKart 模型生成图片，
   填进每张购买卡的预览区；渲染完即释放渲染器，无常驻 RAF。
   同会话内缓存图片，车库重开直接显示。WebGL 不可用时返回空，调用方保留 SVG。 */
(function(global){
'use strict';
const cache=new Map();
let webglOk=null,rendering=false;
function supported(){
  if(webglOk!==null)return webglOk;
  try{
    const c=document.createElement('canvas');
    const ctx=c.getContext('webgl2')||c.getContext('webgl');
    webglOk=!!ctx;
    ctx?.getExtension('WEBGL_lose_context')?.loseContext();
  }catch{webglOk=false}
  return webglOk;
}
function disposeObject(obj){
  obj.traverse(m=>{
    if(m.geometry)m.geometry.dispose();
    const mats=Array.isArray(m.material)?m.material:(m.material?[m.material]:[]);
    for(const mat of mats){
      if(mat.map)mat.map.dispose();
      mat.dispose();
    }
  });
}
/* list: [{id,style,accent}]；onEach(id,dataUrl) 每辆拍好即回调填卡。
   已缓存的直接回调。全部完成或失败后释放渲染器。 */
function snapshots(list,onEach){
  const todo=[];
  for(const item of list){
    if(cache.has(item.id))onEach?.(item.id,cache.get(item.id));
    else todo.push(item);
  }
  if(!todo.length||rendering)return;
  const T=global.THREE;
  if(!T||typeof global.makeKart!=='function'||!supported())return;
  rendering=true;
  let renderer=null,scene=null;
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
    if(!renderer.getContext())throw new Error('no webgl');
  }catch{
    renderer=null;rendering=false;return;
  }
  const W=480,H=312;
  renderer.setSize(W,H,false);
  if('outputColorSpace' in renderer&&T.SRGBColorSpace)renderer.outputColorSpace=T.SRGBColorSpace;
  scene=new T.Scene();
  const camera=new T.PerspectiveCamera(34,W/H,.1,60);
  camera.position.set(3.5,2.25,-4.7);
  camera.lookAt(0,.72,0);
  scene.add(new T.HemisphereLight(0xffffff,0xd9d2ff,2.0));
  const key=new T.DirectionalLight(0xfff4e0,2.4);
  key.position.set(3,5,-2.5);
  scene.add(key);
  const rim=new T.DirectionalLight(0xcdd8ff,1.0);
  rim.position.set(-3.5,2.5,3);
  scene.add(rim);
  const disc=new T.Mesh(new T.CircleGeometry(2.3,48),new T.MeshLambertMaterial({color:0xffffff}));
  disc.rotation.x=-Math.PI/2;disc.position.y=-.02;
  scene.add(disc);
  const ring=new T.Mesh(new T.RingGeometry(2.14,2.3,48),new T.MeshBasicMaterial({color:0x7654eb,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=-.01;
  scene.add(ring);
  const shadow=new T.Mesh(new T.CircleGeometry(1.5,40),
    new T.MeshBasicMaterial({color:0x241c46,transparent:true,opacity:.18,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=0;shadow.scale.set(1,.72,1);
  scene.add(shadow);
  let i=0;
  const finish=()=>{
    if(scene)disposeObject(scene);
    renderer.dispose();
    renderer.forceContextLoss?.();
    renderer=null;scene=null;rendering=false;
  };
  const step=()=>{
    if(i>=todo.length){finish();return}
    const item=todo[i++];
    let carGroup=null;
    try{
      const accent=new T.Color(item.accent||'#7654eb');
      disc.material.color.copy(accent).lerp(new T.Color(0xffffff),.8);
      ring.material.color.copy(accent);
      carGroup=global.makeKart({number:7,...item.style});
      carGroup.userData.drive?.(.6,0,0,0);
      scene.add(carGroup);
      renderer.render(scene,camera);
      const url=renderer.domElement.toDataURL('image/png');
      if(url&&url.length>1000){cache.set(item.id,url);onEach?.(item.id,url)}
    }catch{}
    if(carGroup){scene.remove(carGroup);disposeObject(carGroup)}
    setTimeout(step,0);
  };
  setTimeout(step,0);
}
global.KartGarage3D={snapshots,cached:id=>cache.get(id)||null};
})(window);
