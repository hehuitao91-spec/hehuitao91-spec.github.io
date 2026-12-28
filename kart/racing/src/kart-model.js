// 听页 · 打卡雪橇小熊。静态部件按可动节点合并，共用顶点色材质。
(function (global) {
'use strict';
const T=global.THREE;
const PI=Math.PI, half=PI/2, tau=2*PI;
const white=0xffffff;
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
// 让面部贴图沿模型表面弯曲。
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
// 戴在耳机上方的软帽。每道横截面独立倾斜，末端向下折到耳边。
function santaCap(batch,coarse){
  const {orb,add}=batch, red=0xef1736, fur=0xfffbef;
  const profile=[
    [0,.48,.479,.43,0],[0,.595,.476,.42,0],[.013,.692,.439,.398,.055],
    [.036,.786,.395,.358,.14],[.07,.882,.343,.314,.31],[.126,.971,.284,.26,.56],
    [.211,1.031,.221,.213,.97],[.31,1.044,.172,.16,1.45],[.407,1.016,.139,.127,1.92],
    [.50,.952,.11,.102,2.23],[.567,.865,.079,.081,2.54],[.592,.771,.045,.042,2.89],
    [.604,.706,.012,.012,2.95]
  ];
  const n=coarse?20:56,rot=.045;
  const cloth=patch(n,(profile.length-1)*(coarse?1:4),(u,v)=>{
    const seg=v*(profile.length-1),i=Math.floor(seg),t=seg-i;
    const [x,y,w,d,r]=profile[i].map((p,k)=>{
      const a=profile[Math.max(0,i-1)][k],q=(profile[i+1]||profile[i])[k],b=(profile[i+2]||profile.at(-1))[k];
      return p+.5*t*((q-a)+t*((2*a-5*p+4*q-b)+t*(3*p-3*q+b-a)));
    }),a=u*tau;
    const pleat=1+Math.cos(6*a+v*2)*.019+Math.sin(9*a-v)*.013;
    const h=Math.cos(a)*w*pleat;
    return [x+Math.cos(r)*h,y-Math.sin(r)*h,-Math.sin(a)*d*pleat];
  });
  // 闭合侧缝处的法向。
  const normals=cloth.attributes.normal;
  for(let i=0;i<normals.count;i+=n+1){
    const first=new T.Vector3().fromBufferAttribute(normals,i);
    const both=first.add(new T.Vector3().fromBufferAttribute(normals,i+n)).normalize();
    for(const k of [i,i+n])normals.setXYZ(k,both.x,both.y,both.z);
  }
  add(cloth,red,0,0,0,0,0,rot);
  const trim=new T.TorusGeometry(.457,.094,coarse?8:18,coarse?24:64);
  add(trim,fur,0,.54,0,half,-rot,0,1,.94,1.17);
  const puff=new T.SphereGeometry(1,coarse?12:48,coarse?8:32);
  const p=puff.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.033*Math.sin(11*x)*Math.cos(11*y)*Math.cos(10*z);
    p.setXYZ(i,r*x,r*y,r*z);
  }
  puff.computeVertexNormals();
  add(puff,fur,.58,.701,.01,0,0,0,.166,.172,.166);
  if(coarse)return;
  // 冬青叶和三颗红果，在帽檐正面偏侧。
  const x=-.268,y=.518,z=-.448;
  orb(0x008562,x-.085,y+.053,z+.032,.137,.052,.029,0,.45,-.52,18);
  orb(0x08a777,x+.078,y+.083,z-.012,.119,.05,.028,0,.12,.77,18);
  for(const [i,j,c] of [[-.048,.015,0xb8072d],[.047,.022,0xef0f35],[0,-.043,0xff2332]]){
    orb(c,x+i,y+j,z-.034-i*.54,.051,.051,.051,0,0,0,18);
    orb(0xffbaa2,x+i+.004,y+j+.018,z-.081-i*.54,.011,.011,.007);
  }
}
function scarf(batch,coarse){
  const {add,orb,box}=batch;
  const red=0xe50e2c;
  // 围巾贴合颈部，飘带从椅背左侧垂下，追车视角也能看到。
  const tube=(r,t,y,c)=>add(new T.TorusGeometry(r,t,coarse?6:14,coarse?24:56),c,0,y,.035,half,-.075,0,1,.94,1);
  tube(.35,.093,1.012,red);
  tube(.353,.086,.974,red);
  tube(.438,.012,.981,0xfff1c8);
  for(const [j,k] of [[0,0],[1,1]]){
    const x=-.429-k*.047,z=.387-j*.122;
    box(red,x,.846,z,.147,.38,.064,.03,.5+j*.45,.06,-.52-j*.49);
    box(0xfff1c8,x-.054-j*.052,.757+j*.042,z+.056+j*.009,.144,.037,.072,.01,.5+j*.45,.06,-.52-j*.49);
  }
  orb(red,-.373,1.006,.219,.115,.104,.131,0,0,0,18);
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
  santaCap(a,coarse);
  const node=a.finish();
  node.children.at(-1).material.specular.set(0x17152c);
  return node;
}
// 雪橇面朝 -Z。滑板、围板、座椅、礼盒合并绘制，抬头和眨眼仍由独立头部完成。
function makeSleigh({color=0xe20d32,number=7,lowDetail=false}={}){
  const root=new T.Group(),a=meshBatch(root,0,0,0,lowDetail);
  const {box,orb,rod,loop,add}=a;
  const gild=meshBatch(root,0,0,0,lowDetail);
  const pearl=0xfff5d8,brass=0xd87a09,shine=0xffdb69,metal=0xffb317;
  const velvet=new T.Color(color).multiplyScalar(.37),fur=0xfffbf3,plum=0x663165;
  function path(batch,c,pts,r,n=24){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    batch.add(new T.TubeGeometry(curve,lowDetail?Math.max(5,Math.ceil(.55*n)):n,r,lowDetail?6:12,false),c,0,0,0);
  }
  const tube=(...args)=>path(gild,...args);
  function dome(c,x,y,z,r){gild.orb(c,x,y,z,r,r,r,0,0,0,lowDetail?12:20)}
  function star(c,x,y,z,r,ry=0,rz=0){
    const shape=new T.Shape();
    for(let j=0;j<10;j++){
      const t=tau*j/10,rad=j%2?.508*r:r;
      shape[j?'lineTo':'moveTo'](Math.sin(t)*rad,Math.cos(t)*rad);
    }
    shape.closePath();
    gild.add(new T.ExtrudeGeometry(shape,{depth:r*.11,bevelThickness:r*.06,bevelSize:r*.062,bevelSegments:2}),c,x,y,z,0,ry,rz);
  }
  function cubic(p,q,r,s,t){
    const u=1-t;return u*u*u*p+3*u*u*t*q+3*u*t*t*r+t*t*t*s;
  }
  // 滑板采用独立截面扫掠。前端金属卷起，雪地接触面压平，后端收起。
  const profile=[[1.376,.195],[1.326,.121],[1.186,.066],[.936,.056],[.47,.056],[-.61,.056],[-.928,.061],[-1.154,.086],[-1.347,.175],[-1.482,.344],[-1.527,.549],[-1.484,.706],[-1.377,.791],[-1.25,.776],[-1.182,.683],[-1.205,.583],[-1.274,.556]];
  for(const s of [-1,1]){
    const rail=profile.map(([z,y])=>[s*(.69+Math.max(0,-z-.78)*.124),y,z]);
    const curve=new T.CatmullRomCurve3(rail.map(p=>new T.Vector3(...p)));
    const rows=lowDetail?42:116;
    const g=patch(lowDetail?8:20,rows,(u,v)=>{
      const p=curve.getPoint(v),t=curve.getTangent(v),w=.094-.044*Math.max(0,2*v-1);
      const rad=tau*u,c=Math.cos(rad),sn=Math.sin(rad);
      const b=Math.sign(sn)*Math.pow(Math.abs(sn),.68)*.055;
      return [p.x+w*Math.sign(c)*Math.pow(Math.abs(c),.68),p.y+b*t.z,p.z-b*t.y];
    });
    gild.add(g,metal,0,0,0);
    if(!lowDetail){
      const stripe=[];
      for(let i=0;i<=72;i++){
        const v=i/72,p=curve.getPoint(v);
        stripe.push([p.x+s*(.092-.044*Math.max(0,2*v-1)),p.y+.011,p.z]);
      }
      tube(shine,stripe,.009,92);
    }
    dome(shine,...rail.at(-1),.079);
    dome(metal,...rail[0],.081);
    for(const k of [-1,1]){
      const z=k*.662;
      tube(brass,[[s*.69,.096,z+.194*k],[s*.69,.157,z+.069*k],[s*.676,.259,z],[s*.62,.39,z-.041*k]],.056,16);
      tube(metal,[[s*.692,.084,z-.316*k],[s*.695,.136,z-.171*k],[s*.682,.237,z-.045*k],[s*.668,.331,z]],.036,16);
      gild.box(metal,s*.69,.125,z+.135*k,.187,.056,.214,.023);
      gild.rod(shine,s*.668,.281,z-.035*k,.077,.056,0,0,0,18);
    }
  }
  // 雪橇的深色底板与紫绒座椅。
  box(velvet,0,.336,.055,1.315,.149,1.843,.071);
  box(plum,0,.48,.06,1.23,.19,1.56,.081);
  box(0x613bd1,0,.745,.404,1,.56,.149,.069,.09);
  box(0xb8a8ff,0,.991,.409,1.057,.133,.18,.064,.09);
  // 同一条曲线确定两侧围板和前后端板的接缝。
  function end(k,v){
    return k===-1?[cubic(-.757,-.976,-.982,-1.044,v),cubic(.298,.391,.731,.895,v)]:
      [cubic(.862,1.063,1.045,1.128,v),cubic(.298,.348,.679,.873,v)];
  }
  for(const k of [-1,1]){
    const wall=(x,v,d=0)=>{
      const [z,y]=end(k,v);
      return [x,y+(.069*v+.012)*Math.max(0,1-(x/.685)**2),z+k*(d+.099*Math.max(0,1-(x/.685)**2))];
    };
    add(patch(22,14,(u,v)=>wall(k*(u-.5)*1.348,v)),color,0,0,0);
    add(patch(12,7,(u,v)=>wall(k*(.5-u)*1.348,v,-.067)),velvet,0,0,0);
    for(const [v,r,c] of [[1,.056,metal],[.11,.025,metal]]){
      tube(c,Array.from({length:17},(_,i)=>wall(.684*(i/8-1),v)),r);
    }
    path(a,fur,Array.from({length:17},(_,i)=>{
      let [x,y,z]=wall(.665*(i/8-1),1,-.051);return [x,y+.055,z];
    }),.055);
    // 双面的听页徽章与金色星饰。
    const cy=k<0?.668:.568;
    const cz=k<0?-1.092:1.162;
    const ry=k<0?PI:0,tilt=k*.262;
    gild.rod(shine,0,cy,cz,.208,.068,half+tilt,0,0,36);
    rod(0x7153ee,0,cy,cz+.038*k,.177,.029,half+tilt,0,0,36);
    for(let i=-2;i<=2;i++){
      const h=[.093,.208,.139,.166,.093][i+2];
      box(white,i*k*.055,cy,cz+.056*k,.026,h,.02,.01,tilt);
    }
    if(!lowDetail)for(const s of [-1,1]){
      star(shine,s*.412,cy+.008,k<0?-1.056:1.131,.082,ry+s*k*.164,-s*.15);
      dome(shine,s*.304,cy+.094,cz+k*.014,.018);
      dome(shine,s*.523,cy-.021,cz-k*.018,.018);
    }
  }
  // 双曲侧板和上沿。中间下凹，露出小熊和握住缰绳的前掌。
  const contour=t=>t<.5?
    [cubic(-1.044,-.643,-.665,-.107,t*2),cubic(.895,.946,.612,.612,t*2)]:
    [cubic(-.107,.491,.441,1.128,t*2-1),cubic(.612,.612,1.201,.873,t*2-1)];
  for(const s of [-1,1]){
    const sh=new T.Shape();
    sh.moveTo(-.757,.298);
    sh.bezierCurveTo(-.976,.391,-.982,.731,-1.044,.895);
    sh.bezierCurveTo(-.643,.946,-.665,.612,-.107,.612);
    sh.bezierCurveTo(.491,.612,.441,1.201,1.128,.873);
    sh.bezierCurveTo(1.045,.679,1.063,.348,.862,.298);
    sh.closePath();
    add(new T.ExtrudeGeometry(sh,{depth:.074,bevelEnabled:true,bevelThickness:.029,bevelSize:.024,bevelSegments:lowDetail?1:4,curveSegments:lowDetail?6:18}),color,s*.648+.037,0,0,0,-half);
    const outline=Array.from({length:36},(_,i)=>{
      const [z,y]=contour(i/35);return [s*.68,y,z];
    });
    tube(metal,outline,.053,44);
    path(a,fur,outline.map(([x,y,z])=>[x*.946,y+.036,z]),.048,44);
    tube(metal,[[s*.679,.458,-.956],[s*.696,.347,-.845],[s*.69,.307,-.58],[s*.69,.307,.706],[s*.68,.334,.956],[s*.677,.462,1.051]],.036,30);
    if(!lowDetail)tube(shine,outline.map(([x,y,z])=>[s*.72,y-.078,z]),.012,44);
    // 焊在侧面的冰晶与卷草纹。
    const sx=s*.717;
    if(!lowDetail){
      for(let j=0;j<6;j++){
        const t=j*PI/3,co=Math.cos(t),si=Math.sin(t);
        const at=(u,v)=>[sx,.636+u*co-v*si,.69+u*si+v*co];
        tube(pearl,[at(0,0),at(.165,0)],.014,4);
        tube(pearl,[at(.132,-.045),at(.083,0),at(.132,.045)],.012,5);
      }
      dome(shine,sx,.636,.69,.041);
      for(const [z,y,r] of [[.361,.509,.061],[-.063,.464,.044],[-.737,.617,.08]]){
        star(shine,sx,y,z,r,half*s);
      }
      tube(shine,[[sx,.415,-.758],[sx,.402,-.477],[sx,.414,.111],[sx,.447,.24]],.011,16);
      tube(pearl,[[sx,.465,-.523],[sx,.461,-.333],[sx,.472,-.208]],.009,12);
    }else star(shine,sx,.645,.69,.152,half*s);
    dome(metal,s*.676,.912,-1.046,.076);
    dome(metal,s*.673,.891,1.117,.075);
    // 巧克力色的缰绳分别收在左右掌心。
    path(a,0x693043,[[s*.248,.922,-.429],[s*.373,.894,-.546],[s*.534,.932,-.721],[s*.68,.973,-1.037]],.026,18);
    if(!lowDetail)tube(metal,[[s*.248,.943,-.429],[s*.373,.911,-.546],[s*.534,.949,-.721],[s*.68,.99,-1.037]],.008,18);
    loop(metal,s*.68,.973,-1.037,.058,.016,0,half);
  }
  // 靠背后方的礼盒。缎带与礼盒共用局部坐标。
  function gift(x,y,z,w,d,h,c,rib,angle){
    const co=Math.cos(angle),si=Math.sin(angle);
    const pt=(u,v,b)=>[x+w*(u*co+b*si),y+h+v*w,z+w*(b*co-u*si)];
    const slab=(col,b,width,height,depth,r=.019)=>box(col,x,y+b,z,width,height,depth,r,0,angle);
    slab(c,h*.464,w,h*.936,d,.031);
    slab(c,h*.91,w+.027,h*.204,d+.026,.02);
    slab(rib,h*.516,.166*w,h*1.046,d+.037,.009);
    slab(rib,h*.516,w+.04,h*1.049,.154*d,.01);
    for(const side of [-1,1]){
      if(!lowDetail)path(a,rib,[[0,.07,0],[.152,.253,.032],[.34,.29,.041],[.385,.148,.018],[.229,.082,.006],[0,.064,0]].map(([u,v,b])=>pt(u*side,v,b*side)),w*.053,16);
      else orb(rib,x+.074*side,y+h+.065,z,.096,.044,.047,0,0,.44*side);
    }
    orb(rib,x,y+h+w*.071,z,w*.099,w*.089,w*.092);
  }
  gift(-.432,.66,.812,.345,.402,.534,0x009575,0xffdd7e,-.093);
  gift(-.012,.666,.827,.449,.431,.688,0x7f50df,0xffc226,.063);
  gift(.427,.69,.824,.364,.399,.437,0xff9f1b,0xff2848,.103);
  // 两侧铃铛和悬垂灯串。
  const lights=[];
  for(const s of [-1,1]){
    const x=s*.598;
    loop(metal,x,.766,1.145,.05,.011);
    gild.rod(metal,x,.695,1.142,.046,.113,0,0,0,14,.085);
    gild.rod(shine,x,.64,1.142,.098,.024,0,0,0,20);
    dome(brass,x,.61,1.142,.034);
    const wire=[];
    for(let j=0;j<=12;j++){
      const f=j/12,xx=s*(.071+f*.548),yy=.943-.116*Math.sin(PI*f)-.053*f;
      const zz=1.282-.105*f*f;
      wire.push([xx,yy,zz]);
      if(j%3===1){
        orb(pearl,xx,yy-.025,zz,.033,.039,.033);
        lights.push([xx,yy-.019,zz+.046,.035]);
      }
    }
    tube(brass,wire,.012,16);
  }
  root.userData.lights=lights;
  // 小熊的白色身体和前掌。
  orb(white,0,.781,.056,.416,.415,.347,0,0,0,24);
  scarf(a,lowDetail);
  for(let s of [-1,1]){
    orb(white,s*.321,.831,-.134,.142,.156,.31,-.192,-s*.18,0,20);
    orb(0xa99afa,s*.293,.866,-.323,.147,.126,.083,0,0,0,16);
    orb(white,s*.269,.916,-.445,.144,.136,.128,0,0,0,22);
    orb(white,s*.194,.963,-.394,.069,.079,.081);
  }
  const hull=a.finish();hull.name='sleigh';
  const filigree=gild.finish();filigree.name='runners';
  Object.assign(filigree.children[0].material,{shininess:34,specular:new T.Color(0xffd98f),emissive:new T.Color(0x301501)});
  const head=bear(root,lowDetail);
  root.userData.drive=function(time,steer=0,speed=0,greet=0){
    const bounce=Math.sin(time*3.1)*.013+Math.min(1,speed*.04)*Math.sin(time*12.8)*.01;
    head.position.y=1.518+bounce+greet*.07;
    const idle=Math.max(0,1-speed*.19),phase=(time+number*.003)%6;
    head.rotation.set(.057+idle*.045+Math.cos(time*3.1)*.011,-steer*.26+idle*.365+Math.sin(time*1.55)*.036,-steer*.088+idle*.119+Math.cos(time*1.55)*.018);
    head.rotation.z+=greet*.19;head.rotation.x+=greet*.12;
    head.userData.expression(greet>.1?1:phase>2.78&&phase<2.92?2:phase<1.72||phase>4.42?1:0);
  };
  return root;
}
// 首页橱窗。绸带和灯串、圆角礼盒、层叠的松枝和积雪合在同一组几何体内。
global.makeSnowDisplay=function(parent){
  const a=meshBatch(parent),{orb,add,box}=a;
  const ribbon=0xffb31c,snow=0xf2f8ff,points=[];
  function curve(points,c,r,closed=false,n=32){
    const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
    add(new T.TubeGeometry(line,n,r,8,closed),c,0,0,0);
  }
  const x=1.56,z=-.535;
  // 光滑的波浪下摆，雪沿顺着松枝下垂。
  function skirt(y,r,h,c,phase){
    const geo=patch(96,26,(u,q)=>{
      const v=Math.max(0,(q*26-4)/22),edge=Math.min(1,q*6.5);
      const t=tau*u,scallop=.5+.5*Math.cos(t*8+phase);
      const radius=r*(1-v)*(.965+.035*scallop)*(1-.16*Math.sin(v*PI))*[0,.8,.958,.99,1][Math.round(edge*4)];
      const hem=(.054*scallop+.046*(1-edge*edge))*(1-v)**3*edge;
      return [x+Math.cos(t)*radius,y+v*h-hem,z-Math.sin(t)*radius];
    });
    add(geo,c,0,0,0);

  }
  a.rod(0x854332,x,.204,z,.089,.427);
  for(let j=0;j<4;j++){
    const y=.343+.366*j,r=.658-.099*j,h=j===3?.616:.902;
    skirt(y,r,h,[0x006355,0x01846e,0x039873,0x0ea67a][j],j);
    skirt(y+.204,r*(1-.204/h)*1.03,h-.136,snow,j);
    const line=[];
    for(let k=0;k<72;k++){
      const t=tau*k/72,b=.093+.045*Math.cos(t*4+j*.26),rad=r*(1-b/h)*(1-.15*Math.sin(b*PI/h));
      const px=x+rad*Math.cos(t),pz=z+rad*Math.sin(t);
      line.push([px,y+b,pz]);
      if(k%5===0&&k<37)points.push([px,y+b,pz+.016,.021]);
      if(k%9===3&&k<37){
        const col=[0xf01936,0xffb400,0xff2c55,0x9651e7][(j+Math.floor(k/9))%4];
        orb(col,px+.072*Math.cos(t),y+b-.051,pz+.072*Math.sin(t),.063,.067,.063,0,0,0,20);
        orb(0xfff3be,px+.072*Math.cos(t)-.018,y+b-.024,pz+.072*Math.sin(t)+.046,.012,.014,.012);
      }
    }
    curve(line,0xffb621,.011,true,90);
  }
  const star=new T.Shape();
  for(let i=0;i<10;i++){
    const angle=tau*i/10,r=i%2?.094:.173;
    star[i?'lineTo':'moveTo'](r*Math.sin(angle),r*Math.cos(angle));
  }
  star.closePath();
  add(new T.ExtrudeGeometry(star,{depth:.04,bevelThickness:.025,bevelSize:.022,bevelSegments:4}),0xffb600,x,2.18,z,-.06,-.2,.067);
  points.push([x,2.18,z+.098,.091]);
  // 树下的双层蝴蝶结礼物。
  function gift(x,z,w,h,turn,c,rib){
    const C=Math.cos(turn),S=Math.sin(turn);
    const point=(u,v,b)=>[x+w*(u*C+b*S),h+v*w,z+w*(b*C-u*S)];
    const part=(col,y,width,height,depth,r)=>box(col,x,y,z,width*w,height,depth*w,r*w,0,turn);
    part(c,h*.46,1,.92*h,1,.072);
    part(c,h*.878,1.079,h*.253,1.079,.05);
    part(rib,h*.51,.174,h*1.03,1.09,.018);
    part(rib,h*.51,1.09,h*1.03,.174,.018);
    for(const s of [-1,1]){
      const loop=[[0,.07,0],[.2,.298,.01],[.352,.3,.033],[.388,.155,.036],[.25,.093,.008],[0,.07,0]];
      curve(loop.map(([u,v,b])=>point(u*s,v,b*s)),rib,w*.048);
    }
    orb(rib,x,h+w*.076,z,.117*w,.105*w,.109*w);
  }
  gift(1.49,.428,.405,.394,-.226,0xff3355,0xffc034);
  gift(1.297,.789,.239,.225,.354,0xffc331,0xde2355);
  // 雪沿和底座的小灯。
  for(let i=0;i<100;i++){
    const t=tau*i/100;
    orb(snow,1.825*Math.sin(t),-.024,1.825*Math.cos(t),.087,.051+.015*Math.sin(13*t),.087,0,0,0,10);
    if(i%2===0&&Math.cos(t)>.1){
      const xx=1.887*Math.sin(t),zz=1.887*Math.cos(t);
      orb(ribbon,xx,-.128,zz,.031,.031,.031);
      points.push([xx,-.117,zz+.038,.031]);
    }
  }
  const group=a.finish();
  group.children[0].receiveShadow=true;
  return points;
};
global.makeSleigh=makeSleigh;
})(window);
