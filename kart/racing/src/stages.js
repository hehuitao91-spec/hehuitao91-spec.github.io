/* 航线安排与课堂节奏。各局启动时固化题单，暂停、重开和影子复赛沿用同一安排。 */
(function(root, factory){
  const api=factory(typeof module==='object'&&module.exports?require('./extra-questions.js'):root.StageQuestions);
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.Stages=api;
})(globalThis,function(extra){
'use strict';
const durations=[12,20,30,0];
// 跑道和障碍共用米制坐标。预览、预警和比赛使用同一组速度。
const runSpeed=(pace,rush=0)=>pace*(13.6+5.6*rush);
// 以下顺序仅用于还原旧版示例的题目排列和记录，不限制用户题库。
const subjects=[];
const order=[
  ['air0','math1','math2','math3','math4','math5','math6','math7'],
  ['cn1','cn2','cn3','cn4','cn5','cn6','air1','cn7'],
  ['en1','en2','en3','en4','en5','en6','en7','en8'],
  ['sci1','sci2','sci3','sci4','sci5','sci6','air2','sci7']
];
// 每章八关采用同一条学习曲线。同一关号换学科时会改变路线方向和敌机入场顺序。
const focus=[
  ['沿线拾取','定点预警'],['左右折返','斜列突袭'],['回中换道','急袭机群'],['交错货道','重型护卫'],
  ['两翼穿行','两翼包夹'],['连续变道','混合编队'],['密集路障','双重护卫'],['极限冲线','核心决战']
];
function feature(plan,flight=false){return plan.retry?'错题重练':plan.n<3?'专项练习':focus[plan.stage-1][flight?1:0]}
function organize(packs){
  const map=new Map(packs.map(p=>[p.id,p]));
  subjects.splice(0,subjects.length,...order.map(ids=>map.get(ids[0])?.subject));
  return order.flatMap((ids,j)=>ids.map((id,i)=>{
    const p=map.get(id);
    if(!p||p.subject!==subjects[j])throw Error('航线资料不完整 '+id);
    return {...p,questions:extra.extend(p,8*j+i),stage:i+1,seed:8*j+i,difficulty:i<3?'入门':i<6?'进阶':'挑战'};
  }));
}
const goalName=n=>({4:'热身',8:'标准',12:'长局',0:'全部'})[n]||'自选';
function count(pack,goal=8){
  const max=pack.questions.length;
  if(!max)throw Error('题库为空');
  return pack.plan||pack.retry||goal===0?max:Math.min(max,Number.isSafeInteger(goal)&&goal>0?goal:8);
}
const validStage=n=>Number.isInteger(n)&&n>=1&&n<=focus.length;
const legacyStage=pack=>pack.builtin?pack.stage||1:4;
const difficulty=n=>n<=3?'轻松':n<=6?'标准':'挑战';
function describe(pack,options={}){
  if(pack.plan)return pack.plan;
  const n=count(pack,options.goal),available=pack.questions.length;
  const stage=validStage(options.stage)?options.stage:legacyStage(pack),tier=stage<=3?0:stage<=6?1:2;
  const seconds=durations.includes(options.seconds)?options.seconds:12;
  const offset=pack.retry||n===available||!Number.isSafeInteger(options.offset)?0:Math.max(0,options.offset)%available;
  return {n,stage,tier,available,seconds,offset,seed:pack.builtin?pack.seed||0:pack.theme||0,retry:!!pack.retry};
}
function prepare(pack,options={}){
  if(pack.plan)return pack;
  const plan=describe(pack,options),{n,available,offset}=plan;
  // 两份等长题单优先互斥。题量不足时取最小重叠区，同一人不重复取行。
  const deal=shift=>Array.from({length:n},(_,i)=>pack.questions[(offset+shift+i)%available]);
  // 换配色不改变路线种子和题目顺序。
  const theme=[0,1,2].includes(options.scene)?options.scene:pack.theme;
  return {...pack,theme,plan,questions:deal(0),otherQuestions:deal(Math.max(1,Math.floor(available/2)))};
}
function nextOffset(plan){
  // 新一组先用没有做过的题。题数超过半库时，只回用填满一局所需的最少题目。
  return (plan.offset+plan.n)%plan.available;
}
function marks(n){
  if(n<3)return [n];
  return [Math.max(1,Math.round(n*.30)),Math.min(n-1,Math.round(n*.65)),n];
}
// 路段长短交替。早期留出练习换道的空间，随后加长跑道、缩小障碍间隔。
function route(plan,flight=false){
  const {n,tier,stage,seed,retry}=plan,ends=retry?[n]:marks(n),gaps=[],sectionIds=[];
  const sections=ends.map((end,i)=>{
    const start=i?ends[i-1]:0,index=ends.length===1?0:i;
    const kind=ends.length===1?'correct':index===0?(flight?'dodge':'chips'):
      index===1?([3,6,8].includes(stage)&&end-start>=2?'chain':'correct'):(flight?'boss':'clean');
    const name=ends.length===1?(retry?'错题重练':'专项练习'):(flight?['前哨巡航','编队突防','母舰决战']:['栈桥集结','群岛穿行','灯塔冲线'])[i];
    const label=({dodge:'躲开红区',chips:'收集碎片',correct:'答对',chain:'连续答对',clean:'连续避障',boss:'击破母舰'})[kind];
    const target=kind==='correct'?Math.max(1,Math.round((end-start)*(.62+.12*tier))):
      kind==='chain'?Math.min(end-start,2+tier):kind==='clean'?5+tier:
      kind==='dodge'?Math.max(1,Math.floor(end*(.7+.2*tier))):1;
    return {name,start,end,kind,label,target};
  });
  let total=0,section=0;
  for(let i=0;i<n;i++){
    if(i===ends[section])section++;
    let gap;
    if(retry)gap=flight?4:62;
    else if(flight){
      const delta=[0,.8,-.4,.4,-.6,.2][(i+seed)%6];
      gap=+((7.1+delta+.4*section+(stage-1)*.125+(n<=4?1.1:0))*.74).toFixed(1);
    }else{
      const delta=[-4,6,-2,9,-5,2,0,5][(i*3+seed)%8];
      gap=98+delta+section*6+(stage-1)*2+(n<=4?10:0);
    }
    gaps.push(gap);sectionIds.push(section);total+=gap;
  }
  const tail=flight?0:retry?40:86+6*tier+((seed+3)%4)*4;
  return {gaps,sectionIds,sections,tail,finishZ:+(total+tail).toFixed(1)};
}
function course(input,player=0,flight=false){
  const pack=prepare(input),{plan}=pack,{sections,sectionIds,gaps,finishZ}=route(plan,flight);
  const questions=player===1?pack.otherQuestions:pack.questions;
  let z=0;
  const gates=questions.map((question,i)=>{
    z=+(z+gaps[i]).toFixed(1);
    return {z,label:String(i+1),question,section:sectionIds[i]};
  });
  return {...pack,questions,gates,sections,finishZ};
}
function estimate(plan,flight=false,pace=1.25,tempo=1){
  const layout=route(plan,flight),n=plan.n;
  // 对局时长按每题思考约 3 秒、答对约四分之三估算，使用真实时间，不计罚秒。
  const quiz=n*(3+1.53*([.72,1,1.4][tempo]||1));
  const action=flight?layout.finishZ+10+.5*plan.tier:layout.finishZ/runSpeed(pace,.55);
  return {duration:Math.round((action+quiz)/5)*5,finishZ:layout.finishZ};
}
function initialize(level){
  return {section:0,streak:0,missions:level.sections.map(item=>({...item,value:0,won:false}))};
}
function credit(s,kind,n=1){
  const m=s.missions[s.section];if(!m||m.won||kind!==m.kind)return;
  m.value=Math.min(m.target,kind==='clean'||kind==='chain'?n:m.value+n);
  if(m.value>=m.target){m.won=true;s.events.push('star')}
}
function answerCredit(s,ok){
  if(ok)credit(s,'correct');
  const m=s.missions[s.section];
  if(m.kind==='chain')credit(s,'chain',ok?m.value+1:0);
}
function advance(s){
  const next=s.level.gates[s.gate]?.section;
  if(next!==undefined&&s.section!==next){s.section=next;s.streak=0;s.events.push('section')}
}
function summary(s){
  const stars=s.missions.filter(m=>m.won).length;
  return {stars,possible:s.missions.length,actualMs:Math.round(s.elapsedMs+(s.outroMs||0)),seconds:s.level.plan.seconds,goal:s.level.plan.n,offset:s.level.plan.offset};
}
return {durations,runSpeed,subjects,feature,validStage,legacyStage,difficulty,organize,goalName,count,marks,describe,prepare,nextOffset,route,course,estimate,initialize,credit,answerCredit,advance,summary};
});
