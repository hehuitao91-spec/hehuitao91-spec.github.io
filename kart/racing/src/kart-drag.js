/* 首页大厅拖动旋转的纯逻辑：左右转车身（可整圈），上下轻微俯仰限幅，
   松手惯性衰减后缓慢回正到最近的正前方。减少晃动时无惯性、不自动回正。 */
(function(root){
'use strict';
const TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const PITCH_LIMIT=.32;
function create(){
  const d={yaw:0,pitch:0,vyaw:0,vpitch:0,dragging:false,sinceRelease:99,
    start(){d.dragging=true;d.vyaw=0;d.vpitch=0;d.sinceRelease=0},
    move(dx,dy,dtMs){
      if(!d.dragging)return;
      const dyaw=dx*.008,dpitch=dy*.003;
      d.yaw+=dyaw;
      d.pitch=clamp(d.pitch+dpitch,-PITCH_LIMIT,PITCH_LIMIT);
      const dt=Math.max(8,dtMs||16)/1000;
      // 速度取最近手势的指数平均，松手惯性才跟手。
      d.vyaw=d.vyaw*.55+(dyaw/dt)*.45;
      d.vpitch=d.vpitch*.55+(dpitch/dt)*.45;
    },
    end(reduce){
      d.dragging=false;d.sinceRelease=0;
      if(reduce){d.vyaw=0;d.vpitch=0;return}
      d.vyaw=clamp(d.vyaw,-6,6);d.vpitch=clamp(d.vpitch,-2,2);
    },
    tick(dt,reduce){
      if(d.dragging||!(dt>0))return;
      d.sinceRelease+=dt;
      if(reduce)return; // 手动拖到哪停在哪，不自动回正
      if(Math.abs(d.vyaw)>.12||Math.abs(d.vpitch)>.05){
        d.yaw+=d.vyaw*dt;
        d.pitch=clamp(d.pitch+d.vpitch*dt,-PITCH_LIMIT,PITCH_LIMIT);
        if(d.pitch<=-PITCH_LIMIT||d.pitch>=PITCH_LIMIT)d.vpitch=0;
        const decay=Math.exp(-2.4*dt);d.vyaw*=decay;d.vpitch*=decay;
        return;
      }
      d.vyaw=0;d.vpitch=0;
      if(d.sinceRelease<.7)return; // 先停一会儿再慢慢回正
      const target=Math.round(d.yaw/TAU)*TAU;
      const k=1-Math.exp(-1.7*dt);
      d.yaw+=(target-d.yaw)*k;
      d.pitch+=(0-d.pitch)*k;
      if(Math.abs(target-d.yaw)<.001)d.yaw=target;
      if(Math.abs(d.pitch)<.001)d.pitch=0;
    },
    reset(){d.yaw=0;d.pitch=0;d.vyaw=0;d.vpitch=0;d.dragging=false;d.sinceRelease=99}
  };
  return d;
}
const api={create,PITCH_LIMIT};
root.KartDrag=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
