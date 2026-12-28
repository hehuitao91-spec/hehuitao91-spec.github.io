// 弧长和高度都取自雪橇运动使用的轨道。所有跳台共用面板贴图，灯带按行进方向流动。
(function(root){
'use strict';
const T=root.THREE;
function paint(w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  return t;
}
function chevron(c,x,y,w,h,fill){
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(x+w,y+h*.55);c.lineTo(x+w,y+h);
  c.lineTo(x,y+h*.45);
  c.lineTo(x-w,y+h);c.lineTo(x-w,y+h*.55);
  c.closePath();c.fillStyle=fill;c.fill();
}
function runway(c){
  const g=c.createLinearGradient(0,0,0,1024);
  g.addColorStop(0,'#3b1f98');g.addColorStop(.48,'#6940de');g.addColorStop(1,'#16389b');
  c.fillStyle=g;c.fillRect(0,0,1024,1024);
  for(const side of [-1,1]){
    c.save();
    c.translate(512,0);c.scale(side,1);
    // 冰蓝边框和金色跳台肩部。
    c.fillStyle='#272465';c.fillRect(427,0,85,1024);
    c.fillStyle='#65f2ff';c.fillRect(434,0,9,1024);
    c.fillStyle='#ffad27';c.fillRect(460,0,32,1024);
    c.fillStyle='#fff2af';c.fillRect(452,0,8,1024);
    c.fillStyle='#6dddfd';c.fillRect(152,0,4,1024);
    c.fillStyle='#22257655';c.fillRect(161,0,266,1024);
    for(let y=0;y<1024;y+=128){
      c.beginPath();c.moveTo(460,y);c.lineTo(492,y+52);c.lineTo(492,y+116);c.lineTo(460,y+64);
      c.fillStyle='#fff6d4';c.fill();
    }
    c.restore();
  }
  // 三列大箭头，远处仍能看清前进方向。纹理上端为起飞边。
  for(const x of [218,512,806]){
    const center=x===512;
    const w=center?130:109;
    c.save();
    c.shadowBlur=34;c.shadowColor=center?'#ff6b01':'#31dbff';
    for(let j=0;j<3;j++){
      const y=54+j*312;
      chevron(c,x,y+13,w,263,'#222b78');
      chevron(c,x,y,w,263,center?'#ffa622':'#40dbff');
      chevron(c,x,y,w,220,center?'#ffee80':'#adfeff');
      chevron(c,x,y+2,w,156,'#ffffff');
    }
    c.restore();
  }
  c.fillStyle='#ffbc25';c.fillRect(0,0,1024,22);c.fillRect(0,1007,1024,17);
  c.fillStyle='#fffbe3';c.fillRect(0,0,1024,10);c.fillRect(0,1015,1024,9);
}
function beacon(c){
  c.beginPath();c.moveTo(128,4);c.lineTo(248,96);c.lineTo(248,531);c.lineTo(128,628);
  c.lineTo(8,531);c.lineTo(8,96);c.closePath();
  c.fillStyle='#291b6b';c.fill();
  c.lineJoin='round';c.strokeStyle='#ffd568';c.lineWidth=11;c.stroke();
  c.shadowColor='#ffad17';c.shadowBlur=20;
  c.beginPath();
  for(let i=0;i<10;i++){
    const r=i%2?40:86,theta=i*Math.PI/5;
    c.lineTo(128+Math.sin(theta)*r,159-Math.cos(theta)*r);
  }
  c.closePath();c.fillStyle='#ffe861';c.fill();
  c.shadowColor='#91eaff';
  chevron(c,128,248,90,129,'#f4ffff');
  chevron(c,128,393,90,129,'#84faff');
}
// 同一材质只提交一次。四角依次为近左、近右、远左、远右。
function sheet(scene,material,name){
  const pos=[],uv=[],idx=[];
  return {
    quad(a,b,c,d,v0=0,v1=1){
      const j=pos.length/3;
      for(const p of [a,b,c,d])pos.push(p.x,p.y,p.z);
      uv.push(0,v0,1,v0,0,v1,1,v1);
      idx.push(j,j+1,j+2,j+1,j+3,j+2);
    },
    finish(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.setIndex(idx);g.computeVertexNormals();
      const mesh=new T.Mesh(g,material);mesh.name=name;scene.add(mesh);
      return mesh;
    }
  };
}
root.buildSleighJumps=function(scene,track){
  if(!track.ramps.length)return ()=>{};
  const deckMap=paint(1024,1024,runway);
  const deckMaterial=new T.MeshLambertMaterial({map:deckMap,emissiveMap:deckMap,side:T.DoubleSide});
  const deck=sheet(scene,deckMaterial,'jump-decks');
  const skirt=sheet(scene,new T.MeshLambertMaterial({color:0x563cb3,side:T.DoubleSide}),'jump-supports');
  const lights=paint(64,256,c=>{
    c.fillStyle='#382771';c.fillRect(0,0,64,256);
    c.fillStyle='#ffaf28';c.fillRect(0,24,64,208);
    c.fillStyle='#ffffbc';c.fillRect(0,40,64,160);
  });
  lights.wrapT=T.RepeatWrapping;
  const strips=sheet(scene,new T.MeshBasicMaterial({map:lights,side:T.DoubleSide}),'jump-guide-lights');
  const signs=sheet(scene,new T.MeshBasicMaterial({map:paint(256,640,beacon),alphaTest:.43,side:T.DoubleSide}),'jump-flags');
  for(const r of track.ramps){
    const segments=Math.ceil(r.run/.55);
    const point=(i,x,dy=0)=>{
      const d=r.d-r.run*(1-i/segments);
      // 端点使用明确的离地高度，免受跨越起跳线后的分支影响。
      const rise=i===segments?r.height:track.rise(d);
      return track.at(d,x,rise+.018+dy);
    };
    for(let i=0;i<segments;i++){
      const j=i+1,d0=r.d-r.run*(1-i/segments),d1=r.d-r.run*(1-j/segments);
      deck.quad(point(i,-7.7),point(i,7.7),point(j,-7.7),point(j,7.7),i/segments,j/segments);
      for(const side of [-1,1]){
        const x=7.7*side,b=7.49*side;
        skirt.quad(track.at(d0,x,-.015),track.at(d1,x,-.015),point(i,x,.15),point(j,x,.15));
        skirt.quad(point(i,b),point(j,b),point(i,b,.15),point(j,b,.15));
        strips.quad(point(i,b,.15),point(i,x,.15),point(j,b,.15),point(j,x,.15),i*9/segments,j*9/segments);
      }
    }
    skirt.quad(track.at(r.d,-7.7,0),track.at(r.d,7.7,0),point(segments,-7.7),point(segments,7.7));
    for(const side of [-1,1]){
      // 标志立在滑行范围以外，留出雪橇贴着护栏起跳时的空间。
      const x=side*8.33;
      const lip=(dx,y)=>point(segments,x+dx,y);
      skirt.quad(lip(-.114,-r.height),lip(.114,-r.height),lip(-.114,1.1),lip(.114,1.1));
      skirt.quad(lip(-.69*side,-.14),lip(0,-.14),lip(-.69*side,.1),lip(0,.1));
      signs.quad(lip(-.79,.56),lip(.79,.56),lip(-.79,4.51),lip(.79,4.51));
    }
  }
  deck.finish().receiveShadow=true;
  skirt.finish();strips.finish();signs.finish();
  let last;
  return (time,night,reduce)=>{
    if(last!==night){
      deckMaterial.emissive.set(night?0xb1aafa:0x34344d);
      last=night;
    }
    lights.offset.y=reduce?0:-(time*2.15%1);
  };
};
})(window);
