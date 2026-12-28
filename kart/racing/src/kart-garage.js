/* 卡丁车车库与星币钱包。纯逻辑，可在 Node 里单测；圣诞雪湾仍用雪橇，不受车库影响。 */
(function(root){
'use strict';
const CARS=[
 {id:'default',name:'紫电小熊',price:0,color:0x7654eb,css:'#7654eb',accentCss:'#f4f1ff',desc:'默认座驾，紫色车身'},
 {id:'sakura',name:'樱花粉',price:300,color:0xf27ba7,css:'#f27ba7',accent:0xfff0f6,accentCss:'#fff0f6',wing:'petal',desc:'粉白车身，花瓣尾翼'},
 {id:'mint',name:'薄荷绿',price:300,color:0x2ec4a6,css:'#2ec4a6',accent:0xe6fff7,accentCss:'#e6fff7',hubColor:0x1a7a66,hubScale:1.35,desc:'清新绿，大轮毂'},
 {id:'flame',name:'火焰红',price:600,color:0xe83a1e,css:'#e83a1e',accent:0xffb616,accentCss:'#ffb616',wing:'double',decor:'flame',desc:'红橙火焰纹，双层尾翼'},
 {id:'starry',name:'星空蓝',price:600,color:0x2c3a9e,css:'#2c3a9e',accent:0x51d8ff,accentCss:'#51d8ff',hubColor:0x51d8ff,decor:'stars',desc:'深蓝星点，发光轮毂'},
 {id:'gold',name:'黄金传说',price:1500,color:0xf5b81e,css:'#f5b81e',accent:0xfff3c4,accentCss:'#fff3c4',hubColor:0xd98a06,decor:'crown',desc:'全金车身，皇冠装饰'}
];
const byId=id=>CARS.find(c=>c.id===id)||CARS[0];
// 旧存档补默认值，不动其他进度。
function normalize(state){
  if(!Number.isFinite(state.coins)||state.coins<0)state.coins=0;
  state.coins=Math.floor(state.coins);
  if(!Array.isArray(state.garage))state.garage=['default'];
  state.garage=[...new Set(state.garage.filter(id=>CARS.some(c=>c.id===id)))];
  if(!state.garage.includes('default'))state.garage.unshift('default');
  if(!state.garage.includes(state.car))state.car='default';
  return state;
}
// 结算入账：捡到的星币 + 答对每词 5 枚。同一圈只入账一次。
function settle(state,race){
  if(race.settled)return race.settleInfo;
  race.settled=true;
  const picked=race.coins||0,reward=(race.correct||0)*5,total=picked+reward;
  state.coins+=total;
  race.settleInfo={picked,reward,total,balance:state.coins};
  return race.settleInfo;
}
function buy(state,id){
  const car=byId(id);
  if(state.garage.includes(car.id))return {ok:false,reason:'owned',car};
  if(state.coins<car.price)return {ok:false,reason:'poor',car,short:car.price-state.coins};
  state.coins-=car.price;
  state.garage.push(car.id);
  state.car=car.id;
  return {ok:true,car,balance:state.coins};
}
function equip(state,id){
  const car=byId(id);
  if(!state.garage.includes(car.id))return {ok:false,reason:'locked',car};
  state.car=car.id;
  return {ok:true,car};
}
// 传给 makeKart 的造型参数。
function styleOf(id){
  const car=byId(id);
  return {id:car.id,color:car.color,accent:car.accent,hubColor:car.hubColor,hubScale:car.hubScale||1,wing:car.wing,decor:car.decor};
}
function style(state){return styleOf(state.car)}
const api={CARS,byId,normalize,settle,buy,equip,style,styleOf,REWARD_PER_WORD:5};
root.KartGarage=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
