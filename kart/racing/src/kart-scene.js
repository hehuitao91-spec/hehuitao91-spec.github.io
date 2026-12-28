/* 实时海岛环线。路面、设施、载具和碰撞共用 KartRace.road() 的弧长采样。 */
(function(){
'use strict';
const T=THREE,V=T.Vector3,PI=Math.PI,TAU=2*PI;
const basic=(color,options)=>new T.MeshBasicMaterial({color,...options});
const lit=(color,options)=>new T.MeshLambertMaterial({color,...options});
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
// 六条跑道配色。normal/christmas 数值与原有 winter 分支逐项一致，新跑道只换配色与景物。
const THEMES={
 normal:{winter:false,sky:[[.87,.974,1],[.52,.807,1],[.365,.425,.98]],moon:[[.58,.414,.78],[.09,.067,.26]],tile:[123,122,156],curb:'#f6af32',rail:'#8666ee',railEdge:'#544399',railInner:'#543eba',railSide:0x5645aa,bands:[0x95d87e,0x77b378,0xf1bf7e,0xd3915f],sign:'#7353eb',signCheck:'#302661',sea:'#20d4eb',peaks:[0x65c8a5,0x58b5b9,0x67ced1,0x77d0bd],hill:[0xffe7b3,0x67bd97],fog:[0xc4e4ff,0x65559a],seaTint:[0xcfffff,0x6b50a7],player:0x7654eb,bot3:0xff657b,arch:0x6247dc},
 christmas:{winter:true,aurora:1,lamps:true,sky:[[1,.91,.884],[.70,.843,.999],[.324,.481,.95]],moon:[[.72,.462,.68],[.048,.076,.245]],curb:'#ed2546',rail:'#dd2447',railEdge:'#efe5fa',railInner:'#8c4268',railSide:0xb94765,bands:[0xe1eefa,0xeafaff,0xacc8ec,0x7495c4],sign:'#6242d5',signCheck:'#ca163d',sea:'#58bde8',peaks:[0xa3bfed,0x95b6eb,0xd7e8ff,0xbdd7ff],hill:[0x9ac3ea,0xf5fcff],fog:[0xd5dcff,0x60569a],seaTint:[0xdbf7ff,0x5b60b1],player:0xe20d32,bot3:0x7654eb,arch:0x6247dc},
 sakura:{winter:false,sky:[[1,.90,.93],[.80,.87,1],[.45,.62,.98]],moon:[[.78,.55,.75],[.10,.08,.28]],tile:[172,160,184],curb:'#f78fb8',rail:'#e85d94',railEdge:'#fff0f6',railInner:'#b95f8a',railSide:0xb95f8a,bands:[0xf6c9d8,0xe8b7cc,0xf3d9c8,0xd9a8bc],sign:'#e85d94',signCheck:'#8a2a52',sea:'#bfe3f2',peaks:[0xf2b8cc,0xe89bb8,0xf7d3e0,0xdfa8c4],hill:[0xfde8f0,0xf2b8cc],fog:[0xf6dcea,0x6a5a9a],seaTint:[0xffeef6,0x8a6ab0],player:0xf27ba7,bot3:0xff657b,arch:0xe85d94,greenHue:.93},
 desert:{winter:false,sky:[[1,.80,.55],[1,.64,.40],[.55,.46,.86]],moon:[[.85,.50,.45],[.12,.07,.25]],tile:[178,152,130],curb:'#f0a13e',rail:'#d97a1e',railEdge:'#fff3dd',railInner:'#a85f2e',railSide:0xa85f2e,bands:[0xf2cf9a,0xeab877,0x3fb6d9,0xc9853f],sign:'#d97a1e',signCheck:'#7a4416',sea:'#e8c188',peaks:[0xe0aa6a,0xd99a52,0xecc088,0xcf8f4a],hill:[0xf7dcb0,0xeab877],fog:[0xf7d9ae,0x7a5a6a],seaTint:[0xffe8c8,0x9a7a8a],player:0xe08a2e,bot3:0x2e9e8f,arch:0xd97a1e,greenHue:.24},
 night:{winter:false,forceNight:true,lamps:true,sky:[[.20,.16,.45],[.12,.12,.38],[.05,.05,.22]],moon:[[.30,.22,.55],[.03,.03,.14]],tile:[88,86,124],curb:'#ffcf4d',rail:'#7a4fd0',railEdge:'#2c2a72',railInner:'#4a3f8f',railSide:0x7a4fd0,bands:[0x3d3a6e,0x322f5e,0x2a2750,0x1e1c3d],sign:'#4a4fd8',signCheck:'#ffcf4d',sea:'#1d2a5e',peaks:[0x3a3670,0x322f5e,0x453f80,0x2a2750],hill:[0x4a4580,0x3d3a6e],fog:[0x2c2a5e,0x2c2a5e],seaTint:[0x5b60b1,0x5b60b1],player:0x4a4fd8,bot3:0xffcf4d,arch:0x4a4fd8,dim:.62},
 maple:{winter:false,sky:[[1,.86,.64],[.98,.69,.46],[.50,.56,.92]],moon:[[.82,.52,.48],[.11,.07,.26]],tile:[164,140,122],curb:'#e8763a',rail:'#c94f1e',railEdge:'#fff0dd',railInner:'#9a4a2a',railSide:0x9a4a2a,bands:[0xe8a860,0xd98a4a,0xc9743a,0xa85a30],sign:'#c94f1e',signCheck:'#6e3410',sea:'#7fb8c9',peaks:[0xd98a5a,0xc9744a,0xe8aa72,0xbf6a3e],hill:[0xf7dcb0,0xe8a860],fog:[0xf7dcb4,0x7a5a72],seaTint:[0xffe4c4,0x9a7a8a],player:0xd95f2e,bot3:0x7a9e3f,arch:0xc94f1e,greenHue:.06}
};
const themeOf=name=>THEMES[name]||THEMES.christmas;
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);
  m.position.set(x,y,z);parent.add(m);return m;
}
function texture(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function locate(obj,p,angle=0){
  obj.position.set(p.x,p.y,p.z);
  obj.rotation.set(p.slope,-p.yaw+angle,0,'YXZ');
  return obj;
}
function batch(parent,models,instances=0){
  const v=new V(),n=new T.Matrix3();
  const p=[],normal=[],color=[],idx=[],light=[];
  for(const model of models){
    model.updateMatrixWorld(true);
    model.traverse(m=>{
      if(!m.isMesh)return;
      const g=m.geometry,col=m.material.color,base=p.length/3;
      n.getNormalMatrix(m.matrixWorld);
      const warm=[0xffeea8,0xffda6b].includes(col.getHex())?1:0;
      for(let i=0;i<g.attributes.position.count;i++){
        v.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld);p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(n);normal.push(v.x,v.y,v.z);
        color.push(col.r,col.g,col.b);light.push(warm);
      }
      if(g.index)for(const j of g.index.array)idx.push(base+j);
      else for(let j=0;j<g.attributes.position.count;j++)idx.push(base+j);
    });
  }
  const geo=new T.BufferGeometry();
  for(const [name,values] of Object.entries({position:p,normal,color}))geo.setAttribute(name,new T.Float32BufferAttribute(values,3));
  geo.setIndex(idx);
  geo.setAttribute('lamp',new T.Float32BufferAttribute(light,1));
  // 暖窗、树顶星和灯带带有自发光，月光下也保留金色。
  const material=lit(0xffffff,{vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float lamp;varying float glow;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n glow=lamp;');
    shader.fragmentShader='varying float glow;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=glow*vec3(1.0,.51,.115);');
  };
  const m=instances?new T.InstancedMesh(geo,material,instances):new T.Mesh(geo,material);
  parent.add(m);
  m.castShadow=m.receiveShadow=true;
  return m;
}
function sky(scene){
  const dome=mesh(scene,new T.SphereGeometry(470,38,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{night:{value:0},aurora:{value:0},horizon:{value:new T.Vector3()},mid:{value:new T.Vector3()},top:{value:new T.Vector3()},moonA:{value:new T.Vector3()},moonB:{value:new T.Vector3()}},
    vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`varying vec3 dir; uniform float night,aurora;
      uniform vec3 horizon,mid,top,moonA,moonB;
      void main(){
        float y=normalize(dir).y;
        vec3 c=mix(horizon,mid,smoothstep(-.06,.125,y));
        c=mix(c,top,smoothstep(.04,.42,y));
        vec3 moonlight=mix(moonA,moonB,smoothstep(-.08,.23,y));
        if(night<.5){gl_FragColor=vec4(c,1.);return;}
        vec2 st=vec2(atan(dir.x,dir.z),asin(y))*53.;
        float star=fract(sin(dot(floor(st),vec2(12.9898,78.233)))*43758.5453);
        float wave=.23+.04*sin(dir.x*.008+dir.z*.01);
        moonlight+=aurora*vec3(.01,.21,.22)*(1.-smoothstep(.01,.48,abs(y-wave)*4.))*smoothstep(.08,.21,y);
        float sparkle=1.-smoothstep(.018,.113,length(fract(st)-.5));
        moonlight+=step(.955,star)*sparkle*smoothstep(.025,.23,y)*.86;
        gl_FragColor=vec4(mix(c,moonlight,night),1.);
      }`
  }));
  dome.renderOrder=-2;
  const patches=[];
  for(let n=0;n<7;n++){
    const t=texture(1024,320,(c,w,h)=>{
      let g=c.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'white');g.addColorStop(.7,'#fcfeff');g.addColorStop(1,'#bae7fc');
      c.fillStyle=g;
      for(let i=0;i<13;i++){
        const x=100+i*67;
        const r=(.53+.47*Math.sin(PI*i/12))*(61+Math.random()*82);
        c.beginPath();c.ellipse(x,249-r*.64,r*1.12,r,0,0,TAU);c.fill();
      }
      c.beginPath();c.ellipse(512,253,499,34,0,0,TAU);c.fill();
    });
    patches.push(new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false,opacity:.96}));
  }
  const cloudGroup=new T.Group();scene.add(cloudGroup);
  for(let j=0;j<39;j++){
    const a=j*2.4,s=40+Math.random()*105;
    const cloud=new T.Sprite(patches[j%7]);
    cloud.position.set(Math.cos(a)*285,8+Math.pow(Math.random(),1.9)*95,Math.sin(a)*285);
    cloud.scale.set(s,s*.3125,1);cloud.renderOrder=-1;cloudGroup.add(cloud);
  }
  return (camera,t,night,cfg)=>{
    const u=dome.material.uniforms;
    u.aurora.value=cfg.aurora||0;
    u.horizon.value.set(...cfg.sky[0]);u.mid.value.set(...cfg.sky[1]);u.top.value.set(...cfg.sky[2]);
    u.moonA.value.set(...cfg.moon[0]);u.moonB.value.set(...cfg.moon[1]);
    if(dome.material.uniforms.night.value!==Number(night)){
      dome.material.uniforms.night.value=Number(night);
      for(const mat of patches){mat.color.set(night?0x8870ce:0xffffff);mat.opacity=night?.27:.96}
    }
    dome.position.copy(camera.position);cloudGroup.position.copy(camera.position);cloudGroup.rotation.y=t*.0016};
}
function buildRoad(scene,track,theme='christmas'){
  const cfg=themeOf(theme),winter=cfg.winter;
  const {at,length}=track;
  const tile=texture(1024,1024,(c,w,h)=>{
    let seed=12024;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    if(!winter){
      const z=c.createImageData(w,h),data=z.data;
      for(let i=0;i<data.length;i+=4){
        const v=(random()-.5)*19;
        data[i]=cfg.tile[0]+v;data[i+1]=cfg.tile[1]+v;data[i+2]=cfg.tile[2]+v;data[i+3]=255;
      }
      c.putImageData(z,0,0);
      for(let i=0;i<1100;i++){
        c.fillStyle=i%2?'#52618418':'#aecaff20';
        c.fillRect(random()*1024,random()*1024,random()*3,random()*13);
      }
      for(let i=0;i<2;i++){
        c.fillStyle='#fffcef';c.fillRect(i?979:35,0,11,h);
        c.fillStyle='#eefaffc6';c.fillRect(i?677:339,0,8,307);
        c.fillStyle='#25346013';c.fillRect(i?999:0,0,25,h);
      }
      return;
    }
    // 蓝冰中封住的颗粒、交错划痕和两边的浮雪。
    const z=c.createImageData(w,h),data=z.data;
    for(let i=0;i<data.length;i+=4){
      const x=(i/4)%w,y=Math.floor(i/4/w),f=y/h*TAU;
      const d=Math.min(x,w-x);
      const bank=Math.max(0,1-d/(147+14*Math.sin(f*4)+9*Math.cos(f*9)+random()*14));
      const v=4*Math.sin(f*2+x*.069)+4*Math.cos(x*.067)+Math.sin(x*.165+f*5)*2+(random()-.5)*13;
      data[i]=135+v+96*bank;data[i+1]=185+v+59*bank;data[i+2]=222+v+32*bank;data[i+3]=255;
    }
    c.putImageData(z,0,0);
    c.lineCap='round';
    for(let i=0;i<540;i++){
      const x=random()*w,y=random()*h,stretch=14+random()**4*345;
      const shift=(random()-.5)*stretch*.19;
      c.strokeStyle=['#ecffff20','#4f85ad1c','#c8fcff42'][i%3];c.lineWidth=.35+random()*1.54;
      c.beginPath();
      for(const v of [-h,0,h]){
        c.moveTo(x,y+v);c.quadraticCurveTo(x+shift*.8,y+v+stretch*.33,x+shift,y+v+stretch);
      }
      c.stroke();
    }
    for(let i=0;i<2800;i++){
      const x=i<1000?random()*w:Math.abs(i%2*w-random()**2*125);
      c.fillStyle=i%3?'#e9ffff77':'#ffffff45';
      c.beginPath();c.arc(x,random()*h,.3+random()**2*2.4,0,TAU);c.fill();
    }
    for(let i=0;i<2;i++){
      c.fillStyle='#fffefabe';c.fillRect(i?977:39,0,8,h);
      c.fillStyle='#ffffff5b';c.fillRect(i?679:341,0,5,267);
      // 冰面边缘的雪花路标。
      c.save();c.translate(i?935:89,500);
      c.strokeStyle='#edfaffca';c.lineWidth=4.8;c.scale(1,1.48);
      for(let j=0;j<6;j++){
        c.beginPath();c.moveTo(0,0);c.lineTo(0,-36);c.moveTo(-9,-27);c.lineTo(0,-19);c.lineTo(9,-27);c.stroke();c.rotate(PI/3);
      }
      c.restore();
    }
  });
  const red=texture(64,256,(c,w,h)=>{c.fillStyle='#fffdf4';c.fillRect(0,0,w,h);c.fillStyle=cfg.curb;c.fillRect(0,0,w,h/2)});
  const rails=texture(64,256,(c,w,h)=>{c.fillStyle='#fafcff';c.fillRect(0,0,w,h);c.fillStyle=cfg.rail;c.fillRect(0,0,w,h/2);c.fillStyle=cfg.railEdge;c.fillRect(0,0,9,h);c.fillStyle=cfg.railInner;c.fillRect(53,0,11,h)});
  for(const tex of [tile,red,rails])tex.wrapT=T.RepeatWrapping;
  function band(a,b,y1,y2,color,map=null,repeat=8,cast=false){
    const p=[],uv=[],indices=[],N=Math.ceil(length/1.5);
    for(let i=0;i<=N;i++){
      const d=i/N*length,l=at(d,a,y1),r=at(d,b,y2);
      p.push(l.x,l.y,l.z,r.x,r.y,r.z);const v=i/N*Math.round(length/repeat);
      uv.push(0,v,1,v);
      if(i===N)break;
      let n=i*2;
      if(a<b)indices.push(n,n+1,n+2,n+1,n+3,n+2);
      else indices.push(n,n+2,n+1,n+1,n+2,n+3);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    const m=mesh(scene,g,lit(color,{map,side:T.DoubleSide}));m.receiveShadow=true;m.castShadow=cast;
  }
  band(-7.6,7.6,0,0,0xffffff,tile,10);
  for(const dir of [-1,1]){
    band(dir*7.25,dir*7.96,.01,.09,0xffffff,red,4.4);
    band(dir*7.94,dir*7.94,-.04,.79,0xffffff,rails,8,true);
    band(dir*7.94,dir*8.31,.79,.79,0xf8fcff);
    band(dir*8.31,dir*8.31,-.1,.79,cfg.railSide);
    band(dir*7.51,dir*14,-.06,-.1,cfg.bands[0]);
    band(dir*14,dir*17,-.1,-.84,cfg.bands[1]);
    band(dir*17,dir*20,-.84,-3,cfg.bands[2]);
    band(dir*20,dir*20,-3,-11,cfg.bands[3]);
  }
  if(theme==='normal'){
    // 海边桥段：路面高程超过 3.2 米处立桥墩入海，墩顶横梁托住路面。
    const pierMat=lit(0xe8e2f5),capMat=lit(cfg.arch);
    for(let d=18;d<length;d+=36){
      const c=at(d);if(c.y<3.2)continue;
      const g=locate(new T.Group(),c);scene.add(g);
      for(const side of [-1,1]){
        const pier=mesh(g,new T.CylinderGeometry(1.05,1.3,c.y+2.6,10),pierMat,side*5.4,-(c.y+2.6)/2+.4,0);
        pier.castShadow=true;
      }
      const cap=mesh(g,cube,capMat,0,-.55,0);cap.scale.set(14.6,.7,1.6);
    }
  }
  const checker=texture(1024,128,(c,w,h)=>{
    for(let i=0;i<32;i++)for(let j=0;j<4;j++){
      c.fillStyle=(i+j)%2?'#fffaf2':'#23365f';
      c.fillRect(i*32,j*32,32,32);
    }
  });
  const line=locate(new T.Group(),at(14,0,.025));scene.add(line);
  const mat=lit(0xffffff,{map:checker});
  const flag=mesh(line,plane,mat);flag.rotation.x=-PI*.5;flag.scale.set(14.6,1.825,1);flag.receiveShadow=true;
  const arch=locate(new T.Group(),at(14));scene.add(arch);
  const box=(parent,w,h,d,mat,x,y,z)=>{
    const m=mesh(parent,cube,mat,x,y,z);m.scale.set(w,h,d);m.castShadow=true;return m;
  };
  const blue=lit(cfg.arch),white=lit(0xffffff),gold=lit(0xffc128);
  for(const dir of [-1,1]){
    box(arch,.88,7.1,.95,blue,dir*8.5,3.55,0);
    box(arch,1.09,2.55,1.1,white,dir*8.5,1.27,0);
    box(arch,1.17,.46,1.2,gold,dir*8.5,2.6,0);
    box(arch,1.07,.75,.96,blue,dir*8.5,7.7,0);
    box(arch,4,.22,.62,white,dir*7.1,5.47,0).rotation.z=dir*-.62;
    for(let i=0;i<4;i++)box(arch,.65,.19,.99,gold,dir*8.5,3.1+i*.62,.01);
  }
  box(arch,18.4,2.15,.9,blue,0,7,0);
  box(arch,18.5,.16,1,gold,0,8.1,0);
  let illuminate=()=>{};
  if(cfg.lamps){
    if(winter)box(arch,18.66,.27,1.07,white,0,8.29,0);
    const lamps=[],cord=[];
    for(let i=-36;i<=36;i++){
      const x=i*.25, y=5.89-.46*Math.abs(Math.sin(x*PI/4.5));
      cord.push(new V(x,y,.13));
      if(i%2===0)lamps.push([x,y-.1,.13,.137]);
    }
    mesh(arch,new T.TubeGeometry(new T.CatmullRomCurve3(cord),96,.036,5,false),lit(0x125453));
    const bulbs=new T.InstancedMesh(new T.SphereGeometry(.104,10,8),basic(0xffdf82),lamps.length);
    const matrix=new T.Matrix4().makeScale(1,1.36,1);
    lamps.forEach(([x,y,z],i)=>bulbs.setMatrixAt(i,matrix.setPosition(x,y,z)));
    arch.add(bulbs);
    illuminate=TingyeWinter.lights(arch,lamps);
  }
  box(arch,18.6,.15,1,white,0,5.96,0);
  const sign=texture(2048,256,(c,w,h)=>{
    c.fillStyle=cfg.sign;c.fillRect(0,0,w,h);
    for(let i=0;i<7;i++)for(let j=0;j<4;j++){
      c.fillStyle=(i+j)%2?'#fff':cfg.signCheck;c.fillRect(i*64,j*64,64,64);c.fillRect(w-(i+1)*64,j*64,64,64);
    }
    c.font='bold 131px Arial,"PingFang SC",sans-serif';c.textAlign='left';c.fillStyle='#fff';c.fillText('听页 Tingye',w/2-288,171);
    c.save();c.translate(w/2-469,45);c.scale(4,4);
    c.strokeStyle='#fff';c.lineWidth=3.4;c.lineCap='round';c.stroke(new Path2D('M8 16v8m6-15v22m6-18v14m6-16v18m6-13v8'));c.restore();
  });
  mesh(arch,plane,basic(0xffffff,{map:sign}),0,7,.46).scale.set(18.4,1.94,1);
  const arrow=texture(256,128,(c,w,h)=>{
    c.fillStyle='#3c2c77';c.fillRect(0,0,w,h);c.strokeStyle='#ffdb17';c.lineWidth=26;
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(i*78+24,12);c.lineTo(i*78+68,64);c.lineTo(i*78+24,116);c.stroke()}
  });
  const arrowMat=basic(0xffffff,{map:arrow});
  let prev=-100;
  for(let d=23;d<length;d+=4){
    const k=track.turn(d);if(Math.abs(k)<.013||d-prev<11||track.ramps.some(r=>Math.abs(d-r.d)<10))continue;
    prev=d;
    const side=-Math.sign(k),row=locate(new T.Group(),at(d,side*8.7));scene.add(row);
    row.rotation.y-=side*1.06;
    box(row,.12,1.48,.12,blue,0,.72,0);
    const m=mesh(row,plane,arrowMat,0,1.76,0);m.scale.set(-side*2.95,1.42,1);
  }
  return illuminate;
}
// 触屏设备只合并一次同类装饰。每帧复用矩阵和包围球，视野变化时才更新实例缓冲。
function sceneryInstances(scene,props,placements){
  const groups=[];
  for(const [name,matrices] of placements){
    const model=batch(scene,[props[name]],matrices.length);
    model.geometry.computeBoundingSphere();
    model.frustumCulled=false;
    model.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const bounds=matrices.map(matrix=>model.geometry.boundingSphere.clone().applyMatrix4(matrix));
    groups.push({model,matrices,bounds,visible:[]});
  }
  const view=new T.Frustum(),projection=new T.Matrix4(),horizon=new T.Plane();
  return (camera,fog)=>{
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // FogExp2 用相机空间深度计算浓度。包围球整体被雾遮挡 99% 后省略绘制。
    camera.getWorldDirection(horizon.normal);
    horizon.constant=-horizon.normal.dot(camera.position)-Math.sqrt(Math.log(100))/fog.density;
    for(const {model,matrices,bounds,visible} of groups){
      let count=0,changed=false;
      for(let i=0;i<matrices.length;i++){
        if(!view.intersectsSphere(bounds[i])||horizon.distanceToSphere(bounds[i])>0)continue;
        if(visible[count]!==i){
          model.setMatrixAt(count,matrices[i]);visible[count]=i;changed=true;
        }
        count++;
      }
      model.visible=count>0;model.count=count;
      if(changed)model.instanceMatrix.needsUpdate=true;
    }
  };
}
function recolorProps(props,cfg){
  if(cfg.greenHue===undefined&&!cfg.dim)return props;
  const out={},cache=new Map(),col=new T.Color(),hsl={};
  for(const name in props){
    const copy=props[name].clone();
    copy.traverse(m=>{
      if(!m.isMesh||!m.material.color)return;
      const hex=m.material.color.getHex();
      if(!cache.has(hex)){
        col.setHex(hex);col.getHSL(hsl);
        if(cfg.greenHue!==undefined&&hsl.s>.22&&hsl.h>.16&&hsl.h<.5)col.setHSL(cfg.greenHue,hsl.s,hsl.l);
        if(cfg.dim)col.multiplyScalar(cfg.dim);
        cache.set(hex,lit(col.getHex()));
      }
      m.material=cache.get(hex);
    });
    copy.updateMatrixWorld(true);out[name]=copy;
  }
  return out;
}
function world(scene,track,theme,mobile){
  const cfg=themeOf(theme),winter=cfg.winter;
  const props=recolorProps(winter?makeCoastProps():makeSummerProps(),cfg),data=new Map(),glow=[];
  const placements=new Map(),transform=new T.Object3D();
  let seed=2027,landmarks=true;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // 固定地标按旧赛道坐标摆放，新赛道形状下先量与中心线距离，太近就跳过防压路。
  const centerline=[];
  for(let d=0;d<track.length;d+=10){const q=track.at(d);centerline.push([q.x,q.z]);}
  const clearOfRoad=(x,z,clear)=>centerline.every(([cx,cz])=>(cx-x)**2+(cz-z)**2>clear*clear);
  function add(source,x,y,z,scale=1,a=0){
    if(landmarks){
      x*=track.scale;z*=track.scale;
      if(source!=='balloon'){
        const clear=Array.isArray(scale)?20+Math.max(...scale)*.55:26;
        if(!clearOfRoad(x,z,clear))return false;
      }
    }
    const name=typeof source==='string'?source:null;
    const m=name?(mobile?transform:props[name].clone()):source;
    m.position.set(x,y,z);m.rotation.y=a;
    if(Array.isArray(scale))m.scale.set(...scale);else m.scale.setScalar(scale);
    if(winter&&name==='palm'){
      glow.push([x,y+scale*7.23,z,.358*scale]);
      for(let i=0;i<4;i++){
        const sa=a+i*PI/2;
        glow.push([x+scale*2*Math.sin(sa),y+scale*1.514,z+scale*2*Math.cos(sa),.13*scale]);
      }
    }else if(winter&&name==='light')glow.push([x,y+scale*15,z,scale*.93]);
    if(mobile&&name){
      if(!placements.has(name))placements.set(name,[]);
      m.updateMatrix();placements.get(name).push(m.matrix.clone());
    }else{
      const key=Math.floor(x/48)+','+Math.floor(z/48);
      if(!data.has(key))data.set(key,[]);
      data.get(key).push(m);
    }
    return true;
  }
  const stone=new T.IcosahedronGeometry(1,1);
  function hill(x,z,s,y=-4){
    const ok=add(new T.Mesh(stone,lit(cfg.hill[0])),x,y,z,[s*1.09,s*.42,s*.88]);
    if(ok)add(new T.Mesh(stone,lit(cfg.hill[1])),x,y+s*.08,z,[s,s*.42,s*.82]);
    return ok;
  }
  const peaks=cfg.peaks;
  for(let i=0;i<44;i++){
    const a=i*TAU/44,x=136+Math.cos(a)*(300+rand()*76),z=-115+Math.sin(a)*(315+rand()*100),s=26+rand()*54;
    add(new T.Mesh(stone,lit(peaks[i%4])),x,-13,z,[s,27+rand()*52,s*.94],a);
  }
  for(const [x,z,s] of [[-69,-58,19],[78,-67,21],[138,-217,26],[269,-102,22],[53,-184,18],[167,118,27],[331,51,23],[-44,-225,37],[228,-341,31],[-54,52,28]]){
    if(hill(x,z,s)){
      add('palm',x+5,-4+s*.44,z+4,1.6,rand()*TAU);
      add('pine',x-4,-4+s*.44,z-4,1.5,rand()*TAU);
    }
  }
  for(const [x,z,s] of [[136,-217,1.25],[331,52,1.5]])add('light',x,4.88,z,s);
  for(const [x,z] of [[-26,-46],[-37,-70],[46,-37],[146,-126],[8,-230],[264,24],[194,128],[287,-181],[-35,18]]){
    add('boat',x,-2.66,z,1+rand()*.42,rand()*TAU);
  }
  for(const [x,z,y,s] of [[-16,-121,10,1.22],[50,-133,27,1.4],[74,-242,22,1.4],[243,-229,25,1.3],[201,98,32,2],[-104,-8,28,1.65],[129,35,26,1.25]]){
    add('balloon',x,y,z,s,rand()*TAU);
  }
  landmarks=false;
  for(let d=0;d<track.length;d+=6){
    if(track.ramps.some(r=>Math.abs(d-r.d)<8))continue;
    const f=d/track.length;
    for(const side of [-1,1]){
      const put=(type,x,s=1,angle=rand()*TAU)=>{
        const p=track.at(d,side*x,-.12);
        add(type,p.x,p.y,p.z,s,-p.yaw+angle);
      };
      if(d%12===0&&d!==12||d===18){
        const k=(d/12+(side<0?0:2))%5;
        if(!winter)put('bush',9.7,.85+rand()*.5);
        else if(k===0||d===18)put('bush',9.735,.89+rand()*.34,-side*.9);
        else if(k===1||k===3)put('gifts',9.64,.86+rand()*.315,-side*.85);
        else if(d>24)put('rock',10.1,.72+rand()*.37);
      }
      const green=f>.28&&f<.59||f>.78&&f<.89;
      if(d%18===0&&!(d<65&&side===-1)&&!(d<36&&side===1)){
        if(!green&&rand()<.86){
          if(winter)put('palm',11.58,.86+rand()*.32,-side*.59);
          else put('palm',11.2,1+rand()*.36);
        }else if(winter||green||rand()<.35)put('pine',winter?11.64:11,1+rand()*.65);
      }
      if(d%36===6&&d>72&&rand()<(winter?.36:.34)){
        if(winter)put('pine',13.7,1.03+rand()*.42);
        else put('rock',11,1.2+rand()*.32);
      }
      if(theme==='sakura'?d%24===0&&d>40:side===-1&&d%24===0&&((f>.16&&f<.26)||(f>.48&&f<.55)||(f>.7&&f<.84)))put('house',12.7,1,1.1+rand()*.44);
      if(d%198===72&&d>135&&side===1)put('windmill',13.4,1.2,-.8);
    }
  }
  if(theme==='sakura'||theme==='maple'||theme==='desert'||theme==='night'){
    const disc=new T.CircleGeometry(1,10),ball=new T.SphereGeometry(1,10,8),post=new T.CylinderGeometry(.07,.09,1,6);
    const leafCol=theme==='sakura'?0xf9c6da:theme==='maple'?0xe8763a:0x3fb6d9;
    for(let d=10;d<track.length;d+=12){
      for(const side of [-1,1]){
        const p=track.at(d,side*9.6,-.04);
        if(theme==='night'){
          if(d%24===10){
            const pole=new T.Group();
            mesh(pole,post,lit(0x2c2a5e),0,1.5,0).scale.y=3;
            mesh(pole,ball,basic(0xffda6b),0,3.25,0).scale.set(.42,.52,.42);
            mesh(pole,ball,basic(side<0?0xff6b9d:0x51d8ff),0,2.45,0).scale.set(.3,.36,.3);
            add(pole,p.x,p.y,p.z,1,-p.yaw);
            glow.push([p.x,p.y+3.25,p.z,.5]);
          }
        }else if(theme==='desert'){
          if(d%36===10){
            const cactus=new T.Group(),green=lit(0x3e9e5f);
            mesh(cactus,new T.CylinderGeometry(.34,.42,2.6,8),green,0,1.3,0);
            mesh(cactus,new T.CylinderGeometry(.2,.24,1.1,8),green,.62,1.7,0);
            mesh(cactus,new T.CylinderGeometry(.18,.22,.9,8),green,-.58,1.45,0);
            add(cactus,p.x,p.y,p.z,.9+rand()*.5,rand()*TAU);
          }
          if(side===1&&d%96===46){
            const pond=new T.Mesh(disc,basic(leafCol));
            pond.rotation.x=-PI/2;add(pond,p.x,p.y+.02,p.z,[3.4,1,2.2],-p.yaw);
          }
        }else{
          const petal=new T.Mesh(disc,lit(leafCol));
          petal.rotation.x=-PI/2;add(petal,p.x,p.y+.03,p.z,[1.5+rand(),1,1+rand()*.7],rand()*TAU);
          if(d%36===22){
            const canopy=new T.Group();
            mesh(canopy,post,lit(0x7a5230),0,1.6,0).scale.y=3.2;
            mesh(canopy,ball,lit(theme==='sakura'?0xf7a8c4:0xe8763a),0,3.9,0).scale.set(1.7,1.35,1.7);
            mesh(canopy,ball,lit(theme==='sakura'?0xfbd0e0:0xf0a13e),.9,3.3,.4).scale.set(1.1,.9,1.1);
            const q=track.at(d,side*11.4,-.1);add(canopy,q.x,q.y,q.z,1+rand()*.4,rand()*TAU);
          }
        }
      }
    }
  }
  for(const [d,x,name,scale] of [[29,-11,'palm',1.1],[52,-13,'light',.55],[34,12,'palm',1.18],[64,12,'house',1.06],[83,12,'house',1],[102,12,'palm',1.1]]){
    const p=track.at(d,x);add(name,p.x,p.y-.14,p.z,scale,-p.yaw-(name==='house'?.75:.05));
  }
  for(const a of data.values())batch(scene,a);
  const seaTex=texture(1024,1024,(c,w,h)=>{
    c.fillStyle=cfg.sea;c.fillRect(0,0,w,h);
    for(let i=0;i<340;i++){
      c.fillStyle=['#62ecf7','#86f2f7','#29bde6','#3adeeb','#e4ffff'][i%5];
      const x=rand()*w,y=rand()*h,d=9+rand()*43;
      c.beginPath();c.ellipse(x,y,d,1+rand()*2,.03,0,TAU);c.fill();
    }
  });
  seaTex.wrapS=seaTex.wrapT=T.RepeatWrapping;seaTex.repeat.set(22,22);
  const sea=mesh(scene,plane,basic(0xffffff,{map:seaTex}),135,-2.64,-113);sea.scale.set(1300,1300,1);sea.rotation.x=-PI/2;
  return {sea,villageLights:cfg.lamps?TingyeWinter.lights(scene,glow,.87):()=>{},
    updateScenery:mobile?sceneryInstances(scene,props,placements):null};
}

function makeItems(parent){
  const coin=new T.Group(),pad=new T.Group(),cone=new T.Group();
  const gold=lit(0xffb300),white=lit(0xfffcef),orange=lit(0xff5823);
  mesh(coin,new T.CylinderGeometry(.52,.52,.13,24),gold).rotation.x=PI/2;
  const face=texture(160,160,c=>{
    c.fillStyle='#fff59c';c.beginPath();c.arc(80,80,80,0,TAU);c.fill();
    c.fillStyle='#ffa020';c.beginPath();c.arc(80,80,68,0,TAU);c.fill();
    c.fillStyle='#ffcd12';c.beginPath();c.arc(80,84,65,0,TAU);c.fill();
    c.fillStyle='#fffad6';c.fill(new Path2D('M80 21 L99 60 143 65 110 95 119 137 80 116 41 137 50 95 17 65 61 60Z'));
  });
  for(const side of [-1,1])mesh(coin,new T.CircleGeometry(.523,24),basic(0xffffff,{map:face,side:T.DoubleSide}),0,0,.071*side);
  const arrow=texture(256,256,c=>{
    c.fillStyle='#007fe8';c.fillRect(0,0,256,256);
    c.fillStyle='#32faff';c.fillRect(6,5,244,246);
    c.fillStyle='#0d89fb';c.fillRect(16,5,224,246);
    for(let i=0;i<3;i++){c.fillStyle=i===0?'white':'#7fffff';c.fill(new Path2D('M28 60 128 12 228 60V98L128 51 28 98Z'));c.translate(0,71)}
  });
  const ground=mesh(pad,plane,basic(0xffffff,{map:arrow}));ground.scale.set(3.8,5,1);ground.rotation.x=-PI/2;
  mesh(cone,cube,orange,0,.085).scale.set(1.04,.16,1.04);
  for(let i=0;i<5;i++)mesh(cone,new T.CylinderGeometry(.38-i*.075,.455-i*.075,.237,12),i%2?white:orange,0,.28+i*.236);
  return {coin,cone,pad};
}
function effects(scene,getTrack,camera){
  const sparkle=texture(128,128,c=>{
    const form=new Path2D('M64 3 Q72 54 119 64 Q72 74 64 125 Q56 74 9 64 Q56 54 64 3Z');
    c.shadowColor='#ffffffd0';c.shadowBlur=8;c.fillStyle='white';c.fill(form);
  });
  const mat=basic(0xffffff,{map:sparkle,transparent:true,depthWrite:false});
  const parts=new T.InstancedMesh(plane,mat,96),arr=[],dummy=new T.Object3D(),color=new T.Color();
  parts.frustumCulled=false;parts.count=0;scene.add(parts);
  function spawn(s,x,h,d,c){
    const pos=getTrack().at(s.d+d,s.x+x,h);
    arr.push({p:new V(pos.x,pos.y,pos.z),v:new V((Math.random()-.5)*8,Math.random()*6+1,(Math.random()-.5)*8),c,
      t:.3+Math.random()*.19,size:.1+Math.random()*.195});
  }
  return {
    clear(){arr.length=parts.count=0},
    hit(s,side){
      for(let j=0;j<26;j++)spawn(s,side*.86,.43,Math.random()*1.6-.8,[0xffc631,0x98efff,0xffec85,0xffffff][j%4]);
    },
    update(dt){
      if(!arr.length)return;
      while(arr.length>96)arr.shift();
      for(let i=arr.length-1;i>=0;i--){
        let a=arr[i];a.t-=dt;
        if(a.t<=0){arr.splice(i,1);continue}
        a.v.y-=14*dt;a.p.addScaledVector(a.v,dt);
        dummy.position.copy(a.p);dummy.quaternion.copy(camera.quaternion);dummy.rotateZ(i+a.t*6);
        dummy.scale.setScalar(a.size*Math.min(1,a.t*6));dummy.scale.y*=1.23;dummy.updateMatrix();
        parts.setMatrixAt(i,dummy.matrix);parts.setColorAt(i,color.set(a.c));
      }
      parts.count=arr.length;parts.instanceMatrix.needsUpdate=true;if(parts.instanceColor)parts.instanceColor.needsUpdate=true;
    }
  };
}
window.KartScene=function(canvas,initialTrack,initialTheme='christmas',initialCar=null){
  let track=initialTrack; // 每主题独立赛道，setSeason 时换入
  const mobile=window.navigator?.maxTouchPoints>0||!!window.matchMedia?.('(any-pointer:coarse)').matches;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,540);
  const sun=new T.DirectionalLight(0xfff2db,2.12);
  const ambient=new T.HemisphereLight(0xf8fbff,0xffebeb,1.92);
  scene.add(ambient,sun,sun.target);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  // 触屏比赛保留车底投影，省去每帧重绘整条赛道的阴影贴图。
  sun.castShadow=!mobile;sun.shadow.mapSize.set(1536,1536);
  Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:95});
  sun.shadow.normalBias=.025;sun.shadow.bias=-.00024;sun.shadow.camera.updateProjectionMatrix();
  scene.fog=new T.FogExp2(0xb0edfc,mobile?.0071:.0062);
  const skyAt=sky(scene);

  const fx=effects(scene,()=>track,camera),templates=makeItems(scene),pieces=new T.Group();scene.add(pieces);
  const shadow=texture(128,128,c=>{
    const g=c.createRadialGradient(64,64,10,64,64,64);g.addColorStop(0,'#0b152eeb');g.addColorStop(.65,'#15213aba');g.addColorStop(1,'#18283d00');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  function vehicle(winter,color,number,lowDetail=false,style=null){
    const body=winter?makeSleigh({color,number,lowDetail}):makeKart({color,number,lowDetail,...style});
    body.traverse(m=>{if(m.isMesh&&!m.material.transparent)m.castShadow=true});
    const base=new T.Group();base.add(body);
    const shade=mesh(base,plane,basic(0xffffff,{map:shadow,transparent:true,depthWrite:false}),0,.027);
    shade.rotation.x=-PI*.5;shade.scale.set(winter?2.63:3.03,winter?3.85:3.72,1);
    return {base,body,shade};
  }
  function playerVehicle(theme,lowDetail){
    const cfg=themeOf(theme),winter=cfg.winter;
    const actor=winter?vehicle(true,cfg.player,7,lowDetail)
      :vehicle(false,carStyle.color,7,lowDetail,carStyle);
    if(winter)actor.fairyLights=TingyeWinter.lights(actor.body,actor.body.userData.lights,.76);
    return actor;
  }

  // 对手加速时亮起短尾焰。
  const plumes=texture(128,256,(c,w,h)=>{
    let g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#fffce1');g.addColorStop(.15,'#89fbff');g.addColorStop(.52,'#38c9ffca');g.addColorStop(1,'#7653ff00');
    c.fillStyle=g;c.shadowBlur=20;c.shadowColor='#00c4ff';
    c.fill(new Path2D('M45 0 Q4 54 64 256 Q124 54 83 0Z'));
  });
  const jetMat=basic(0xffffff,{map:plumes,transparent:true,depthWrite:false,side:T.DoubleSide});
  // 首次进入相应赛道才建立道路、对手和粒子池。两套外观共用镜头和渲染器。
  function makeCourse(theme){
    const cfg=themeOf(theme),winter=cfg.winter;
    const group=new T.Group();
    // 追车视角下用精简车模，车库近景仍保留高清细节和表情。
    const driver=mobile?playerVehicle(theme,true):kit.player;
    const bots=[vehicle(winter,0x05b8bf,2,true),vehicle(winter,0xf9a325,5,true),vehicle(winter,cfg.bot3,9,true)];
    for(const b of bots){
      group.add(b.base);
      b.exhaust=new T.Group();b.body.add(b.exhaust);
      for(const side of [-1,1]){
        const fan=mesh(b.exhaust,plane,jetMat,side*(winter?.684:.333),winter?.17:.28,winter?2.67:2.72);
        fan.rotation.x=-PI*.5;fan.scale.set(winter?1.04:.72,2.74,1);
      }
    }
    const jumpLights=buildSleighJumps(group,track);
    const scenery=world(group,track,theme,mobile);
    const archLights=buildRoad(group,track,theme);
    const snow=winter?TingyeWinter.flakes(group,true,mobile):null;
    const trail=makeSleighTrail(group,track,winter);
    return {group,bots,driver,...scenery,archLights,snow,trail,jumpLights};
  }
  const stars=new T.Group();stars.visible=false;
  const starTex=texture(128,128,c=>{
    c.beginPath();
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5-Math.PI/2,r=j%2?28:59;
      c.lineTo(64+r*Math.cos(a),64+r*Math.sin(a));
    }
    c.closePath();c.fillStyle='#ffe529';c.strokeStyle='#fff4a8';c.lineWidth=7;c.stroke();c.fill();
  });
  const spark=new T.SpriteMaterial({map:starTex,transparent:true,depthWrite:false});
  for(let i=0;i<5;i++){
    const sp=new T.Sprite(spark);
    sp.position.set(Math.cos(i*TAU/5)*.85,2.964+Math.sin(i*TAU/5)*.14,Math.sin(i*TAU/5)*.85);
    sp.scale.setScalar(.36);stars.add(sp);
  }
  // 首页用独立灯光展示所选载具。按装饰层的实际边界定位，横竖屏共享一个相机。
  const gallery=new T.Scene(),art=document.getElementById('artwork');
  const tailLight=new T.PointLight(0xdad9ff,0,6,1.5);scene.add(tailLight);
  const fill=new T.HemisphereLight(0xfffcff,0xe2dbff,2.22);
  const key=new T.DirectionalLight(0xfff6ed,2.15),rim=new T.DirectionalLight(0xdad0ff,.94);
  key.position.set(-3,6,4);rim.position.set(1,4,-6);
  key.castShadow=true;key.shadow.mapSize.setScalar(mobile?512:1024);
  Object.assign(key.shadow.camera,{left:-2.3,right:2.3,bottom:-2.3,top:2.3,near:.4,far:14});
  key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0003;key.shadow.normalBias=.012;
  gallery.add(fill,key,rim);
  const backdrop=TingyeWinter.backdrop();
  const top=mesh(gallery,new T.CylinderGeometry(1.855,1.89,.055,96),lit(0xffffff),0,-.038);
  const stand=mesh(gallery,new T.CylinderGeometry(1.89,1.86,.108,96),lit(0xb9acff),0,-.119);
  const band=mesh(gallery,new T.CylinderGeometry(1.866,1.849,.033,96),lit(0x9b85fc),0,-.186);
  top.receiveShadow=true;
  const ring=mesh(gallery,new T.RingGeometry(1.66,1.665,120),basic(0xc7bafc),0,-.009);
  ring.rotation.x=-PI/2;
  const softShadow=texture(512,512,c=>{
    const g=c.createRadialGradient(256,256,20,256,256,256);
    g.addColorStop(0,'#45299190');g.addColorStop(.5,'#573cbf64');g.addColorStop(.82,'#7058df1d');g.addColorStop(1,'#6540d400');
    c.fillStyle=g;c.fillRect(0,0,512,512);
  });
  const floating=mesh(gallery,plane,basic(0xffffff,{transparent:true,depthWrite:false,map:softShadow}),0,-.265,.16);
  floating.scale.set(5.6,6.15,1);floating.rotation.x=-PI/2;

  // 车道门：四道彩色门横跨赛道，门牌写选项，地面彩带标出每道车道。
  const laneColors=[0x2fb9ff,0xffb02e,0x51d88a,0xff6b9d];
  const laneCss=['#2fb9ff','#ffb02e','#51d88a','#ff6b9d'];
  const gateGroup=new T.Group();gateGroup.visible=false;scene.add(gateGroup);
  const gatePanels=[],gateStrips=[],gatePosts=[];
  for(let lane=0;lane<4;lane++){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=360;
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    const holder=new T.Group();gateGroup.add(holder);
    const frame=mesh(holder,cube,basic(laneColors[lane],{fog:false}),0,0,-.07);frame.scale.set(3.14,2.34,.12);
    const panel=mesh(holder,plane,basic(0xffffff,{map:tex,fog:false}),0,0,0);panel.scale.set(3,2.1,1);
    gatePanels.push({holder,frame,panel,canvas,tex});
    for(let seg=0;seg<6;seg++){
      const strip=mesh(gateGroup,plane,basic(laneColors[lane],{transparent:true,opacity:.24,depthWrite:false,fog:false}));
      strip.scale.set(3.05,6.2,1);gateStrips.push({strip,lane,seg});
    }
  }
  for(let i=0;i<5;i++){
    const post=mesh(gateGroup,cube,basic(0x4a3f8f,{fog:false}));post.scale.set(.2,4.3,.2);gatePosts.push(post);
  }
  const gateBeam=mesh(gateGroup,cube,basic(0x4a3f8f,{fog:false}));gateBeam.scale.set(13.4,.38,.3);
  let gateKey='';
  function drawGatePanel(lane,text,pic){
    const {canvas,tex}=gatePanels[lane],c=canvas.getContext('2d');
    c.clearRect(0,0,512,360);
    c.fillStyle='#fffdf5';c.fillRect(0,0,512,360);
    c.strokeStyle=laneCss[lane];c.lineWidth=26;c.strokeRect(13,13,486,334);
    c.fillStyle=laneCss[lane];c.beginPath();c.arc(62,62,38,0,TAU);c.fill();
    c.fillStyle='#fff';c.font='900 52px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText(String(lane+1),62,66);
    c.fillStyle='#2c2456';
    if(pic){
      c.font='900 150px system-ui,sans-serif';c.fillText(String(lane+1),256,190);
      c.font='700 44px system-ui,sans-serif';c.fillStyle='#6a5fa8';c.fillText('看图选这道',256,300);
    }else{
      let size=text.length<=4?118:text.length<=7?94:text.length<=11?72:text.length<=16?56:44;
      const lines=[];
      const wrap=()=>{
        lines.length=0;c.font='800 '+size+'px system-ui,sans-serif';
        let line='';
        for(const ch of text){
          if(line&&c.measureText(line+ch).width>420){lines.push(line);line=ch}else line+=ch;
        }
        if(line)lines.push(line);
      };
      wrap();
      while(lines.length>3&&size>34){size-=8;wrap()}
      c.font='800 '+size+'px system-ui,sans-serif';
      const lh=size*1.18,y0=192-(lines.length-1)*lh/2;
      lines.forEach((line,i)=>c.fillText(line,256,y0+i*lh));
    }
    tex.needsUpdate=true;
  }
  function updateGate(s){
    const gate=s&&s.gate<s.level.gates.length?s.level.gates[s.gate]:null;
    if(!gate||s.promptGate!==s.gate){gateGroup.visible=false;return}
    gateGroup.visible=true;
    const q=gate.question,key=s.gate+'|'+gate.laneOptions.join(',')+'|'+q.kind+'|'+q.word.en;
    if(key!==gateKey){
      gateKey=key;
      for(let lane=0;lane<4;lane++){
        const opt=q.options[gate.laneOptions[lane]];
        drawGatePanel(lane,q.kind==='en'?opt.en:opt.zh,q.kind==='pic');
      }
    }
    const centers=[-4.8,-1.6,1.6,4.8],here=Math.max(0,Math.min(3,Math.floor((s.x+6.4)/3.2)));
    for(let lane=0;lane<4;lane++){
      const g=gatePanels[lane];
      locate(g.holder,track.at(gate.z,centers[lane],2.85));
      const on=lane===here;
      g.panel.scale.set(on?3.18:3,on?2.22:2.1,1);
      g.frame.material.color.set(on?0xffffff:laneColors[lane]);
    }
    for(const {strip,lane,seg} of gateStrips){
      locate(strip,track.at(gate.z-3.1-seg*6.2,centers[lane],.07));
      strip.rotateX(-PI/2);
      strip.material.opacity=lane===here?.52:.22;
    }
    gatePosts.forEach((post,i)=>locate(post,track.at(gate.z,-6.4+i*3.2,2.15)));
    locate(gateBeam,track.at(gate.z,0,4.35));
  }
  let race=null,zoom=0,take=0,screen={w:0,h:0},greetAt=-100,lighting;
  const drag=window.KartDrag?KartDrag.create():{yaw:0,pitch:0,start(){},move(){},end(){},tick(){},reset(){}};
  const kits=new Map();
  let theme,winter,kit,player,course=null;
  let carStyle=initialCar||{id:'default',color:0x7654eb};
  const kitKey=()=>winter?'christmas':theme+'|'+carStyle.id;
  function setSeason(next,nextTrack){
    if(typeof next==='boolean')next=next?'christmas':'normal';
    if(!THEMES[next])next='christmas';
    if(nextTrack)track=nextTrack;
    if(race||theme===next&&kit&&kitKey()===kit.key)return;
    if(kit){
      gallery.remove(kit.display,kit.player.base);
      if(course)scene.remove(course.group);
    }
    theme=next;winter=themeOf(theme).winter;
    const key=kitKey();
    if(!kits.has(key)){
      const actor=playerVehicle(theme,false);
      const display=new T.Group();
      const props={player:actor,display,key};
      if(winter){
        props.flurry=TingyeWinter.flakes(display,false);
        props.displayLights=TingyeWinter.lights(display,makeSnowDisplay(display));
      }
      kits.set(key,props);
    }
    kit=kits.get(key);player=kit.player;
    course=kit.course;
    player.base.add(stars);stars.visible=false;
    stars.position.y=0;
    gallery.add(kit.display,player.base);
    greetAt=-100;lighting=undefined;drag.reset();
  }
  function setCar(style){
    if(!style||style.id===carStyle.id)return;
    carStyle=style;drag.reset();
    if(!race&&theme)setSeason(theme);
  }
  setSeason(initialTheme);
  function setTheme(night){
    if(lighting===night)return;lighting=night;
    top.material.color.set(winter?(night?0xb2b8f4:0xe5edff):(night?0x453976:0xe5deff));
    stand.material.color.set(winter?(night?0x5c3ea8:0x8065d7):(night?0x6954bc:0xbdb1fb));
    band.material.color.set(winter?(night?0xffaa4c:0xf7a632):(night?0x9d79f5:0x9a86ee));
    ring.material.color.set(winter?(night?0xffffff:0xffcc74):(night?0xa18df9:0xc1b2f9));
    fill.color.set(night?0xdedbff:0xfffcff);fill.groundColor.set(night?0xc0b2ff:0xe3dcff);
    key.intensity=night?1.55:2.08;
    rim.intensity=night?1.86:.82;
    sun.color.set(night?0xd0c7ff:0xfff5ef);sun.intensity=night?1.08:2.08;
    ambient.color.set(night?0xb2bafa:0xf8fbff);ambient.groundColor.set(night?0xcfabed:0xf5eaff);
    ambient.intensity=night?(winter?1.82:1.55):2.02;tailLight.intensity=night?(winter?5.6:5):0;
    scene.fog.color.set(themeOf(theme).fog[night?1:0]);
    course?.sea.material.color.set(themeOf(theme).seaTint[night?1:0]);
  }
  // 比赛时 HUD 频繁变化。只在画布实际变化或主动刷新时读取布局。
  let sizeDirty=true,compact=false,sampleTime=0,sampleFrames=0;
  // 仅在比赛时持续低于约 28 帧才再降低一档分辨率，避免单帧卡顿或切屏触发。
  // 同一场比赛只切换一次，仪表盘和答题界面始终以原生分辨率显示。
  function fitPerformance(dt){
    if(!mobile||!race||compact||!dt||race.phase!=='running')return;
    sampleTime+=dt;sampleFrames++;
    if(sampleTime<1.6)return;
    if(sampleFrames/sampleTime<28){compact=true;sizeDirty=true}
    sampleTime=sampleFrames=0;
  }
  const sizeObserver=window.ResizeObserver&&new ResizeObserver(()=>{sizeDirty=true});
  sizeObserver?.observe(canvas);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    sizeDirty=false;
    const ratio=Math.min(devicePixelRatio||1,compact?1:mobile?1.35:1.85,
      Math.sqrt((compact?620000:mobile?900000:3200000)/(w*h)));
    if(w===screen.w&&h===screen.h&&ratio===screen.ratio)return;
    screen={w,h,ratio};
    renderer.setDrawingBufferSize(w,h,ratio);camera.aspect=w/h;
  }
  function mount(s){
    drag.reset();
    race=s;pieces.clear();fx.clear();zoom=take=0;
    sampleTime=sampleFrames=0;
    if(compact){compact=false;sizeDirty=true}
    if(s){
      if(!kit.course)kit.course=makeCourse(theme);
      course=kit.course;
      if(!course.group.parent)scene.add(course.group);
      lighting=undefined;
    }
    course?.trail.clear();
    const next=s?course.driver:kit.player;
    if(player!==next){
      player.base.removeFromParent();player=next;player.base.add(stars);
    }
    (s?scene:gallery).add(player.base);
    player.shade.position.y=.027;player.shade.material.opacity=1;
    player.shade.rotation.x=-PI*.5;
    if(!s)return;
    for(const o of s.items){
      const model=templates[o.type].clone();pieces.add(model);
      locate(model,track.at(o.d,o.x,o.type==='coin'?1.1+o.h:o.type==='pad'?.065:.01));
    }
  }
  function pose(m,a){
    m.shade.position.y=.034+(a.air?0:a.lift);
    m.shade.rotation.x=-PI*.5+(a.air?0:a.tilt);
    m.shade.material.opacity=a.air?Math.max(.18,1-a.lift*.112):.96;
    m.body.rotation.x=a.tilt;
    m.body.position.y=a.lift+.027;
  }
  const target=new V(),sunOffset=new V(18,36,-21),eye=new V();
  function render(t,dt,reduce=false){
    fitPerformance(dt);
    if(sizeDirty||!sizeObserver||!dt)resize();
    if(!screen.w)return;
    const s=race,aspect=camera.aspect,portrait=aspect<.99;
    const night=document.documentElement.dataset.look==='A'||themeOf(theme).forceNight;
    setTheme(night);
    pieces.visible=!!s;

    if(!s){
      gateGroup.visible=false;
      const area=art.getBoundingClientRect();
      const cx=(area.left+area.width*.5)/screen.w,cy=(area.top+area.height*.5)/screen.h;
      const sway=reduce?0:Math.sin(t*.64),hello=Math.min(1,Math.max(0,t-greetAt));
      const wave=reduce?0:Math.sin(PI*hello);
      drag.tick(dt,reduce);
      player.base.position.set(0,0,0);player.base.rotation.set(0,(winter?2.296+.061*sway:2.56+.041*sway)+drag.yaw,0);
      player.body.rotation.set(0,0,0);player.body.position.y=0;stars.visible=false;
      player.body.userData.drive(reduce?0:t,-.18,0,wave);
      const distance=6.9;
      camera.position.set(0,2.88-drag.pitch*2.4,distance);
      if(winter){
        backdrop(screen.w,screen.h,night);
        kit.flurry(t,reduce,renderer.getPixelRatio(),screen.w,screen.h);
        kit.displayLights(reduce?0:t,night,canvas.height);
        player.fairyLights(reduce?0:t,night,canvas.height);
      }
      target.set(0,winter?1.148:.975,0);camera.lookAt(target);
      camera.fov=360/PI*Math.atan((winter?4.42:3.98)*screen.h/(2*camera.position.distanceTo(target)*area.width));
      camera.updateProjectionMatrix();camera.projectionMatrix.elements[8]=1-2*cx;
      camera.projectionMatrix.elements[9]=2*cy-1;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      renderer.render(gallery,camera);
      return;
    }else{
      stars.visible=s.hit>0&&!reduce;
      stars.position.y=s.lift-(winter?0:.52);stars.rotation.y=t*10;
      const p=track.at(s.d,s.x),bang=s.hit?Math.sin(PI*s.hit/(s.spin?.58:.36)):0;
      locate(player.base,p);pose(player,s);
      if(night){
        const back=track.at(s.d-2.2,s.x,3.6+s.lift);
        tailLight.position.set(back.x,back.y,back.z);
      }
      player.body.rotation.y=-s.steer*.178-s.drift*.48+(reduce?0:s.twist*TAU)+(s.spin?s.spin*TAU*s.hit/.58:s.kick*bang*.33);
      player.body.rotation.z=s.steer*(s.air?.14:.036)+s.kick*bang*.156;
      if(!reduce&&s.stunt)player.body.rotation.z+=Math.sin(s.twist*PI)*.37;
      player.body.position.y+=bang*.233+.026*Math.abs(s.steer);
      if(s.land&&!reduce)player.body.position.y+=Math.sin(PI*s.land/.36)*.075;
      player.body.userData.drive(t,s.steer,s.speed);
      course.trail.update(s,dt,player.body,reduce,night);
      for(const a of s.ai){
        const rival=course.bots[a.id];
        // 身后的对手离开视野后跳过姿态和动画更新。
        rival.base.visible=a.d>s.d-(Math.abs(a.x-s.x)<2.1?2.3:3.4)&&a.d<s.d+160&&a.d<s.track.finish+34;
        if(!rival.base.visible)continue;
        locate(rival.base,track.at(a.d,a.x));
        pose(rival,a);
        rival.body.rotation.y=-a.vx*.037+a.swerve;
        rival.body.position.y+=Math.abs(a.swerve)*.38;
        rival.body.rotation.z=a.vx*(a.air?.021:.005);
        rival.exhaust.visible=a.boost>0;
        rival.exhaust.scale.z=reduce?1:1+.057*Math.cos(t*38+a.id);
        rival.body.userData.drive(t,a.vx*.1,a.speed);
      }
      s.items.forEach((o,i)=>{
        const model=pieces.children[i];
        if(o.hitAt!=null){
          const age=s.time-o.hitAt;
          model.visible=age<.7;
          if(model.visible){
            locate(model,track.at(o.d+age*o.launch,o.x+o.side*age*8,.1+age*(10-13*age)));
            model.rotateZ(age*o.side*16);model.rotateX(age*8);
          }
          return;
        }
        model.visible=o.active&&o.d>s.d-3&&o.d<s.d+130;
        if(model.visible&&o.type==='coin'){
          model.rotation.y=t*2.9+o.d*.026;
          model.position.y=track.at(o.d).y+o.h+1.07+Math.sin(t*4+o.d)*.14;
        }
      });
      const turbo=s.jet?1:s.boost?.738:0;
      zoom+=(turbo-zoom)*(1-Math.exp(-dt*(turbo>zoom?12:4.7)));
      const punch=reduce?0:zoom;
      const rise=s.lift;
      // 镜头跟随起跳，前视落点。
      take+=(rise-take)*(1-Math.exp(-dt*(reduce?22:9)));
      const follow=(portrait?10.4:7.22)+.61*punch+.128*rise;
      const sink=reduce?0:Math.sin(PI*s.land/.36)*.24;
      const behind=track.at(s.d-follow,s.x*.845,(portrait?5.6:3.88)+.46*take+.54*rise-.25*punch-sink);
      const ahead=track.at(s.d+(portrait?7.6:6.7)+punch*2.9,s.x*.72,.79+.556*rise+.145*take+.23*track.rise(s.d+5));
      eye.set(behind.x,behind.y,behind.z);
      target.set(ahead.x,ahead.y,ahead.z);
      if(!reduce&&s.shake>0){eye.x+=(Math.random()-.5)*s.shake;eye.y+=(Math.random()-.5)*s.shake}
      camera.position.copy(eye);camera.fov=(portrait?70:57)+punch*(portrait?12.5:16.5)+(reduce?0:Math.min(3,s.lift*.5));
      camera.lookAt(target);
      if(!reduce)camera.rotateZ(s.drift*.042+s.steer*.014+s.shake*.063*Math.sin(t*63));
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[9]=portrait?-.025:.006;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      updateGate(s);
      sun.target.position.copy(target);
      fx.update(dt);
    }
    sun.position.copy(sun.target.position).add(sunOffset.set(18,36,s?-21:23));
    const {sea,villageLights,archLights,snow}=course;
    skyAt(camera,t,night,themeOf(theme));sea.material.map.offset.x=t*.007;
    player.fairyLights?.(reduce?0:t,night,canvas.height);
    villageLights(reduce?0:t,night,canvas.height);
    snow?.(t,reduce,renderer.getPixelRatio(),screen.w,screen.h);
    course.jumpLights(t,night,reduce);
    archLights(reduce?0:t,night,canvas.height);
    course.updateScenery?.(camera,scene.fog);
    renderer.render(scene,camera);
  }
  return {mount,render,setSeason,setCar,greet:time=>{greetAt=time},hit:(s,side)=>fx.hit(s,side),
    dragStart:()=>drag.start(),dragMove:(dx,dy,dtMs)=>drag.move(dx,dy,dtMs),dragEnd:reduce=>drag.end(reduce),dragReset:()=>drag.reset()};
};
})();
