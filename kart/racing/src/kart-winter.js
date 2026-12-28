// 圣诞雪湾。远景只在视口和日夜变化时重绘，雪花单独渲染。
(function (root) {
'use strict';
const T=root.THREE, tau=2*Math.PI;
function seed(start){
  return ()=>((start=Math.imul(start,1664525)+1013904223>>>0)/4294967296);
}
function backdrop(){
  const canvas=document.getElementById('winter');
  let prev='';
  return (w,h,night)=>{
    const key=[w,h,night].join();
    if(key===prev)return;prev=key;
    const r=seed(20251225),dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(4000000/w/h));
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    const c=canvas.getContext('2d');
    c.scale(dpr,dpr);
    const vertical=w/h<1.2,unit=Math.min(h,w),ground=vertical?.705:.888;
    function glow(x,y,size,col){
      const g=c.createRadialGradient(x,y,0,x,y,size);
      g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
      c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
    }
    function dot(x,y,size,col){
      c.fillStyle=col;c.beginPath();c.arc(x,y,size,0,tau);c.fill();
    }
    // 边缘疏落的圆形散景与星光，中间留给标题和小熊。
    for(let i=0;i<(vertical?40:83);i++){
      const x=w*r(),y=h*(.18+r()*.68),t=i%3;
      if(x>w*.078&&x<w*.928&&y>h*.21&&y<h*.735)continue;
      const tone=night?['#ffcb72','#afbcff','#ffd290'][t]:['#ffb04a','#ffffff','#ffffff'][t];
      const s=unit*(.003+.013*r());
      dot(x,y,s,tone+(night?'25':'58'));
      glow(x,y,3*s,tone+(night?'27':'5e'));
    }
    for(let i=0;i<(vertical?27:89);i++){
      const x=w*r(),y=h*(.02+.68*r()),s=(.4+3*r())*(vertical?.75:1);
      if((vertical&&y<h*.28)||y<h*.112||(!vertical&&x>w*.08&&x<w*.396&&y>h*.223))continue;
      if(i%3){
        dot(x,y,s*.43,night?'#ffffffa0':'#ffffff');
      }else{
        glow(x,y,s*5,night?'#ffce7073':'#f5b84a62');
        c.save();c.translate(x,y);c.scale(s,s);
        c.fillStyle=night?'#fff7c4':'#ffffff';
        c.fill(new Path2D('M0-2.4 Q.15-.2 1.9 0 Q.18.2 0 2.5 Q-.15.15-1.9 0 Q-.15-.2 0-2.4'));
        c.restore();
      }
    }
    // 两层雪坡、林带与远处小屋的暖窗。
    for(let l=0;l<3;l++){
      const y=x=>h*(ground-.138+.069*l+.021*Math.sin(l*4+.007*x)+.026*Math.sin(1.1*l+x/w*7.1));
      const col=night?['#55509a','#333878','#181f50'][l]:['#c8d4f6','#d9e4fb','#fbfcff'][l];
      const fill=night?['#504c94','#303674','#141d50'][l]:['#d1dafa','#e4edff','#ffffff'][l];
      for(let x=-10;x<w+50;x+=unit*(.012+r()*.043)){
        const yy=y(x)+unit*.009;
        const edge=Math.pow(Math.abs(x/w-.5)*2,5);
        const s=unit*(.025+.083*r()+(l===1?.19:.085)*edge)*(vertical?1.48:1);
        if(l===2&&x>w*.067&&x<w*.91)continue;
        if(!vertical&&l<2&&x>w*.076&&x<w*.388)continue;
        if(r()<.17&&l===0){
          const u=unit*(.014+r()*.014);
          c.fillStyle=col;
          c.fillRect(x-u,yy-1.3*u,u*2,u*1.4);c.fillRect(x+u*.61,yy-2.05*u,u*.268,u*.83);
          c.beginPath();c.moveTo(x-u*1.28,yy-u*1.22);c.lineTo(x,yy-u*2.49);c.lineTo(x+u*1.28,yy-u*1.22);c.fill();
          for(const i of [-1,1]){
            glow(x+u*i*.51,yy-u*.91,u*.65,'#ffb45070');
            c.fillStyle='#ffe69c';c.fillRect(x+u*(i*.51-.16),yy-u*1.07,u*.32,u*.38);
          }
        }else{
          c.fillStyle=col;c.beginPath();c.moveTo(x,yy-s);
          const w=.31*s;
          const row=[[.66,.43],[.29,.37],[.89,.74],[.51,.68],[1,1.04]];
          for(const [a,b] of row)c.lineTo(x+a*w,yy-s+b*s);
          for(const [a,b] of row.reverse())c.lineTo(x-a*w,yy-s+b*s);
          c.closePath();c.fill();
        }
      }
      c.fillStyle=fill;c.beginPath();c.moveTo(0,h);
      for(let x=0;x<w+5;x+=4)c.lineTo(x,y(x));
      c.lineTo(w,h);c.fill();
    }
  };
}
// 软边光斑，集中用一张纹理绘制。
function disc(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32);
  for(const [v,col] of [[0,'#fff'],[.155,'#ffffed'],[.22,'#ffedb0be'],[.36,'#ffa54450'],[1,'#ffad4500']])g.addColorStop(v,col);
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}
function lights(parent,pts,scale=1){
  const geo=new T.BufferGeometry(),p=[],r=[];
  pts.forEach(([x,y,z,size])=>{p.push(x,y,z);r.push(size)});
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('radius',new T.Float32BufferAttribute(r,1));
  const lamp=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{map:{value:disc()},t:{value:0},screen:{value:0},strength:{value:1}},
    vertexShader:`uniform float t,screen,strength;attribute float radius;varying float power;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        power=strength*(.86+.14*sin(t*3.7+position.x*17.+position.y*7.))*(1.-smoothstep(46.,116.,-p.z));
        gl_Position=projectionMatrix*p;
        gl_PointSize=radius*screen*projectionMatrix[1][1]/(-p.z);
      }`,
    fragmentShader:`uniform sampler2D map;varying float power;
      void main(){gl_FragColor=texture2D(map,gl_PointCoord)*power;}`
  }));
  parent.add(lamp);
  const u=lamp.material.uniforms;
  return (t,night,height)=>{
    u.screen.value=height*5.;u.t.value=t;u.strength.value=scale*(night?1.12:.44);
  };
}
// 车库雪花按屏幕比例投射，赛道雪花定位在车手附近的世界坐标中，过弯时仍自然飘落。
function flakes(scene,racing,mobile=false){
  const rand=seed(racing?129:87),n=racing?(mobile?1200:2400):159;
  const p=[],extra=[];
  for(let i=0;i<n;i++){
    p.push(rand(),rand(),rand());extra.push(rand(),rand());
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('shape',new T.Float32BufferAttribute(extra,2));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:racing,
    uniforms:{t:{value:0},density:{value:1},h:{value:700}},
    vertexShader:`attribute vec2 shape;uniform float t,density,h,night;varying vec2 opacity;
      void main(){
        float a=shape.x,s=shape.y;
        `+(racing?`
        vec3 box=vec3(66.,16.,66.);
        vec3 wind=vec3(.55*t+1.1*sin(t*.67+position.y*37.),-t*(.8+.7*s),.14*t);
        vec3 point=(fract(position+(wind-cameraPosition)/box)-.5)*box;
        vec4 mv=viewMatrix*vec4(cameraPosition+point,1.);
        gl_Position=projectionMatrix*mv;
        float z=-mv.z;
        gl_PointSize=clamp((.016+.024*a)*h/max(z,.1),1.8,10.*density);
        opacity=vec2(smoothstep(1.3,5.,z)*(1.-smoothstep(24.,40.,z))*(.52+.27*s),.12+.2*a);
        `:`
        vec2 pos=vec2(fract(position.x+.014*sin(t*.65+22.*position.z)+t*.006),fract(position.y-t*(.023+.042*a)));
        gl_Position=vec4(pos*2.-1.,0.,1.);
        gl_PointSize=(1.4+6.2*s*s)*density;
        opacity=vec2((.36+.52*a)*smoothstep(0.,.13,pos.y)*(1.-smoothstep(.89,1.,pos.y)),.1+.34*s*s);
        `)+`
      }`,
    fragmentShader:`varying vec2 opacity;
    void main(){float d=length(gl_PointCoord-.5);
      gl_FragColor=vec4(.99,.99,1.,(1.-smoothstep(.49-opacity.y,.51,d))*opacity.x);}`
  });
  const snow=new T.Points(geo,mat);snow.frustumCulled=false;
  snow.renderOrder=12;scene.add(snow);
  return (t,reduce,ratio,w,h)=>{
    snow.visible=!(racing&&reduce);
    const u=mat.uniforms;u.t.value=reduce?0:t;u.h.value=ratio*h;
    u.density.value=ratio*Math.max(.63,Math.min(1.14,Math.min(w,h)/745));
    if(!racing)geo.setDrawRange(0,Math.min(n,Math.max(68,Math.floor(w*h/6400))));
  };
}
root.TingyeWinter={flakes,lights,backdrop};
})(window);
