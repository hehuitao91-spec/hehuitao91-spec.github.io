/* 圣诞海岸静态景物。模型单位为米，房屋、雪人、星星朝本地 +Z。 */
(function(global){
'use strict';
global.makeCoastProps=function(){
  const T=global.THREE, V=(x,y,z)=>new T.Vector3(x,y,z), tau=Math.PI*2;
  const white=0xfff4df, red=0xe82949, navy=0x303467, glass=0xffda6b, gold=0xffb32d;
  const snow=0xf6fcff, trim=0x9d2440, fir=0x067660, mint=0x14b68d, bulb=0xffeea8;
  const materials=new Map(), primitives=new Map(), up=V(0,1,0);
  function group(parent,x=0,y=0,z=0){
    const obj=new T.Group(); obj.position.set(x,y,z);if(parent)parent.add(obj);return obj;
  }
  function shape(p,geo,color,x=0,y=0,z=0){
    if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color}));
    const m=new T.Mesh(geo,materials.get(color));m.position.set(x,y,z);p.add(m);return m;
  }
  function primitive(key,make){
    if(!primitives.has(key))primitives.set(key,make());
    return primitives.get(key);
  }
  function block(p,c,x,y,z,w,h,d){
    const m=shape(p,primitive('box',()=>new T.BoxGeometry()),c,x,y,z);
    m.scale.set(w,h,d);return m;
  }
  function round(p,c,x,y,z,rx,ry,rz,detail=0){
    const g=primitive('stone'+detail,()=>new T.IcosahedronGeometry(1,detail));
    const m=shape(p,g,c,x,y,z);m.scale.set(rx,ry,rz);return m;
  }
  function drum(p,c,x,y,z,rt,rb,h,sides=12,open=false){
    const k=[rt,rb,sides,open].join();
    const m=shape(p,primitive(k,()=>new T.CylinderGeometry(rt,rb,1,sides,1,open)),c,x,y,z);
    m.scale.y=h;return m;
  }
  function strut(p,c,start,end,r,rTop=r,sides=6,open=false){
    const dir=end.clone().sub(start),mid=end.clone().lerp(start,.5);
    const m=drum(p,c,mid.x,mid.y,mid.z,rTop,r,dir.length(),sides,open);
    m.quaternion.setFromUnitVectors(up,dir.normalize());return m;
  }
  // Small, two-sided folds, built without relying on the renderer's material side.
  function panel(p,c,points,indices,back=true){
    const verts=[];
    for(let i=0;i<indices.length;i+=3){
      const a=points[indices[i]],b=points[indices[i+1]],d=points[indices[i+2]];
      verts.push(...a,...b,...d);if(back)verts.push(...a,...d,...b);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
    return shape(p,geo,c);
  }
  function ring(p,c,h,r,t,n=16){
    const k='ring'+[r,t,n].join();
    const m=shape(p,primitive(k,()=>new T.TorusGeometry(r,t,5,n)),c,0,h,0);
    m.rotation.x=-Math.PI/2;return m;
  }
  function star(p,y,r){
    const points=[[0,y,.35*r],[0,y,-.35*r]],ids=[];
    for(let i=0;i<10;i++){
      const a=tau*i/10,s=i%2?r*.48:r;
      points.push([s*Math.sin(a),y+s*Math.cos(a),0]);
      ids.push(0,2+(i+1)%10,2+i,1,2+i,2+(i+1)%10);
    }
    panel(p,glass,points,ids,false);
  }
  function present(p,x,z,s,base,ribbon,turn){
    const gift=group(p,x,0,z);
    gift.scale.setScalar(s);gift.rotation.y=turn;
    block(gift,base,0,.435,0,1,.91,1);
    block(gift,base,0,.905,0,1.08,.21,1.08);
    block(gift,ribbon,0,.51,0,.18,1.02,1.09);
    block(gift,ribbon,0,.51,0,1.09,1.03,.18);
    // 两片折起的缎带。
    for(const k of [-1,1]){
      panel(gift,ribbon,[[0,1.045,0],[k*.26,1.28,-.08],[k*.38,1.23,.06],[k*.32,1.065,.14]],
        [0,1,2,0,2,3,0,3,1]);
    }
  }
  function christmasTree(){
    const p=group();
    drum(p,0x7b4548,0,.79,0,.24,.33,1.67,8,true);
    for(let i=0;i<4;i++){
      const tier=group(p,0,1.06+i*1.25,0);tier.rotation.y=i*.53;
      const r=2.31-.42*i,h=i===3?2.03:2.64,n=16;
      drum(tier,[0x075f56,0x008365,0x029778,0x13a988][i],0,h*.5,0,0,r,h,n);
      // 每层积雪只覆盖树梢，露出可以缠绕灯串的绿枝。
      const heights=[.76,.75,.69,.68],base=heights[i],capH=h-base+.14;
      drum(tier,snow,0,base+capH*.5,0,0,r*(1-base/h)+.13,capH,n);
      // 下垂的金丝、交错的暖灯与挂球共用同一圈采样点。
      const points=[],indices=[];
      for(let j=0;j<n;j++){
        const a=tau*j/n,y=.295+.17*Math.cos(4*a),radius=(1-y/h)*r+.045;
        const x=radius*Math.sin(a),z=radius*Math.cos(a),u=j*2,v=(u+2)%(n*2);
        points.push([x,y-.04,z],[x,y+.04,z]);
        indices.push(u,v,u+1,v,v+1,u+1);
        if(j%2===0){
          const c=j%4?[red,0xada1ff,red,gold][Math.floor(j/4)]:bulb;
          const size=j%4?.195:.12;
          round(tier,c,x,y,z,size,size,size);
        }
      }
      panel(tier,glass,points,indices,false);
    }
    star(p,7.23,.82);
    present(p,-.85,.53,.88,red,glass,.32);
    present(p,.68,-.48,.8,0x8455ed,bulb,-.48);
    return p;
  }
  function snowFriend(){
    const p=group();
    const ball=primitive('snowball',()=>new T.SphereGeometry(1,12,7));
    shape(p,ball,snow,0,.685,0).scale.set(.805,.845,.78);
    shape(p,ball,snow,0,1.84,0).scale.set(.65,.63,.637);
    // 斜戴的绒帽、条纹围巾和胡萝卜。
    const cap=group(p,0,2.21,0);cap.rotation.z=-.22;
    drum(cap,red,0,.205,0,.315,.585,.495,12);
    drum(cap,white,0,0,0,.625,.64,.162,12);
    round(cap,snow,0,.54,0,.21,.21,.21);
    drum(p,red,0,1.4,0,.562,.598,.275,12);
    drum(p,glass,0,1.43,0,.58,.59,.053,12,true);
    const tail=group(p,-.317,1.385,.518);tail.rotation.set(-.32,0,-.235);
    block(tail,red,0,-.31,0,.232,.652,.124);
    block(tail,glass,0,-.528,0,.234,.069,.133);
    strut(p,0xff7224,V(0,1.822,.595),V(.12,1.79,.968),.116,.015,8,true);
    for(const k of [-1,1]){
      round(p,0x22224c,k*.225,1.93,.594,.066,.09,.054);
      round(p,0xff8c99,k*.36,1.78,.517,.112,.063,.045).rotation.y=.58*k;
      strut(p,0x743e43,V(k*.558,1,.02),V(k*1.053,1.577,.11),.063,.04,6,true);
      strut(p,0x743e43,V(k*.894,1.373,.07),V(k*1.202,1.42,.073),.045,.037,6,true);
    }
    round(p,navy,0,1.012,.714,.093,.093,.084);
    round(p,navy,0,.69,.776,.093,.093,.084);
    return p;
  }
  function beacon(){
    const p=group();
    drum(p,navy,0,.33,0,2.94,3.15,.77,20);
    drum(p,0x9caeb6,0,.83,0,2.73,2.93,.36,20);
    for(let i=0;i<5;i++){
      drum(p,i%2?white:red,0,2.14+i*2.35,0,2.58-(i+1)*.215,2.58-i*.215,2.35,20,true);
    }
    // Stone entrance and a staggered spiral of blue windows.
    block(p,white,0,2.18,2.45,1.55,2.52,.35);
    block(p,navy,0,2.1,2.64,1.17,2.32,.08);
    block(p,0xffb124,.33,2.02,2.71,.12,.12,.12);
    for(let i=0;i<6;i++){
      const w=group(p);w.rotation.y=i*tau/3+.45+(i>=3?1:0);
      const y=i<3?4.57:9.17,z=i<3?2.24:1.82;
      block(w,navy,0,y,z,.61,1.09,.19);
      block(w,glass,0,y,z+.104,.39,.83,.05);
      block(w,white,0,y-.59,z+.065,.85,.14,.36);
    }
    drum(p,navy,0,12.99,0,2.17,1.41,.6,20);
    drum(p,fir,0,13.35,0,2.36,2.29,.29,20);
    ring(p,navy,14.15,2.19,.065,16);
    for(let i=0;i<16;i++){
      const a=tau*i/16;block(p,navy,2.19*Math.sin(a),13.78,2.19*Math.cos(a),.083,.71,.083);
    }
    drum(p,white,0,13.85,0,1.39,1.47,.8,16);
    drum(p,navy,0,14.29,0,1.53,1.52,.19,16);
    drum(p,bulb,0,15.09,0,1.25,1.25,1.48,12);
    for(let i=0;i<8;i++){
      const a=tau*i/8;block(p,navy,1.3*Math.sin(a),15.1,1.3*Math.cos(a),.16,1.62,.16);
    }
    drum(p,navy,0,15.91,0,1.61,1.69,.25,16);
    drum(p,red,0,16.59,0,.18,1.83,1.21,16);
    drum(p,navy,0,17.55,0,.078,.1,.82,8);
    drum(p,snow,0,16.86,0,.16,1.54,1.04,16);
    star(p,18.28,1.05);
    return p;
  }
  function villa(){
    const p=group(),roof=0xc73250;
    block(p,white,0,2.58,0,6.7,5.35,5.3);
    block(p,0xf2c383,0,.23,0,6.84,.49,5.46);
    block(p,0xfcc884,0,5.17,0,6.94,.33,5.57);
    for(const sign of [-1,1]){
      panel(p,white,[[-3.37,5.28,sign*2.64],[3.37,5.28,sign*2.64],[0,7.03,sign*2.64]],[0,1,2]);
      const half=group(p,sign*1.81,6.08,0);half.rotation.z=-sign*.495;
      block(half,roof,0,0,0,4.2,.29,6.07);
      block(half,trim,sign*2.075,-.087,0,.21,.29,6.15);
      block(half,snow,0,.271,0,4.337,.29,6.265);
      for(let k=-3;k<=3;k++){
        round(half,bulb,sign*2.085,-.31,k*.91,.13,.13,.13);
        round(half,bulb,k*.61,-.14,3.078,.104,.104,.104);
      }
    }
    block(p,snow,0,7.344,0,.415,.282,6.32);
    block(p,0xffe4b2,2.12,6.27,-1.52,.84,1.91,.8);
    block(p,trim,2.12,7.24,-1.52,1.01,.31,.97);
    block(p,snow,2.12,7.46,-1.52,1.095,.175,1.068);
    const wreath=group(p,0,5.846,2.84);
    wreath.rotation.x=Math.PI/2;
    ring(wreath,fir,0,.44,.125,12);
    for(const side of [-1,1]){
      round(p,red,.16*side,6.267,3.004,.229,.15,.09).rotation.z=.188*side;
      round(p,glass,.448*side,5.784,2.954,.089,.093,.074);
    }
    block(p,trim,0,1.38,2.69,1.32,2.65,.13);
    block(p,red,0,1.4,2.78,1.02,2.31,.06);
    block(p,0xecc899,0,.17,2.98,1.68,.34,.67);
    round(p,gold,.33,1.39,2.88,.09,.09,.09);
    function windowAt(w,x,y,z,shutters,flowers){
      block(w,0xffe7ad,x,y,z,1.32,1.68,.18);
      block(w,navy,x,y,z+.11,1.11,1.43,.084);
      block(w,glass,x,y+.11,z+.17,.88,1.02,.05);
      block(w,white,x,y+.1,z+.21,.073,1.14,.05);
      block(w,white,x,y+.21,z+.21,1.04,.073,.05);
      if(shutters)for(const k of [-1,1]){
        block(w,fir,x+k*.859,y,z+.07,.47,1.56,.17);
        for(let i=0;i<4;i++)block(w,mint,x+k*.859,y-.49+i*.33,z+.18,.4,.09,.08);
      }
      if(flowers){
        block(w,trim,x,y-.78,z+.22,1.54,.34,.56);
        round(w,fir,x,y-.54,z+.26,.9,.36,.35);
        for(let i=-1;i<=1;i++)round(w,i?red:bulb,x+i*.5,y-.4+i*.08,z+.5,.22,.23,.2);
      }
    }
    for(const side of [-1,1]){
      const flank=group(p);flank.rotation.y=side*Math.PI/2;
      for(const y of [1.65,3.96]){
        windowAt(p,side*1.98,y,2.66,true,y>2);
        for(const x of [-1.19,1.19])windowAt(flank,x,y,3.37,false,false);
      }
      const rear=group(p);rear.rotation.y=Math.PI;
      windowAt(rear,side*1.75,3.96,2.66,true,false);
    }
    windowAt(p,0,3.96,2.66,false,true);
    return p;
  }
  function sailboat(){
    const p=group();
    for(const [y,h,c,r1,r2] of [[.22,.64,navy,1,.84],[.66,.27,white,1.04,.99],[.89,.22,red,1.05,1.04]]){
      const hull=drum(p,c,0,y,0,r1,r2,h,10);hull.scale.x=3.9;hull.scale.z=1.36;
    }
    block(p,white,-.8,1.26,0,2.32,.59,1.39);
    block(p,navy,-.8,1.62,0,2.21,.34,1.32);
    drum(p,navy,0,4.52,0,.052,.09,7.43,8);
    panel(p,red,[[0,8.2,0],[0,7.51,0],[-1.6,7.92,.16]],[0,1,2]);
    for(const side of [-1,1]){
      const x=3.3*side,b=side<0?2.02:1.3,t=side<0?7.6:6.67;
      const sail=(k,u)=>[.16*side+(x-.16*side)*(1-k)*u,b+(t-b)*k,Math.sin(Math.PI*u)*.64*(1-k)];
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        const a=i/4,d=a+.25;
        panel(p,i===1?(side<0?fir:gold):white,
          [sail(a,j/3),sail(a,(j+1)/3),sail(d,j/3),sail(d,(j+1)/3)],i===3?[0,1,2]:[0,1,2,1,2,3]);
      }
    }
    return p;
  }
  function hotBalloon(){
    const p=group(),n=16,profile=[[.76,2.62],[1.21,3.52],[2.24,4.7],[3.45,6.31],[3.97,7.77],[3.75,9.32],[2.82,10.72],[1.68,11.53],[.02,11.83]];
    for(let i=0;i<n;i++){
      const pts=[],idx=[];
      profile.forEach(([r,h],k)=>{
        for(let j=0;j<=2;j++){
          const a=(i+.5*j)*tau/n,s=r*(j===1?1.04:.984);
          pts.push([s*Math.sin(a),h,s*Math.cos(a)]);
          const v=k*3+j;if(k&&j)idx.push(v-4,v-3,v-1,v-3,v,v-1);
        }
      });
      panel(p,[red,white,fir,white][i%4],pts,idx,false);
    }
    drum(p,navy,0,2.59,0,.86,.69,.45,12);
    drum(p,gold,0,1.73,0,.18,.32,.66,8);
    for(const x of [-1,1])for(const z of [-1,1])strut(p,navy,V(x*.64,.84,z*.64),V(x*.49,2.62,z*.49),.046);
    block(p,0xa95223,0,.48,0,1.26,.95,1.26);block(p,0xed8c2e,0,.92,0,1.42,.23,1.42);
    return p;
  }
  function windmill(){
    const p=group();
    drum(p,white,0,4.86,0,2.11,3.04,9.92,16);
    drum(p,0xeac181,0,.34,0,3.09,3.2,.74,16);
    drum(p,navy,0,9.77,0,2.55,2.55,.34,16);
    drum(p,red,0,10.99,0,.13,2.61,2.35,16);
    drum(p,snow,0,11.385,0,.07,2.121,1.946,16);
    star(p,12.796,.89);
    block(p,fir,0,1.59,3.04,1.36,3.2,.42);
    for(let k=0;k<6;k++){
      const w=group(p);w.rotation.y=k*tau/6;
      block(w,navy,0,5.33,2.53,.78,1.38,.22);
      block(w,glass,0,5.33,2.64,.56,.97,.08);
    }
    strut(p,navy,V(0,9.24,1.9),V(0,9.24,3.48),.27);
    for(let i=0;i<4;i++){
      const blade=group(p,0,9.24,3.28);blade.rotation.z=.51+i*Math.PI/2;
      block(blade,trim,0,3.19,0,.25,6.38,.2);
      block(blade,white,.71,4.11,0,1.31,4.4,.15);
      block(blade,red,1.34,4.11,0,.11,4.49,.19);
      for(let j=0;j<5;j++)block(blade,red,.69,1.95+j*1.09,0,1.44,.11,.21);
    }
    strut(p,red,V(0,9.24,3.37),V(0,9.24,3.86),.64,.47,12);
    round(p,gold,0,9.24,3.92,.31,.31,.23);
    return p;
  }
  const pine=group(),rock=group(),gifts=group();
  drum(pine,0x7b4548,0,.77,0,.21,.27,1.62,7);
  for(let i=0;i<3;i++){
    const r=1.49-i*.28,y=2.07+i*.92;
    drum(pine,[0x075f56,0x0a846e,0x12a689][i],0,y,0,.02,r,2.35,10);
    drum(pine,snow,0,y+.29,0,.02,r*.85,1.99,10);
  }
  round(rock,0xe6f1ff,0,.271,0,1.67,1.255,1.26,1).rotation.set(.32,.21,.18);
  round(rock,snow,-1.09,.18,.7,.865,.76,.851,1).rotation.z=.24;
  round(rock,snow,.81,.35,.58,.84,.96,.79,1).rotation.x=.69;
  present(gifts,0,-.188,1.355,red,glass,.094);
  present(gifts,-.683,.53,.817,0x825be9,white,-.34);
  present(gifts,.64,.533,.94,mint,bulb,.2);
  // 保持原场景的道具键名，复用海岸路线散布与分块合并。
  const props={palm:christmasTree(),light:beacon(),house:villa(),boat:sailboat(),balloon:hotBalloon(),pine,rock,bush:snowFriend(),gifts,windmill:windmill()};
  for(const name in props){props[name].name=name;props[name].updateMatrixWorld(true);}
  return props;
};
})(window);
