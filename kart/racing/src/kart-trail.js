// 两条接地痕迹、双喷尾焰和一个粒子池。模型局部坐标与各自的后轮/滑板和喷口对齐。
(function(root){
'use strict';
const T=root.THREE;
root.makeSleighTrail=function(scene,track,winter=true){
  const count=60, capacity=208, V=T.Vector3;
  const contactX=winter?.69:.796,contactZ=winter?1.08:.764;
  const portX=winter?.69:.333,portY=winter?.196:.28,portZ=winter?1.382:1.352;
  const dynamic=(geo,name,n,size)=>{
    const attr=new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,attr);return attr;
  };
  const indices=[];
  for(let i=0;i<count-1;i++)for(const j of [i*4,i*4+2])indices.push(j,j+1,j+4,j+1,j+5,j+4);
  function ribbon(fragmentShader){
    const geo=new T.BufferGeometry();
    geo.setIndex(indices);
    const pos=dynamic(geo,'position',count*4,3),data=dynamic(geo,'trail',count*4,4);
    const mat=new T.ShaderMaterial({
      transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
      uniforms:{night:{value:0},time:{value:0}},
      vertexShader:`
        attribute vec4 trail;
        varying vec4 v;
        void main(){
          v=trail;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader
    });
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=false;
    return {mesh,pos,data,draw(n,night,time){
      mesh.visible=n>1;
      if(!mesh.visible)return;
      geo.setDrawRange(0,(n-1)*12);
      mat.uniforms.night.value=Number(night);
      mat.uniforms.time.value=time;
      pos.needsUpdate=data.needsUpdate=true;
    }};
  }
  const marks=ribbon(winter?`
    varying vec4 v; uniform float night;
    void main(){
      float x=abs(v.x),a=v.y,power=v.z,drift=v.w;
      float ridges=1.-smoothstep(.08,.36,abs(x-.46));
      vec3 snow=mix(mix(vec3(.29,.52,.72),vec3(.13,.29,.62),night),vec3(.89,.98,1.),ridges);
      vec3 glow=mix(vec3(.19,.33,.97),vec3(.36,1.,1.),1.-smoothstep(.18,.8,x));
      float opacity=mix((.45+.24*drift)*(1.-smoothstep(.48,.8,x)),.58*(1.-smoothstep(.1,1.,x)),power);
      gl_FragColor=vec4(mix(snow,glow,power),opacity*a);
    }`:`
    varying vec4 v;
    void main(){
      float x=abs(v.x);
      float tread=1.-smoothstep(.77,1.,x);
      float grooves=smoothstep(.035,.10,abs(x-.43));
      gl_FragColor=vec4(.05,.04,.12,v.y*tread*(.31+.34*grooves));
    }`);
  // 从尾端白金色的喷口逐渐过渡到冰蓝、紫色，细线沿喷射方向流动。
  const jets=ribbon(`
    varying vec4 v; uniform float time;
    void main(){
      float t=v.y,jet=v.z,a=v.w;
      float phase=t*19.-time*23.;
      float x=abs(v.x+.044*t*sin(phase));
      float ripple=.04*sin(phase+v.x*2.)+.038*sin(phase*1.82);
      float core=1.-smoothstep(.08,.24+ripple,x+.16*t);
      float gold=1.-smoothstep(.22,.4+ripple,x+.65*t);
      float halo=1.-smoothstep(.15,.94,x);
      float edge=1.-smoothstep(.0,.062,abs(x-.59-ripple*.64));
      float spark=pow(.5+.5*cos(phase+v.x),4.);
      vec3 light=mix(vec3(.26,.13,1.),vec3(.0,.96,1.),1.-smoothstep(.38,.81,x));
      light=mix(light,vec3(1.,.66,.07),gold);
      vec3 flame=mix(vec3(.64,.15,1.),vec3(1.,.28,.045),1.-smoothstep(.38,.76,x));
      flame=mix(flame,vec3(1.,.91,.16),1.-smoothstep(.15,.41+ripple,x+.18*t));
      light=mix(light,flame,jet);
      light=mix(light,vec3(1.,1.,.98),core);
      light=mix(light,vec3(1.,.93,.44),edge*(.24+.65*spark)*jet);
      float alpha=max(halo*(1.42+.25*ripple),edge*(.23+.54*spark)*jet);
      gl_FragColor=vec4(light,min(1.,alpha)*a*(1.-smoothstep(.26,1.,t)));
    }`);
  const dust=new T.BufferGeometry();
  const centers=dynamic(dust,'position',capacity,3),attrs=dynamic(dust,'spark',capacity,4);
  const flakes=new T.Points(dust,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{height:{value:800}},
    vertexShader:`
      attribute vec4 spark; varying vec3 style; uniform float height;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(.5*height*projectionMatrix[1][1]*spark.x/max(.2,-p.z),1.,height*.1);
        style=spark.yzw;
      }`,
    fragmentShader:`
      varying vec3 style;
      void main(){
        vec2 p=abs(gl_PointCoord*2.-1.);
        float r=length(p);
        float a=(1.-smoothstep(.18,.96,r))*.9;
        vec3 color=${winter?'vec3(.9,.97,1.)':'vec3(.82,.78,.75)'};
        if(style.y>1.5){
          a=.56*pow(max(0.,1.-r),2.)+1.-smoothstep(.14,.34,r);
          color=mix(vec3(1.,.98,.78),vec3(1.,.56,.012),smoothstep(.07,.34,r));
        }else if(style.y>.5){
          float crossDist=pow(sqrt(p.x)+sqrt(p.y),2.);
          float star=1.-smoothstep(.71,1.04,crossDist);
          a=min(1.,star+.45*pow(max(0.,1.-r),2.));
          color=mix(style.z>.42?vec3(1.,.72,.16):vec3(.31,.99,1.),vec3(1.),1.-smoothstep(.04,.42,r));
        }
        gl_FragColor=vec4(color,a*style.x);
      }`
  }));
  flakes.onBeforeRender=r=>flakes.material.uniforms.height.value=r.domElement.height;
  flakes.frustumCulled=false;
  marks.mesh.renderOrder=2;jets.mesh.renderOrder=3;flakes.renderOrder=4;
  scene.add(marks.mesh,flakes,jets.mesh);
  const pair=()=>[new V(),new V()];
  const rows=Array.from({length:count},()=>({pos:pair(),tip:pair(),right:new V()}));
  const particles=Array.from({length:capacity-2},()=>({p:new V(),v:new V(),life:0}));
  const now=pair(),tips=pair(),across=new V(),back=new V(),axis=new V(),q=new V();
  const rand=Math.random;
  let head=0,n=0,cursor=0,carry=0,lastD=-1,land=0,time=0;
  function clear(){
    head=n=cursor=carry=land=time=0;lastD=-1;
    marks.mesh.visible=jets.mesh.visible=flakes.visible=false;
    for(const pt of particles)pt.life=0;
  }
  clear();
  function particle(){
    const pt=particles[cursor];
    cursor=(cursor+1)%particles.length;
    return pt;
  }
  function update(s,dt,body,reduce,night){
    if(s.d<lastD)clear();
    time+=dt;
    const drift=Math.min(1,Math.abs(s.drift)*1.36);
    const power=s.boost>0?1:0,jet=s.jet>0?1:0;
    const moving=s.speed>.7&&!s.hit;
    const air=!!s.air;
    const landing=(s.land||0)>land;
    land=s.land||0;
    body.updateWorldMatrix(true,false);
    across.set(1,0,0).transformDirection(body.matrixWorld);across.y=0;across.normalize();
    back.set(0,0,1).transformDirection(body.matrixWorld);
    for(let side=0;side<2;side++){
      const dir=side?1:-1;
      const p=now[side].set(dir*contactX,0,contactZ).applyMatrix4(body.matrixWorld);
      const d=s.d-contactZ;
      p.y=track.at(d).y+(track.rise?track.rise(d):0)+.039;
      tips[side].set(dir*portX,portY,portZ).applyMatrix4(body.matrixWorld);
    }
    if(moving){
      if(lastD<0||s.d-lastD>.105){
        head=(head+1)%count;n=Math.min(count,n+1);lastD=s.d;
      }
      const row=rows[head];
      for(let j=0;j<2;j++){row.pos[j].copy(now[j]);row.tip[j].copy(tips[j])}
      row.right.copy(across);row.d=s.d;row.power=power;row.drift=drift;
      row.pressure=air?0:winter?1:Math.max(drift>.12?drift:0,Math.max(0,land-.16)*4);
    }else{
      n=0;lastD=-1;
    }
    // 雪橇接地即留痕，卡丁车只在漂移和落地瞬间留下胎印。
    let marked=false;
    for(let i=0;i<n;i++){
      const row=rows[(head-i+count)%count],dist=s.d-row.d;
      if(dist>10){n=i;break}
      const shine=winter?row.power*Math.max(0,1-dist/6.5):0;
      const width=winter?.102+.065*row.drift+shine*(reduce?.24:.51):.184;
      const alpha=row.pressure*Math.max(0,1-dist/9.5)*(1-i/count);
      if(alpha>0)marked=true;
      for(let j=0;j<4;j++){
        const k=i*4+j,p=row.pos[j>>1],dir=j%2?1:-1;
        marks.pos.setXYZ(k,p.x+dir*width*row.right.x,p.y+.02*shine,p.z+dir*width*row.right.z);
        marks.data.setXYZW(k,dir,alpha,Math.min(1,shine*1.65),row.drift);
      }
    }
    marks.draw(marked?n:0,night,time);
    // 等距重采样，低帧率也能保持完整的喷流轮廓。越靠近喷口越跟随车身姿态。
    const fullJet=power&&(!reduce||!winter);
    if(moving&&((air&&winter)||fullJet)){
      const length=fullJet?(reduce?2.4:4.7+jet*1.35+Number(air)):2.95;
      const stepCount=26;
      let i=0;
      for(let k=0;k<stepCount;k++){
        const t=k/(stepCount-1),z=t*length;
        while(i+1<n&&s.d-rows[(head-i-1+count)%count].d<z)i++;
        const r=rows[(head-i+count)%count],b=i+1<n?rows[(head-i-1+count)%count]:r;
        const f=r===b?0:(z-s.d+r.d)/Math.max(.001,r.d-b.d);
        const width=fullJet?((winter?.25:.176)+(winter?.33:.19)*Math.sin(Math.PI*Math.pow(t,.59)))*(1.+.27*jet)*(1-.35*t):.108;
        const inertia=(r===b?0:.8)*Math.min(1,z*.78);
        axis.copy(r.right).lerp(b.right,f).lerp(across,1-inertia);
        for(let j=0;j<2;j++){
          q.copy(r.tip[j]).lerp(b.tip[j],f).sub(tips[j]).multiplyScalar(inertia);
          q.addScaledVector(back,z*(1-inertia)).add(tips[j]);
          q.y+=.032*Math.sin(t*Math.PI);
          for(let m=0;m<2;m++){
            const dir=m?1:-1,a=k*4+2*j+m;
            jets.pos.setXYZ(a,q.x+dir*width*axis.x,q.y,q.z+dir*width*axis.z);
            jets.data.setXYZW(a,dir,t,jet,fullJet?1:.57);
          }
        }
      }
      jets.draw(stepCount,night,reduce?0:time);
    }else jets.mesh.visible=false;
    if(reduce){
      flakes.visible=false;
      for(const pt of particles)pt.life=0;
      return;
    }
    // 落地时雪粉或路尘沿两侧扩散，保留一部分前进速度。
    if(landing){
      for(let i=0;i<(winter?60:22);i++){
        const pt=particle(),side=i%2,dir=side?1:-1;
        pt.p.copy(now[side]).addScaledVector(back,rand()*2-2);
        pt.p.y+=.12;
        pt.v.copy(across).multiplyScalar(dir*(2.4+rand()*10));
        pt.v.addScaledVector(back,-s.speed*(.62+rand()*.35));
        pt.v.y=winter?rand()*4.5+1.:rand()*2.2+.55;
        pt.life=pt.duration=.2+rand()*.2;
        pt.size=winter?.25+rand()*.63:.17+rand()*.34;pt.star=false;pt.tint=0;
      }
    }
    if(moving){
      const magic=(air&&winter)||power;
      const rate=winter?18+drift*126+power*144+jet*42+(air?55:0):
        power?70+jet*30:!air&&drift>.12?drift*86:0;
      carry+=dt*Math.min(1,s.speed/12)*rate;
      const total=Math.floor(carry);carry-=total;
      for(let i=0;i<total;i++){
        const side=cursor%2,dir=side?1:-1,pt=particle();
        const prev=rows[(head-1+count)%count];
        pt.p.copy(magic?tips[side]:now[side]);
        if(n>1)pt.p.lerp(magic?prev.tip[side]:prev.pos[side],(i+.5)/total);
        pt.p.y+=.053;
        pt.star=winter?magic&&rand()>.17:magic||rand()>.61;
        pt.tint=winter?rand():magic?jet:1;
        pt.p.addScaledVector(across,(rand()-.5)*(magic?.46:.14));
        pt.v.copy(across).multiplyScalar(dir*(.34+rand()*(.8+drift*3.6+power*2.6)));
        pt.v.y=.6+rand()*(1.4+drift*2.4+power*3.6);
        pt.life=pt.duration=.18+rand()*.2;
        pt.size=pt.star?.14+rand()*.215:(.053+.124*rand())*(1+drift*.86);
      }
    }
    let alive=0;
    if(fullJet&&moving)for(const p of tips){
      centers.setXYZ(alive,p.x,p.y,p.z);
      const diameter=winter?.72+jet*.21:.46+jet*.11;
      attrs.setXYZW(alive,diameter+.046*Math.sin(time*25),1,2,1);alive++;
    }
    for(const pt of particles){
      if(pt.life<=0)continue;
      pt.life-=dt;
      if(pt.life<=0)continue;
      pt.p.addScaledVector(pt.v,dt);
      pt.v.y-=dt*(pt.star?7.8:13.);
      const fade=pt.life/pt.duration;
      centers.setXYZ(alive,pt.p.x,pt.p.y,pt.p.z);
      attrs.setXYZW(alive,pt.size*(.6+.4*fade),Math.min(1,fade*1.65),Number(pt.star),pt.tint);
      alive++;
    }
    centers.needsUpdate=attrs.needsUpdate=true;
    dust.setDrawRange(0,alive);flakes.visible=alive>0;
  }
  return {clear,update};
};
})(window);
