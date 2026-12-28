/* 圣诞雪湾。全局坐标以米计，路面坐标为里程 d、横向偏移 x。 */
(function(root) {
'use strict';
const T=root.THREE, V=T.Vector3, R=root.Run;
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
const mix=(n,t,k)=>n+(t-n)*k;
// 六个主题各一条独立赛道形状。控制点为 [x,高程y,z]，xz 按 scale 放大，
// 非圣诞赛道自动缩放至与圣诞雪湾相同的单圈长度，单圈时长大致相当。
// 调弯急缓改对应主题的控制点；ramps 为 [里程,助跑,高度]，落在缓弯段。
function gridTrack(corners,inset=40){
  // 小镇街道：直角弯用切角三点圆滑，半径约 19 米，长直道细分防外鼓。
  const pts=[];
  for(let i=0;i<corners.length;i++){
    const [x,y,z]=corners[i],prev=corners[(i+corners.length-1)%corners.length],next=corners[(i+1)%corners.length];
    const d1=Math.hypot(x-prev[0],z-prev[2]),d2=Math.hypot(next[0]-x,next[2]-z);
    const i1=Math.min(inset,d1*.42),i2=Math.min(inset,d2*.42);
    const a=[x+(prev[0]-x)/d1*i1,y,z+(prev[2]-z)/d1*i1];
    const b=[x+(next[0]-x)/d2*i2,y,z+(next[2]-z)/d2*i2];
    pts.push(a,[(a[0]+b[0])/2+(x-(a[0]+b[0])/2)*.38,y,(a[2]+b[2])/2+(z-(a[2]+b[2])/2)*.38],b);
    const remain=d2-i2-inset;
    if(remain>70){const n=Math.floor(remain/60);
      for(let j=1;j<=n;j++){const f=(i2+remain*j/(n+1))/d2;pts.push([x+(next[0]-x)*f,y,z+(next[2]-z)*f]);}}
  }
  return pts;
}
const TRACKS={
  // 晴空海岸：海边大弯道，东侧高架桥段（高程 9 米，桥墩在 kart-scene）。
  normal:{points:[[0,0,0],[0,0,-62],[16,0,-116],[44,1,-148],[92,2,-182],[150,2,-172],[198,3,-192],[252,5,-156],[288,8,-98],[296,9,-28],[282,9,38],[240,6,80],[196,3,72],[160,2,92],[118,2,76],[88,2,98],[48,1,76],[18,0,38]],
    ramps:[[180,15,3.05],[560,16,3.6],[940,17,4.1],[1320,15,3.46],[1700,17,4.32]]},
  // 圣诞雪湾：原赛道不变，雪地起伏坡+冰面弯，雪橇保留。
  christmas:{fixedScale:1.43,points:[[0,0,0],[0,0,-42],[12,.3,-80],[65,2,-113],[96,3,-164],[85,4,-202],[45,5,-234],[43,6,-279],[91,7,-314],[161,6,-307],[220,3,-260],[224,1,-197],[195,0,-140],[210,0,-90],[279,1,-48],[303,2,2],[276,3,56],[213,3,80],[165,3,55],[130,4,17],[82,3,13],[54,1,52],[9,0,48]],
    ramps:[[74,15,3.05],[455,16,3.75],[750,17,4.1],[1118,15,3.46],[1488,17,4.32]]},
  // 樱花小镇：街道直角弯，近乎平地。
  sakura:{points:gridTrack([[0,0,0],[0,0,-150],[110,0,-150],[110,1,-50],[230,1,-50],[230,2,-190],[320,2,-190],[320,1,40],[210,1,40],[210,0,105],[90,0,105],[90,0,0]]),
    ramps:[[150,15,3.05],[560,16,3.6],[880,17,4.1],[1240,15,3.46],[1630,17,4.32]]},
  // 沙漠绿洲：沙丘上下坡（高程 2–13 米起伏），南侧绕绿洲凹口。
  desert:{points:[[0,2,0],[-20,6,-58],[2,11,-112],[-16,13,-164],[30,8,-212],[22,11,-262],[78,6,-292],[140,10,-282],[196,5,-300],[248,11,-270],[274,6,-220],[252,2,-184],[284,5,-136],[306,10,-82],[276,6,-30],[222,2,10],[170,6,-6],[130,9,30],[76,5,54],[30,2,40]],
    ramps:[[230,15,3.05],[610,16,3.6],[1010,17,4.1],[1390,15,3.46],[1730,17,4.32]]},
  // 星空夜市：西侧连续 S 弯，东侧发卡弯。
  night:{points:[[10,0,16],[8,0,-34],[16,0,-84],[-8,0,-132],[18,1,-182],[-4,1,-232],[24,2,-280],[6,2,-324],[62,3,-350],[138,3,-342],[192,2,-296],[164,2,-248],[212,1,-204],[180,1,-156],[228,0,-112],[272,0,-146],[322,0,-120],[330,0,-62],[296,0,-6],[248,0,24],[190,0,30],[140,0,52],[84,0,44],[52,0,62],[24,0,48]],
    ramps:[[180,15,3.05],[560,16,3.6],[1080,17,4.1],[1400,15,3.46],[1710,17,4.32]]},
  // 秋日枫林：盘山弯，连续同向弯爬升至 16 米再下降。
  maple:{points:[[22,0,66],[10,0,8],[8,2,-52],[24,5,-100],[70,8,-120],[122,11,-106],[142,14,-56],[108,16,-10],[132,15,38],[188,13,52],[238,10,24],[250,7,-32],[222,5,-84],[258,3,-132],[308,1,-156],[324,0,-216],[288,0,-270],[218,1,-304],[146,2,-300],[96,3,-262],[110,4,-210],[52,5,-166],[-6,3,-124],[-40,1,-72],[-58,0,-24],[-52,0,44],[-16,0,78]],
    ramps:[[150,15,3.05],[750,16,3.6],[1130,17,4.1],[1510,15,3.46],[1730,17,4.32]]}
};
const LAP_LENGTH=1868;
function road(theme='christmas'){
  const def=TRACKS[theme]||TRACKS.christmas;
  const points=def.points;
  let scale=def.fixedScale||1.43;
  const build=s=>{const c=new T.CatmullRomCurve3(points.map(([x,y,z])=>new V(x*s,y,z*s)),true);
    c.arcLengthDivisions=4000;return c};
  let curve=build(scale);
  if(!def.fixedScale){scale*=LAP_LENGTH/curve.getLength();curve=build(scale);}
  curve.arcLengthDivisions=4000;
  const length=curve.getLength(),N=Math.ceil(length*2),step=length/N;
  const a=curve.getSpacedPoints(N);
  const frames=a.slice(0,N).map((p,i)=>{
    const v=a[(i+1)%N].clone().sub(a[(i+N-1)%N]).normalize();
    return {p,yaw:Math.atan2(v.x,-v.z),slope:Math.asin(v.y)};
  });
  const wrap=n=>(n%N+N)%N;
  const diff=x=>Math.atan2(Math.sin(x),Math.cos(x));
  function at(d,x=0,h=0){
    let n=wrap(d/step),i=Math.floor(n),f=n-i,l=frames[i],r=frames[(i+1)%N];
    const yaw=l.yaw+diff(r.yaw-l.yaw)*f;
    return {x:mix(l.p.x,r.p.x,f)+Math.cos(yaw)*x,y:mix(l.p.y,r.p.y,f)+h,z:mix(l.p.z,r.p.z,f)+Math.sin(yaw)*x,yaw,slope:mix(l.slope,r.slope,f)};
  }
  function turn(d){
    const i=Math.round(d/step);
    return diff(frames[wrap(i+10)].yaw-frames[wrap(i-10)].yaw)/(20*step);
  }
  // 起跳点沿线路的弧长固定，弯道和坡高用于物理、镜头和路面网格。
  const ramps=def.ramps.map(([d,run,height],id)=>({id,d,run,height}));
  const rampAt=d=>{const m=(d%length+length)%length;return ramps.find(r=>m>=r.d-r.run&&m<=r.d)};
  const rise=d=>{
    const r=rampAt(d);
    if(!r)return 0;
    const f=((d%length+length)%length-r.d+r.run)/r.run;
    return r.height*f*f*(1.62-.62*f);
  };
  return {at,length,turn,width:7.6,finish:length+14,scale,ramps,rise,rampAt,
    theme:TRACKS[theme]?theme:'christmas',points};
}
// 多圈比赛：赛道画面仍是一圈，终点和起跳点按圈数展开。
function lapped(road,laps){
  if(laps<=1)return road;
  const ramps=Array.from({length:laps},(_,n)=>road.ramps.map(r=>({...r,d:r.d+n*road.length}))).flat();
  return {...road,ramps,finish:road.length*laps+14};
}
const shuffle=list=>{
  let a=[...list];for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[k],a[i]]=[a[i],a[k]]}return a;
};
const zhCore=z=>String(z||'').replace(/[（(].*?[)）]/g,'').split(/[；;，,、/]/)[0].replace(/[的地得]$/,'').trim();
const zhClash=(a,b)=>{const x=zhCore(a),y=zhCore(b);return x===y||(Math.min(x.length,y.length)>=2&&(x.includes(y)||y.includes(x)))};
function questions(words,pool,mode,art){
  return words.map((w,i)=>{
    const kind=mode==='mix'?['pic','cn','en'][i%3]:mode;
    const distinct=new Set([w.en.toLowerCase()]),meanings=new Set([w.zh]);
    const avoid=new Set((w.avoid||[]).map(x=>x.toLowerCase()));
    const others=[];
    for(const c of shuffle(pool)){
      if(distinct.has(c.en.toLowerCase())||meanings.has(c.zh))continue;
      if(avoid.has(c.en.toLowerCase())||(c.avoid||[]).some(x=>x.toLowerCase()===w.en.toLowerCase()))continue;
      if(zhClash(w.zh,c.zh)||others.some(o=>zhClash(o.zh,c.zh)))continue;
      distinct.add(c.en.toLowerCase());meanings.add(c.zh);others.push(c);
      if(others.length===3)break;
    }
    const options=shuffle([w,...others]);
    return {word:w,prompt:w.en,kind:kind==='pic'&&!options.every(o=>art(o.en))?'cn':kind,options,
      correctIndex:options.indexOf(w),explanation:w.example};
  });
}
// 为所有题量留出起跳前的准备时间与落地后的操控距离。
// 在原有知识门里程附近寻找一组互不挤占的平地位置。
// 出题段（出题点到门共 approach 米）优先缓弯/缓坡，门牌不被弯道遮挡：
// 曲率/坡度超限部分计入排门代价，急弯段只在实在排不下时才用。
const gateTurnLimit=.02;
function spaceGates(track,level){
  const {finish,ramps}=track,step=2,minGap=90;
  const penalty=d=>{
    let excess=0,peak=0,n=0;
    for(let x=d-approach;x<=d;x+=4){
      const e=Math.max(0,Math.abs(track.turn(x))-gateTurnLimit)
        +Math.max(0,Math.abs(track.at(x).slope)-.085)*.5;
      excess+=e;peak=Math.max(peak,e);n++;
    }
    return (peak*2+excess/n)*6e6;
  };
  const allowed=[],pens=[];
  for(let d=150;d<finish-78;d+=step){
    if(ramps.every(r=>d<r.d-r.run-28||d>r.d+95)){allowed.push(d);pens.push(penalty(d));}
  }
  const choices=[],factor=finish/level.finishZ;
  let prev=[];
  for(const gate of level.gates){
    const target=gate.z*factor,links=[],row=[];
    let best=Infinity,back=-1,k=0;
    for(let i=0;i<allowed.length;i++){
      const d=allowed[i];
      while(k<allowed.length&&allowed[k]<=d-minGap){
        if(prev[k]<best){best=prev[k];back=k}
        k++;
      }
      row.push((prev.length?best:0)+(d-target)**2+pens[i]);
      links.push(back);
    }
    choices.push(links);prev=row;
  }
  let j=prev.indexOf(Math.min(...prev));
  if(!Number.isFinite(prev[j]))throw new Error('赛道空间不足，请减少每圈词量');
  for(let i=level.gates.length-1;i>=0;i--){
    level.gates[i].z=allowed[j];
    j=choices[i][j];
  }
  level.finishZ=finish;
}
const flightState=()=>({air:false,lift:0,tilt:0,land:0,vy:0,flightTime:0,hang:0,launch:0,
  stunt:0,twist:0,jumps:0,longest:0,tricks:0,held:false,boost:0,jet:0});
const gravity=24;
const takeoff=(r,v)=>10.5+(r.height-3)*1.35+clamp((v-38)*.118,0,3.74);
const cruise=s=>s.hard?34:30;
// 车道门答题：四道门横跨赛道，题目提前 approach 米出现，开进哪道算选哪道，不停车。
const laneCenters=[-4.8,-1.6,1.6,4.8],approach=130;
// 对手按玩家的答题正确率决定追多紧：每项是[全错时对手落后玩家的米数, 正确率从 0 到 1 增加的米数]。
// 负数表示对手要跑在前面。全对时三个对手都在身后，全错时都在前面。
const chaseLine=[[-60,100],[-35,95],[-10,95]];
const laneOf=x=>clamp(Math.floor((x+6.4)/3.2),0,3);
function start(road,qs,hard=false,laps=1){
  const track=lapped(road,laps);
  const pack=R.Stages.prepare({id:'kart',questions:qs},{stage:hard?5:2,goal:0,seconds:0});
  const level=R.Stages.course(pack);
  spaceGates(track,level);
  for(const gate of level.gates)gate.laneOptions=shuffle([0,1,2,3]);
  const race=R.start(level);
  const ai=[{x:-3.8,d:5},{x:2.7,d:8.8},{x:4,d:-1.5}].map((a,i)=>({...a,...flightState(),
    speed:0,home:a.x,stun:0,vx:0,swerve:0,id:i,wait:[1.23,4.68,2.98][i],bursts:0,lane:a.x,plan:0}));
  const items=[];
  const put=(type,d,x,h=0)=>items.push({type,d,x,h,active:true});
  const clear=d=>track.ramps.every(r=>d<r.d-r.run-10||d>r.d+117);
  put('pad',27,0);
  for(let j=0;j<4;j++)put('coin',34+j*5.5,0);
  for(let i=0;i<Math.floor((track.finish-190)/43);i++){
    const d=181+i*43,lane=[0,4.1,-3.5,.8,-4,3][i%6];
    if(i%4===1){
      if(clear(d+4))put('pad',d+4,lane);
    }else for(let j=0;j<4;j++){
      const at=d+j*5;
      if(clear(at))put('coin',at,lane+Math.sin(j*.55+i)*.85);
    }
    if(i%3!==0&&i>0&&clear(d+24)&&level.gates.every(g=>Math.abs(g.z-d-24)>16)){
      if(d+24>track.finish-56)continue;
      const side=[1,-1,1,0,-1][i%5];
      put('cone',d+24,side*4.1);
      if(i%2===0&&side)put('cone',d+24,side*2.7);
    }
  }
  put('pad',track.finish-47,-.6);
  for(let i=items.length-1;i>=0;i--)if(items[i].type==='cone'&&level.gates.some(g=>items[i].d<g.z+6&&items[i].d>g.z-approach-10))items.splice(i,1);
  for(const r of track.ramps){
    const x=[0,-2.2,2.3,-1.7,1.8][r.id],v=49;
    for(let j=0;j<6;j++){
      const dist=9+j*7.65,t=dist/v;
      put('coin',r.d+dist,x,r.height+takeoff(r,v)*t-.5*gravity*t*t);
    }
  }
  return Object.assign(race,flightState(),{track,hard,ai,items,d:0,x:0,speed:0,vx:0,steer:0,drift:0,charge:0,spin:0,hit:0,kick:0,
    safe:0,shake:0,nitro:65,rank:3,laps,time:0,coins:0,collisions:0,events:[],elapsedMs:0,peak:0,manual:0,passes:0,promptGate:-1,promptTime:0,acted:false,rush:-1});
}
function pulse(s,type,val){s.events.push({type,val})}
function turbo(s,duration,source,jet=0){
  s.boost=Math.max(s.boost,duration);
  s.jet=Math.max(s.jet,jet);
  s.safe=Math.max(s.safe,jet?.65:.42);
  // 喷气瞬间给出速度增量，剩余的速度通过平滑加速补足。
  const min=cruise(s)+(jet?26:12);
  s.speed=Math.max(s.speed,min);
  pulse(s,'turbo',source);
}
const jetDuration=1.91;
function nitro(s){
  if(s.phase!=='running'||s.nitro<100||s.hit||s.jet>.25||s.promptGate===s.gate)return false;
  s.nitro=0;s.manual++;
  turbo(s,Math.min(4.4,Math.max(2.52,s.boost+.95)),'manual',jetDuration);
  return true;
}
function impact(s,side,type,power=1){
  if(s.safe>0||s.air)return;
  const spin=type==='cone';
  s.boost=s.jet=s.drift=s.charge=0;
  s.speed*=spin?.55:type==='kart'?.82:clamp(.85-power*.23,.52,.86);
  s.vx=-side*(spin?4.4:type==='kart'?8:6+Math.min(7,power*5));
  s.hit=spin?.58:.36;s.safe=spin?1.12:.74;s.steer=0;
  s.shake=.235;s.kick=side;s.spin=spin?side:0;s.collisions++;
  pulse(s,'hit',{side,type,power});
}
// 玩家和对手共用起跳逻辑。离地后按抛物线运动，着地点随出坡速度而变。
function flight(s,a,old,dt,trick){
  const player=a===s,t=s.track;
  a.land=Math.max(0,a.land-dt);
  if(!a.air){
    const ramp=t.ramps.find(r=>old<r.d&&a.d>=r.d);
    if(!ramp){
      const r=t.rampAt(a.d);
      a.lift=t.rise(a.d);
      a.tilt=r?Math.atan((a.lift-t.rise(Math.max(a.d-a.d%t.length+r.d-r.run,a.d-.25)))*4):0;
      if(r){
        const min=player?43:44;
        a.speed=Math.max(a.speed,mix(24,min,(a.d%t.length-r.d+r.run)/r.run));
      }
      return;
    }
    a.speed=Math.max(a.speed,player?43:44);
    a.air=true;a.launch=ramp.d;a.jumps++;
    a.lift=ramp.height;a.vy=takeoff(ramp,a.speed);
    a.tilt=Math.atan(a.vy/a.speed);
    a.hang=(a.vy+Math.sqrt(a.vy*a.vy+2*gravity*ramp.height))/gravity;
    a.flightTime=0;a.stunt=0;a.twist=0;
    dt*=clamp((a.d-ramp.d)/(a.d-old),0,1);
    if(player){
      s.vx*=.67;s.hit=s.spin=s.charge=s.drift=0;
      pulse(s,'launch',ramp.id);
    }
  }
  a.flightTime+=dt;
  a.lift+=a.vy*dt-gravity*dt*dt/2;
  a.vy-=gravity*dt;
  const remaining=a.hang-a.flightTime;
  a.tilt=Math.atan(a.vy/Math.max(35,a.speed))*clamp(remaining/.22,0,1);
  if(player&&trick&&!a.stunt&&remaining>.32){
    a.stunt=Math.max(.001,a.flightTime);a.twistTime=Math.min(.71,remaining-.04);
    pulse(s,'trick');
  }
  if(a.stunt){
    const f=clamp((a.flightTime-a.stunt)/a.twistTime,0,1);
    a.twist=f*f*(3-2*f);
  }
  if(remaining>0)return;
  a.air=false;a.land=.36;a.lift=a.vy=a.tilt=a.twist=0;
  const dist=a.d-a.launch;
  a.longest=Math.max(dist,a.longest);
  if(player){
    s.lastJump=dist;s.lastTrick=!!a.stunt;
    s.nitro=Math.min(100,s.nitro+(a.stunt?26:12));
    s.safe=Math.max(.28,s.safe);
    if(a.stunt){s.tricks++;turbo(s,1.38,'trick',.84)}
    pulse(s,'land',{dist,stunt:!!a.stunt});
  }else if(s.hard&&a.id===1){
    a.boost=Math.max(a.boost,1.38);
    a.jet=Math.max(a.jet,.84);
  }
  a.stunt=0;
}
// 选手分别偏好内弯、加速带、跟车超越。提速前先选线，避开前方占用的道。
function planLane(s,a){
  const turn=s.track.turn(a.d+22),i=a.id;
  const aim=clamp(turn*(i===0?257:143)+.31*a.home+Math.sin(a.d*.021+2*i)*1.45,-4.96,4.96);
  let best=Infinity;
  for(const x of [-5,-2.5,0,2.5,5]){
    let cost=.49*Math.abs(x-aim)+.26*Math.abs(x-a.x);
    for(const b of [s,...s.ai]){
      if(b===a||b.finished)continue;
      const d=b.d-a.d;
      if(d< -3||d>29)continue;
      const lateral=Math.abs(x-b.x-clamp(b.vx*.22,-1.2,1.2));
      if(lateral<2.47)cost+=(2.47-lateral)*(d<11?5.6:2.8);
    }
    for(const o of s.items){
      if(o.d<a.d+3||o.d>a.d+34||!o.active||Math.abs(o.x-x)>1.57)continue;
      if(o.type==='cone')cost+=7;
      else if(o.type==='pad')cost-=i===1?5:2.9;
    }
    if(cost<best){best=cost;a.lane=x}
  }
}
function rival(s,a,dt,edge){
  const i=a.id,old=a.d;
  if(a.finished){
    a.d=Math.min(s.track.finish+35,a.d+dt*a.speed);
    return;
  }
  for(const k of ['stun','boost','jet','wait','plan'])a[k]=Math.max(0,a[k]-dt);
  a.swerve*=Math.exp(-dt*5);
  if(!a.plan&&!a.air){planLane(s,a);a.plan=.158+.027*i}
  const gap=s.d-a.d;
  if(!a.wait&&!a.stun&&!a.air&&gap> -39){
    a.bursts++;
    a.boost=(s.hard?1.72:1.46)+.14*i;
    if(gap>19)a.jet=Math.min(1.32,a.boost);
    a.wait=(s.hard?4.86:5.43)+.65*Math.cos(a.bursts*2.3+i)-clamp(gap*.012,-.26,.86);
  }
  const bend=Math.min(1,Math.abs(s.track.turn(a.d+12))*47);
  // 还没答题时按七成正确率对待，开局不会被甩开。
  const acc=s.attempts.length?s.correct/s.attempts.length:.7;
  const [behind,span]=chaseLine[i];
  const error=s.d-(behind+span*acc-(s.hard?10:0))-a.d;
  const pacing=clamp(error*(s.hard?.5:.42),-18,s.hard?24:21);
  const rhythm=clamp((s.level.gates.length-8)*.63,-2.65,2.52);
  const base=cruise(s)+rhythm+(s.hard?5.16:2.73)+[1.47,.17,-1.46][i];
  // 近距离跟随可借尾流，随后切出超越，领跑时不再享受这部分增益。
  const slip=gap>2&&gap<27&&Math.abs(s.x-a.x)<3.3?3.2:0;
  const aim=base+slip+pacing+(a.jet?24:a.boost?19.1:0)-bend*(i===0?1.36:2.64);
  let take=Math.min(s.hard?72:68,a.air?Math.max(43,aim):a.stun?16:aim);
  if(s.promptGate===s.gate&&!a.air&&!s.air)take=Math.min(take,s.rush>=0?32:21);
  a.speed=mix(a.speed,take,1-Math.exp(-dt*(a.air?1:a.boost?6:2.9)));
  a.d+=a.speed*dt;
  if(a.d>=s.track.finish){
    a.finished=true;
    a.finishedAt=s.time-(a.d-s.track.finish)/a.speed;
    return;
  }
  if(!a.air){
    for(const o of s.items){
      if(o.type==='pad'&&old<o.d&&a.d>=o.d&&Math.abs(o.x-a.x)<2)a.boost=Math.max(a.boost,1.28);
    }
  }
  if(!a.stun){
    const vx=clamp((a.lane-a.x)*2.9,-10.2,10.2);
    a.vx=mix(a.vx,a.air?vx*.34:vx,1-Math.exp(-dt*(a.air?2.5:7)));
  }else a.vx*=Math.exp(-dt*3.5);
  a.x=clamp(a.x+a.vx*dt,-edge,edge);
  flight(s,a,old,dt,false);
  if(a.air||s.air||a.stun||s.safe||Math.abs(a.d-s.d)>=2.74||Math.abs(a.x-s.x)>=1.75+.22*Math.abs(s.drift))return;
  const side=Math.sign(a.x-s.x)||1;
  a.stun=.34;a.swerve=side*.58;a.vx=side*11;
  const separation=Math.max(0,1.99-Math.abs(a.x-s.x));
  const ax=a.x;a.x=clamp(a.x+side*separation*.67,-edge,edge);
  s.x=clamp(s.x-side*(separation-Math.abs(a.x-ax)),-edge,edge);
  if(s.boost){a.speed*=.73;s.safe=.35;s.shake=.12;pulse(s,'pass',{side})}
  else{a.speed*=.88;impact(s,side,'kart')}
}
function tick(s,dt,input){
  if(s.phase!=='running')return;
  const nextGate=s.level.gates[s.gate],gateDist=nextGate?nextGate.z-s.d:Infinity;
  if(nextGate&&s.promptGate!==s.gate&&gateDist<=approach&&gateDist>0){
    // 正确答案位置完全随机；整个出题过程没有转向也没有确认，才算没作答。
    s.acted=false;s.rush=-1;s.promptGate=s.gate;s.promptTime=s.time;pulse(s,'prompt',s.gate);
  }
  const prompting=s.promptGate===s.gate;
  const {track}=s,edge=track.width-1.04-Math.abs(s.drift)*.22;
  s.time+=dt;s.elapsedMs=s.time*1000;
  for(const key of ['boost','jet','safe','hit','shake'])s[key]=Math.max(0,s[key]-dt);
  const trick=(input.drift&&!s.held)||input.trick;
  s.held=!!input.drift;
  // 出题后可按 ↑ / W /「冲门」锁定当前车道加速过门。开头半秒多不受理，防止误触。
  if(prompting){
    if(Math.abs(input.steer)>.2)s.acted=true;
    if(s.rush<0&&s.time-s.promptTime>.6&&(input.go||(trick&&!s.air))){s.rush=laneOf(s.x);s.acted=true;pulse(s,'rush')}
  }
  const rushing=prompting&&s.rush>=0;
  s.steer=mix(s.steer,rushing?0:input.steer,1-Math.exp(-dt*12));
  const turn=track.turn(s.d+3);
  const drift=!prompting&&!s.air&&input.drift&&Math.abs(s.steer)>.23&&s.speed>11&&!s.hit;
  if(drift){
    s.charge+=dt;
    s.nitro=Math.min(100,s.nitro+dt*35);
    s.drift=mix(s.drift,s.steer,1-Math.exp(-dt*6));
  }else{
    if(s.charge>.39&&!s.hit){turbo(s,Math.min(1.21,.41+s.charge*.48),'drift');pulse(s,'drift')}
    s.charge=0;s.drift*=Math.exp(-dt*7);
  }
  const max=cruise(s)+(s.jet?38:s.boost?24:0)-(drift?1:0);
  let target=s.air?Math.max(43,max):input.brake?12:s.hit?16:max;
  // 接近车道门时自动收油，给足读题转向时间；刹车还能再放慢。
  if(rushing&&!s.air)target=Math.max(target,s.hit?16:42);
  else if(prompting&&!s.air)target=Math.min(target,gateDist>75?24:gateDist>40?20:17.5);
  s.speed=mix(s.speed,target,1-Math.exp(-dt*(s.air?1.35:rushing?5:input.brake?3:prompting&&target<s.speed?3.6:s.boost?8.8:2.26)));
  const push=clamp(turn*s.speed*s.speed*(s.hard?.123:.087),-5.1,5.1);
  const slide=s.air?.6:drift?.63:1;
  const lateral=(s.steer*(s.hard?13.2:12.2)*slide-push*(s.air?0:drift?.27:s.boost?.68:1))*Math.min(1,s.speed/12);
  if(!s.hit)s.vx=mix(s.vx,lateral,1-Math.exp(-dt*(s.air?3.6:drift?6.5:11)));
  else s.vx*=Math.exp(-dt*3.5);
  // 出题时不转向就稳在当前车道中心，弯道不会把车甩进正确答案蒙对。
  if(prompting&&(rushing||Math.abs(input.steer)<.08)&&!s.hit&&!s.air){
    const center=laneCenters[rushing?s.rush:clamp(Math.round((s.x+4.8)/3.2),0,3)];
    s.vx=mix(s.vx,clamp((center-s.x)*2.4,-4.2,4.2),1-Math.exp(-dt*6));
  }
  s.x+=s.vx*dt;
  if(Math.abs(s.x)>edge){
    const side=Math.sign(s.x);
    s.x=edge*side;
    if(!s.safe&&!s.air&&!track.rampAt(s.d))impact(s,side,'wall',Math.abs(s.vx)/10);
    else if(side*s.vx>0)s.vx*=-.48;
  }
  const old=s.d;
  s.d+=s.speed*dt/(s.air?1:clamp(1-turn*s.x,.89,1.15));
  flight(s,s,old,dt,trick);
  s.peak=Math.max(s.peak,s.speed);
  for(const o of s.items){
    if(!o.active||Math.abs(o.d-s.d)>(o.type==='pad'?2:o.type==='cone'?1.55:1.26)||Math.abs(o.x-s.x)>(o.type==='pad'?2.1:1.27))continue;
    if(s.air?(!o.h||Math.abs(o.h-s.lift)>2.13):o.h>0)continue;
    o.active=false;
    if(o.type==='coin'){s.coins++;s.nitro=Math.min(100,s.nitro+9);pulse(s,'coin',o)}
    if(o.type==='pad')turbo(s,1.58,'pad');
    if(o.type==='cone'){o.hitAt=s.time;o.side=Math.sign(o.x-s.x)||1;o.launch=s.speed*.62;pulse(s,'cone',o);impact(s,Math.sign(o.x-s.x)||1,'cone')}
  }
  for(const a of s.ai)rival(s,a,dt,edge);
  // 并排时横向挤开，避免对手的雪橇在弯心重叠。
  for(let i=0;i<s.ai.length;i++)for(let j=i+1;j<s.ai.length;j++){
    let a=s.ai[i],b=s.ai[j];
    if(a.finished||b.finished||Math.abs(a.lift-b.lift)>2||Math.abs(a.d-b.d)>=2.75||Math.abs(a.x-b.x)>=2.05)continue;
    if(a.x>b.x)[a,b]=[b,a];
    const mid=clamp((a.x+b.x)/2,-edge+1.03,edge-1.03);
    a.x=mid-1.025;b.x=mid+1.025;
    if(a.vx>b.vx){const impulse=(a.vx-b.vx)*.67;a.vx-=impulse;b.vx+=impulse}
  }
  if(s.d>=track.finish)s.finishedAt=s.time-dt*(s.d-track.finish)/(s.d-old);
  const rank=1+s.ai.filter(a=>s.finishedAt===undefined?a.d>s.d:a.finishedAt<s.finishedAt).length;
  s.passes+=Math.max(0,s.rank-rank);
  s.rank=rank;
  if(s.gate<s.level.gates.length&&s.d>=s.level.gates[s.gate].z){
    driveAnswer(s);
  }else if(s.d>=track.finish){
    s.phase='done';pulse(s,'finish');
  }
}
function driveAnswer(s){
  const gate=s.level.gates[s.gate],q=gate.question,lane=laneOf(s.x),chosen=gate.laneOptions[lane];
  const seconds=Math.max(0,s.time-(s.promptTime||s.time));
  s.phase='question';s.removed=[];s.quizLimit=0;s.left=Infinity;s.askMs=s.elapsedMs-seconds*1000;
  const acted=s.acted,early=s.rush>=0?clamp(1-seconds/5,0,1):0;
  R.answer(s,acted?chosen:-1,acted?'answer':'timeout');
  const a=s.attempts.at(-1);a.lane=lane;a.requiresReading=false;a.score=null;a.seconds=seconds;
  s.phase='running';const gateIndex=s.gate;s.gate++;s.promptGate=-1;s.rush=-1;s.drift=s.charge=0;
  R.Stages.advance(s);
  s.boost=s.jet=0;
  if(a.ok){
    s.nitro=Math.min(100,s.nitro+25+Math.round(15*early));
    turbo(s,jetDuration+Math.min(2,s.combo-1)*.24+(s.correct%3===0?.29:0),'answer',jetDuration);
    s.speed=Math.min(s.speed,42);
  }else{
    s.speed*=.55;s.safe=Math.max(s.safe,.6);s.shake=.18;s.hit=Math.max(s.hit,.25);
  }
  pulse(s,'gateanswer',{gate:gateIndex,chosen,lane,ok:a.ok,word:q.word,kind:q.kind,acted,combo:s.combo});
  return a;
}
const passScore=70;
const passed=score=>Number.isFinite(score)&&score>=passScore&&score<=100;
function answer(s,i,seconds,requiresReading=false){
  if(s.phase!=='question')return;
  s.askMs=s.elapsedMs-seconds*1000;
  R.answer(s,i,i===-1?'unknown':'answer');
  if(s.phase!=='feedback')return;
  // 记录本题的跟读要求。重试、暂停和权限变化都不能改变这次选择。
  s.boost=s.jet=s.quick=s.pulse=0;
  const a=s.attempts.at(-1);
  a.requiresReading=a.ok&&requiresReading;
  a.score=null;a.seconds=0;a.rewardText='';
  return a;
}
function resume(s,score){
  if(s.phase!=='feedback')return;
  const a=s.attempts.at(-1);
  if(a.requiresReading){
    if(!passed(score))return;
    a.score=score;
  }
  s.gate++;s.phase='running';s.hit=0;s.spin=0;s.shake=0;s.vx=0;
  if(a.ok){
    a.seconds=jetDuration+Math.min(2,s.combo-1)*.24+(s.correct%3===0?.29:0);
    s.nitro=Math.min(100,s.nitro+25);
    turbo(s,a.seconds,'answer',jetDuration);
  }else{s.speed*=.65;s.safe=.6}
  R.Stages.advance(s);
}
root.KartRace={road,start,tick,nitro,questions,answer,resume,shuffle,passScore,passed,jetDuration,laneCenters,laneOf,approach,driveAnswer,gateTurnLimit,trackIds:Object.keys(TRACKS)};
})(globalThis);
