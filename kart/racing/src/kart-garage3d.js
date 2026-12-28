/* 车库 3D 预览：只在车库打开时渲染，关闭即停 RAF 并释放 WebGL。
   WebGL 不可用时 mount 返回 false，调用方保留 SVG 平面预览。 */
(function(global){
'use strict';
let renderer=null,scene=null,camera=null,carGroup=null,stage=null,canvas=null;
let raf=0,angle=-.65,vel=0,dragging=false,lastX=0,lastT=0,reduceMotion=false,observer=null,webglOk=null;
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
function setCar(style){
  if(!scene||typeof global.makeKart!=='function')return false;
  if(carGroup){scene.remove(carGroup);disposeObject(carGroup);carGroup=null}
  try{
    carGroup=global.makeKart({number:7,...style});
  }catch{return false}
  carGroup.rotation.y=angle;
  scene.add(carGroup);
  return true;
}
function resize(){
  if(!renderer||!stage)return;
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
}
function loop(now){
  raf=requestAnimationFrame(loop);
  const dt=Math.min(.05,(now-lastT)/1000||.016);
  lastT=now;
  if(!dragging){
    angle+=vel*dt;
    vel*=Math.pow(.12,dt); // 松手惯性衰减
    if(Math.abs(vel)<.02)vel=0;
    if(!reduceMotion)angle+=.35*dt; // 缓慢自动旋转
  }
  if(carGroup){
    carGroup.rotation.y=angle;
    carGroup.userData.drive?.(now/1000,0,0,0); // 小熊待机动作
  }
  renderer.render(scene,camera);
}
function onDown(e){
  dragging=true;vel=0;lastX=e.clientX;
  canvas.setPointerCapture?.(e.pointerId);
}
function onMove(e){
  if(!dragging)return;
  const dx=e.clientX-lastX;
  lastX=e.clientX;
  angle+=dx*.012;
  vel=dx*.012*60;
}
function onUp(){dragging=false}
function mount(el,style,opts={}){
  destroy();
  const T=global.THREE;
  if(!el||!T||typeof global.makeKart!=='function'||!supported())return false;
  stage=el;
  reduceMotion=!!opts.reduce;
  try{
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    if(!renderer.getContext())throw new Error('no webgl');
  }catch{
    renderer=null;stage=null;
    return false;
  }
  renderer.setPixelRatio(Math.min(global.devicePixelRatio||1,2));
  if('outputColorSpace' in renderer&&T.SRGBColorSpace)renderer.outputColorSpace=T.SRGBColorSpace;
  canvas=renderer.domElement;
  canvas.className='garageCanvas';
  canvas.setAttribute('aria-label','卡丁车 3D 预览，可拖动旋转');
  scene=new T.Scene();
  camera=new T.PerspectiveCamera(36,1,.1,60);
  camera.position.set(3.6,2.3,4.6);
  camera.lookAt(0,.75,0);
  scene.add(new T.HemisphereLight(0xffffff,0xd9d2ff,2.0));
  const key=new T.DirectionalLight(0xfff4e0,2.4);
  key.position.set(3,5,2.5);
  scene.add(key);
  const rim=new T.DirectionalLight(0xcdd8ff,1.0);
  rim.position.set(-3.5,2.5,-3);
  scene.add(rim);
  // 地面圆盘 + 假阴影，颜色随当前跑道氛围色
  const accent=new T.Color(opts.accent||'#7654eb');
  const disc=new T.Mesh(
    new T.CircleGeometry(2.45,48),
    new T.MeshLambertMaterial({color:accent.clone().lerp(new T.Color(0xffffff),.78)})
  );
  disc.rotation.x=-Math.PI/2;disc.position.y=-.02;
  scene.add(disc);
  const ring=new T.Mesh(
    new T.RingGeometry(2.28,2.45,48),
    new T.MeshBasicMaterial({color:accent,side:T.DoubleSide})
  );
  ring.rotation.x=-Math.PI/2;ring.position.y=-.01;
  scene.add(ring);
  const shadow=new T.Mesh(
    new T.CircleGeometry(1.55,40),
    new T.MeshBasicMaterial({color:0x241c46,transparent:true,opacity:.20,depthWrite:false})
  );
  shadow.rotation.x=-Math.PI/2;shadow.position.y=0;shadow.scale.set(1,.72,1);
  scene.add(shadow);
  if(!setCar(style)){destroy();return false}
  el.appendChild(canvas);
  canvas.addEventListener('pointerdown',onDown);
  canvas.addEventListener('pointermove',onMove);
  canvas.addEventListener('pointerup',onUp);
  canvas.addEventListener('pointercancel',onUp);
  resize();
  if(typeof ResizeObserver!=='undefined'){
    observer=new ResizeObserver(resize);
    observer.observe(el);
  }
  lastT=performance.now();
  raf=requestAnimationFrame(loop);
  return true;
}
function destroy(){
  if(raf)cancelAnimationFrame(raf);
  raf=0;dragging=false;vel=0;
  if(observer){observer.disconnect();observer=null}
  if(canvas){
    canvas.removeEventListener('pointerdown',onDown);
    canvas.removeEventListener('pointermove',onMove);
    canvas.removeEventListener('pointerup',onUp);
    canvas.removeEventListener('pointercancel',onUp);
    canvas.remove();
    canvas=null;
  }
  if(scene)disposeObject(scene);
  if(renderer){
    renderer.dispose();
    renderer.forceContextLoss?.();
    renderer=null;
  }
  scene=null;camera=null;carGroup=null;stage=null;
}
global.KartGarage3D={mount,setCar,destroy,isActive:()=>!!raf};
})(window);
