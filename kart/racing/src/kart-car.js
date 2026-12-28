// 听页 · 打卡小熊车手。静态部件按可动节点合并，共用顶点色材质。
(function (global) {
'use strict';
const T=global.THREE;
const PI=Math.PI, half=PI/2, tau=2*PI;
const ink=0x14203b, dark=0x243550, cream=0xf4f1ff, white=0xffffff,
      silver=0xa6bcce, gold=0xffae06, tire=0x222638, black=0x090f20;
function meshBatch(parent, x=0,y=0,z=0,coarse=false){
  const group=new T.Group(); group.position.set(x,y,z); parent.add(group);
  const pos=[],norm=[],rgb=[],indices=[];
  const vector=new T.Vector3(), obj=new T.Object3D(), normal=new T.Matrix3(), tint=new T.Color();
  function add(g,color,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1) {
    obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz);obj.scale.set(sx,sy,sz);
    obj.updateMatrix();normal.getNormalMatrix(obj.matrix);tint.set(color);
    const offset=pos.length/3, p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      vector.fromBufferAttribute(p,i).applyMatrix4(obj.matrix);pos.push(vector.x,vector.y,vector.z);
      vector.fromBufferAttribute(n,i).applyNormalMatrix(normal);norm.push(vector.x,vector.y,vector.z);
      rgb.push(tint.r,tint.g,tint.b);
    }
    if(g.index) for(const v of g.index.array) indices.push(offset+v);
    else for(let i=0;i<p.count;i++)indices.push(offset+i);
    g.dispose();
  }
  function orb(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=12) {
    if(coarse)n=Math.ceil(n*.65);
    add(new T.SphereGeometry(1,n,Math.round(n*.62)),c,x,y,z,rx,ry,rz,w,h,d);
  }
  function box(c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0){
    const n=r?(coarse?2:3):1;
    const g=new T.BoxGeometry(w,h,d,n,n,n);
    if(r){
      r=Math.min(r,w*.49,h*.49,d*.49);
      const p=g.attributes.position,n=g.attributes.normal, q=new T.Vector3(), v=new T.Vector3();
      const max=new T.Vector3(w/2-r,h/2-r,d/2-r),min=max.clone().negate();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i);
        for(const k of ['x','y','z']) if(v[k] && Math.abs(v[k])<(max[k]+r)*.98)v[k]=Math.sign(v[k])*(max[k]+r*.26);
        q.copy(v).clamp(min,max); v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);v.multiplyScalar(r).add(q);
        p.setXYZ(i,v.x,v.y,v.z);
      }
    }
    add(g,c,x,y,z,rx,ry,rz);
  }
  function rod(c,x,y,z,r,h,rx=0,ry=0,rz=0,n=20,r2=r){
    if(coarse)n=Math.max(6,Math.ceil(n*.58));
    add(new T.CylinderGeometry(r,r2,h,n),c,x,y,z,rx,ry,rz);
  }
  function loop(c,x,y,z,r,thick,rx=0,ry=0,rz=0,n=32){
    add(new T.TorusGeometry(r,thick,coarse?4:7,coarse?Math.ceil(n*.61):n),c,x,y,z,rx,ry,rz);
  }
  function finish(){
    const g=new T.BufferGeometry();
    for(const [k,a] of [['position',pos],['normal',norm],['color',rgb]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
    g.setIndex(indices);
    const m=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:43,specular:0x424253}));
    m.castShadow=true;group.add(m);return group;
  }
  return {group,add,box,rod,orb,loop,finish};
}
function paint(w,h,fn) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');c.scale(w/1000,h/800);fn(c);
  const map=new T.CanvasTexture(canvas); map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function skin(node,geo,map,alpha=false){
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({map,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide}));
  node.add(m);return m;
}
// 让面部和赛车贴纸沿模型表面弯曲。
function patch(nx,ny,point){
  const p=[],u=[],indices=[];
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++){
    const x=i/nx,y=j/ny,k=i+(nx+1)*j;
    p.push(...point(x,y));u.push(x,1-y);
    if(i<nx&&j<ny)indices.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);
  }
  const g=new T.BufferGeometry();g.setIndex(indices);
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();return g;
}
// 依据听页官网 #mascot 的五官坐标，在球面上展开两种表情和眨眼帧。
function bearMap(expression,coarse){
  const size=coarse?512:1536;
  return paint(size,size/2,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,1000,800);
    c.translate(750,400);
    c.scale(1000/(tau*47),800/(PI*41)); c.translate(-79,-53);
    function dot(x,y,w,h,col){
      c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
    }
    function path(d,w,color){
      c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';c.lineWidth=w;
      c.stroke(new Path2D(d));
    }
    const navy='#272251';
    dot(56,52,3.2,expression===2?.86:5,navy);
    if(expression===1)path('M105 48l-7 5 8 1',4,navy);
    else dot(102,52,3.2,expression===2?.86:5,navy);
    c.fillStyle=navy;c.fill(new Path2D('M72 64h19Q83 82 72 64'));
    path('M49 61h5m50 0h5',4.3,'#ff9fab');
  });
}
// 五段声纹与听页官网图标一致。
function badge(c){
  c.scale(25,20);
  const gradient=c.createLinearGradient(0,0,28,40);
  gradient.addColorStop(0,'#a389ff');gradient.addColorStop(.67,'#7052f2');gradient.addColorStop(1,'#5939da');
  function plate(inset,color){
    c.fillStyle=color;c.beginPath();c.roundRect(inset,inset,40-inset*2,40-inset*2,13-inset);c.fill();
  }
  plate(.2,'white');plate(1.62,gradient);
  c.strokeStyle='white';c.lineWidth=3.4;c.lineCap='round';
  c.stroke(new Path2D('M8 16v8m6-15v22m6-18v14m6-16v18m6-13v8'));
}
function bear(root,coarse){
  const a=meshBatch(root,0,1.504,.045,coarse),{orb,box,rod,add}=a;
  const face=skin(a.group,new T.SphereGeometry(1,coarse?24:52,coarse?16:38),bearMap(0,coarse));
  face.scale.set(.64,.545,.548);
  const expressions=[face.material.map];
  if(!coarse) expressions.push(bearMap(1,false),bearMap(2,false));
  a.group.userData.expression=index=>{face.material.map=expressions[index]||expressions[0]};
  // 小熊的圆耳、鼻尖和耳机外壳都是真实立体部件。
  orb(0x292352,.012,-.015,-.538,.12,.08,.049,0,0,0,26);
  const band=0x5546ac,purple=0x7160da,lavender=0xb5abff;
  const arch=[];
  for(let i=0;i<=28;i++){
    const t=PI*i/28;
    arch.push(new T.Vector3(.684*Math.cos(t),.639*Math.sin(t),.076+.077*Math.sin(t)));
  }
  const curve=new T.CatmullRomCurve3(arch);
  add(new T.TubeGeometry(curve,coarse?20:44,.065,coarse?6:12,false),band,0,0,-.055,0,0,0,1,1,1.72);
  for(const side of [-1,1]){
    orb(white,side*.418,.413,-.128,.203,.204,.166,-.03,-.28*side,0,28);
    // 耳垫、软包、镶边和听页白色声纹。
    orb(0x46399a,side*.611,-.043,.047,.116,.235,.201,0,0,0,24);
    orb(purple,side*.686,-.043,.047,.119,.238,.202,0,0,0,26);
    rod(lavender,side*.770,-.043,.047,.16,.063,0,0,half,30);
    orb(lavender,side*.803,-.043,.047,.031,.16,.16,0,0,0,26);
    if(!coarse){
      const heights=[.068,.181,.116,.148,.068];
      for(let i=0;i<5;i++){
        const y=-.043,z=.047+(i-2)*.049,h=heights[i];
        const x=side*(.834-.003*(i-2)**2);
        box(white,x,y,z,.019,h,.025,.008);
      }
    }
  }
  const node=a.finish();
  node.children.at(-1).material.specular.set(0x17152c);
  return node;
}
function wheel(batch,side,x,z,r,w,base,coarse,hubScale=1){
  const {rod,loop,add}=batch;
  // 圆角胎肩，中间双排防滑槽。
  const profile=coarse?[[.003,-.47],[.89,-.47],[1,-.3],[1,.3],[.89,.47],[.003,.47]]:[[.003,-.48],[.81,-.5],[.92,-.465],[.984,-.385],[1,-.30],[1,-.205],[.973,-.195],[.973,-.15],[1,-.14],[1,.14],[.973,.15],[.973,.195],[1,.205],[1,.30],[.984,.385],[.92,.465],[.81,.5],[.003,.48]];
  add(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(r*a,w*b)),coarse?16:30),tire,x,r,z,0,0,half);
  const out=x+side*w*.498;
  if(!coarse)loop(black,out,r,z,r*.72,.018,0,half,0,24);
  rod(base,out+side*.012,r,z,r*.594*hubScale,.038,0,0,half,30);
  rod(ink,out+side*.03,r,z,r*.475,.03,0,0,half,30);
  if(!coarse)loop(silver,out+side*.042,r,z,r*.437,.017,0,half,0,24);
  if(!coarse)for(let i=0;i<3;i++)batch.box(silver,out+side*.044,r,z,.015,.033,r*.88,0,i*PI/3);
  rod(gold,out+side*.05,r,z,r*.24*hubScale,.06,0,0,half,6);
}
function makeKart({color=0x7654eb,number=7,lowDetail=false,accent,hubColor,hubScale=1,wing,decor}={}) {
  const trim=accent===undefined?cream:accent,hub=hubColor===undefined?color:hubColor;
  const root=new T.Group(), a=meshBatch(root,0,0,0,lowDetail), {box,orb,rod,loop}=a;
  const low=new T.Color(color).multiplyScalar(.46);
  const front=[],wheels=[];
  for(const side of [-1,1]){
    if(lowDetail)wheel(a,side,side*.796,.764,.352,.452,hub,true,hubScale);
    else {
      const back=meshBatch(root,side*.796,.352,.764);
      wheel(back,side,0,0,.352,.452,hub,false,hubScale);
      const backWheel=back.finish();backWheel.children[0].position.y=-.352;
      wheels.push(backWheel);
    }
    const wheelNode=meshBatch(root,side*.821,.311,-.761,lowDetail);
    wheel(wheelNode,side,0,0,.311,.355,hub,lowDetail,hubScale);
    const frontWheel=wheelNode.finish();
    frontWheel.children[0].position.y=-.311;frontWheel.rotation.order='YXZ';front.push(frontWheel);wheels.push(frontWheel);
    rod(silver,side*.635,.303,-.758,.064,.41,0,0,half);
    rod(dark,side*.631,.273,-.63,.038,.42,0,.3*side,half);
    rod(dark,side*.60,.3,.735,.078,.45,0,0,half);
  }
  // 防撞底盘、驾驶舱和侧裙。
  box(ink,0,.208,.034,1.275,.169,2.14,.078);
  box(low,0,.31,-.092,1.174,.192,1.82,.075);
  box(color,0,.427,-.082,1.13,.272,1.795,.126);
  box(ink,0,.602,.414,.88,.81,.31,.136,-.17);
  box(dark,0,.619,.279,.759,.739,.159,.075,-.17);
  // 椅背延续官网小熊手中紫色书本的配色与造型。
  for(const side of [-1,1]){
    box(side<0?0x9586ee:0x6656bc,side*.219,.914,.595,.45,.382,.114,.052,.04,side*.117,side*.113);
    box(white,side*.222,1.097,.559,.408,.036,.063,.016,.04,side*.117,side*.113);
  }
  for(const s of [-1,1]){
    box(ink,.711*s,.208,-.026,.478,.144,1.01,.07);
    box(color,.703*s,.393,-.004,.46,.353,.978,.148,-.07);
    box(trim,.912*s,.403,-.04,.05,.109,.74,.024,.22);
    box(gold,.933*s,.335,-.02,.036,.035,.63,.016,.22);
    for(let j=0;j<3;j++)box(ink,.738*s,.573,.239-j*.096,.231,.03,.052,.014,-.04);
  }
  // 双层前杠、中央声纹徽标和车灯。
  box(ink,0,.216,-1.181,1.69,.187,.304,.089);
  box(color,0,.327,-1.159,1.62,.177,.339,.083);
  box(cream,0,.355,-1.309,1.433,.047,.055,.021);
  box(ink,0,.265,-1.306,.727,.159,.107,.044);
  for(let j=-2;j<=2;j++)box(dark,j*.122,.26,-1.36,.025,.108,.02,.008,0,0,-.18);
  // 车头圆拱。贴纸和条纹沿相同曲面排布。
  const hood=(x,t,r)=>[x,.402+r*Math.cos(t),-.885-r*Math.sin(t)];
  const stripes=[[-.388,-.136,color],[-.136,.136,trim],[.136,.388,color]];
  for(const [left,right,c] of stripes)
    a.add(patch(1,18,(u,v)=>hood(left+(right-left)*u,-1.09+v*2.89,.437)),c,0,0,0);
  for(let s of [-1,1]){
    a.add(patch(6,18,(u,v)=>{
      const t=half*(s>0?u:1-u);
      return hood(s*(.388+.163*Math.sin(t)),-1.09+v*2.89,.274+.163*Math.cos(t));
    }),color,0,0,0);
    a.add(patch(1,18,(u,v)=>hood(s*.551,-1.09+v*2.89,s>0?.274*(1-u):.274*u)),color,0,0,0);
  }
  if(!lowDetail)skin(a.group,patch(2,16,(u,v)=>hood((.5-u)*.404,.245+v*.91,.442)),paint(384,384,badge),true);
  for(let s of [-1,1]){
    box(color,s*.764,.313,-1.168,.201,.23,.361,.09,0,s*-.153);
    box(gold,s*.75,.315,-1.335,.157,.087,.046,.02);
    box(ink,s*.423,.522,-1.278,.322,.199,.125,.06,.07,.155*s,-.248*s);
    box(0xffb616,s*.431,.522,-1.333,.247,.144,.079,.034,.07,.155*s,-.248*s);
    box(0xfff9b3,s*.43,.538,-1.360,.209,.089,.043,.02,.07,.155*s,-.248*s);
    box(white,s*.423,.544,-1.376,.173,.049,.018,.009,.07,.155*s,-.248*s);
  }
  // 小熊的白色身体和前掌。
  orb(white,0,.781,.056,.416,.415,.347,0,0,0,24);
  loop(black,0,.842,-.508,.267,.05,-.521);
  rod(dark,0,.741,-.613,.057,.304,.9);
  box(dark,0,.842,-.508,.535,.071,.065,.02);
  rod(gold,0,.842,-.508,.076,.084,1.05);
  for(let s of [-1,1]){
    orb(white,s*.321,.806,-.134,.142,.156,.31,-.192,-s*.18,0,20);
    orb(0xa99afa,s*.293,.829,-.323,.147,.126,.083,0,0,0,16);
    orb(white,s*.269,.862,-.445,.144,.136,.128,0,0,0,22);
    orb(white,s*.194,.916,-.394,.069,.079,.081);
  }
  // 尾翼、尾灯和双出排气。
  box(ink,0,.218,1.039,1.277,.201,.38,.085);
  box(color,0,.442,.901,1.177,.439,.511,.171);
  box(cream,0,.631,.965,.281,.063,.313,.026,.12);
  box(ink,0,.481,1.138,1.134,.244,.185,.086);
  for(let s of [-1,1]){
    box(low,.409*s,.508,1.209,.289,.149,.084,.041);
    box(0xff283b,.408*s,.523,1.231,.245,.115,.074,.035);
    box(0xffad67,.405*s,.54,1.265,.178,.032,.019,.009);
    rod(dark,s*.333,.279,1.171,.146,.294,half+.081);
    rod(silver,s*.333,.281,1.279,.126,.103,half+.081);
    rod(black,s*.333,.281,1.339,.103,.025,half+.081);
    loop(0x7cc9f0,s*.333,.28,1.352,.079,.012,-.07);
    box(ink,s*.424,.712,.9,.093,.453,.117,.032,.444);
    box(low,s*.424,.851,.955,.183,.118,.197,.04,.12);
  }
  // 尾部铭牌保留五段声纹，便于追车视角识别。
  box(0x302855,0,.494,1.237,.374,.204,.036,.017);
  for(let i=-2;i<=2;i++)box(white,i*.056,.497,1.257,.027,[.064,.159,.109,.132,.064][i+2],.022,.01);
  box(low,0,.869,.967,1.556,.095,.343,.046,-.151);
  box(color,0,.919,.972,1.579,.072,.378,.035,-.151);
  box(trim,0,.956,.975,.255,.012,.347,.005,-.151);
  for(let s of [-1,1]){
    box(color,s*.764,.939,.968,.091,.227,.456,.043,-.083);
    box(cream,s*.815,.954,.97,.015,.057,.261,.006,.18);
    box(cream,s*.631,.959,.994,.044,.013,.27,.006,-.15,s*.28);
    box(gold,s*.568,.959,.994,.046,.014,.27,.006,-.15,s*.28);
  }
  if(wing==='petal')for(const s of [-1,1]){
    orb(trim,s*.72,1.06,.97,.30,.10,.42,0,0,s*.5,16);
    orb(color,s*.45,1.10,1.02,.22,.08,.34,0,0,s*-.4,16);
  }
  if(wing==='double'){
    box(ink,0,1.13,.99,1.30,.05,.30,.02,-.15);
    box(trim,0,1.17,.99,1.34,.05,.32,.02,-.15);
    for(const s of [-1,1])box(ink,s*.5,1.02,.97,.07,.22,.10,.02);
  }
  if(decor==='flame')for(const s of [-1,1])for(let j=0;j<3;j++)
    box(j%2?0xffb616:0xff5a1e,s*.945,.40+j*.05,-.42+j*.30,.02,.09,.34-j*.07,.01,.25,0,s*-.35);
  if(decor==='stars')for(const s of [-1,1])for(let j=0;j<4;j++)
    box(0xffdf6b,s*.94,.34+(j%2)*.22,-.55+j*.34,.02,.11,.11,.01,0,0,.78);
  a.finish();
  const head=bear(root,lowDetail);
  if(decor==='crown'){
    const crown=new T.Group();crown.position.set(0,2.02,-.02);crown.rotation.z=.14;root.add(crown);
    const bandMesh=new T.Mesh(new T.CylinderGeometry(.30,.34,.20,18,1,true),new T.MeshLambertMaterial({color:0xffc21e,side:T.DoubleSide}));
    crown.add(bandMesh);
    for(let i=0;i<6;i++){
      const a=i/6*Math.PI*2,spike=new T.Mesh(new T.ConeGeometry(.085,.30,6),bandMesh.material);
      spike.position.set(Math.cos(a)*.30,.22,Math.sin(a)*.30);crown.add(spike);
      const gem=new T.Mesh(new T.SphereGeometry(.045,8,8),new T.MeshLambertMaterial({color:i%2?0xff4a6b:0x51d8ff}));
      gem.position.set(Math.cos(a)*.335,0,Math.sin(a)*.335);crown.add(gem);
    }
  }
  let last=0,turn=0;
  root.userData.drive=function(time,steer=0,speed=0,greet=0){
    const bounce=Math.sin(time*3.1)*.013+Math.min(1,speed*.04)*Math.sin(time*16.8)*.012;
    head.position.y=1.505+bounce+greet*.07;
    const idle=Math.max(0,1-speed*.19),phase=(time+number*.003)%6;
    head.rotation.set(.063+idle*.052+Math.cos(time*3.1)*.011,-steer*.26+idle*.132+Math.sin(time*1.55)*.038,-steer*.088+idle*.119+Math.cos(time*1.55)*.018);
    head.rotation.z+=greet*.19;head.rotation.x+=greet*.12;
    head.userData.expression(greet>.1?1:phase>2.78&&phase<2.92?2:phase<1.72||phase>4.42?1:0);
    for(const f of front) f.rotation.y=-steer*.352;
    turn=(turn+speed*Math.max(0,Math.min(.1,time-last)))%1000;last=time;
    for(const w of wheels)w.rotation.x=-turn/w.position.y;
  };
  return root;
}
global.makeKart=makeKart;
})(window);
