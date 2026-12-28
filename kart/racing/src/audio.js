/* 三种模式共用的 Web Audio 合成与调度。只为首次使用的音色生成一次 PCM。 */
(function(){
'use strict';
const tau=2*Math.PI;
function create(ctx,lengths,render,loopKey){
  const rate=ctx.sampleRate,bank=new Map(),playing=new Set();
  function synth(key){
    if(bank.has(key))return bank.get(key);
    const length=lengths[key];
    const buffer=ctx.createBuffer(1,Math.ceil(length*rate),rate),out=buffer.getChannelData(0);
    // 有起音和尾部衰减的扫频，可叠加谐波和调频泛音。
    function chirp(at,len,from,to,level,decay=4,attack=.004,fm=0){
      const start=Math.round(at*rate),n=Math.min(out.length-start,Math.ceil(len*rate));
      let phase=0,gain=level,f=from*tau/rate;const step=Math.pow(to/from,1/n),fall=Math.exp(-decay/n);
      for(let i=0;i<n;i++){
        const amp=gain*Math.min(1,i/(attack*rate),(n-i)/(.012*rate));gain*=fall;
        out[start+i]+=amp*Math.sin(fm?phase+fm*(1-i/n)*Math.sin(phase*2.05):phase);phase+=f;f*=step;
      }
    }
    // 两个低通之差限制噪声频带，从短促火花到低频引擎风声。
    function rush(at,len,hz,end,level,decay=4,attack=.003){
      const start=Math.round(at*rate),n=Math.min(out.length-start,Math.ceil(len*rate));
      let a=0,b=0,f=hz*tau/rate,gain=level;const step=Math.pow(end/hz,1/n),loop=key===loopKey,fall=loop?1:Math.exp(-decay/n);
      for(let i=0;i<n;i++){
        const k=Math.min(.92,f),r=Math.random()*2-1;a+=k*(r-a);b+=k*.18*(r-b);f*=step;
        const env=loop?1:Math.min(1,i/(rate*attack),(n-i)/(.022*rate));
        out[start+i]+=(a-b)*gain*env;gain*=fall;
      }
    }
    function chime(at,len,hz,gain){chirp(at,len,hz,hz,gain);chirp(at+.007,len*.7,hz*2,hz*2.004,gain*.29)}
    render(key,{chirp,rush,chime});
    // 循环接缝做极短淡入淡出，避免风噪在首尾跳变时出现爆音。
    if(key===loopKey){
      const n=Math.ceil(.003*rate);
      for(let i=0;i<n;i++){out[i]*=i/n;out[out.length-1-i]*=i/n}
    }
    bank.set(key,buffer);return buffer;
  }
  function play(key,volume=1,x=0,delay=0,pitch=1,channel=0){
    // 双人连射时为两位选手各预留一次碰撞反馈，仍限制在 20 个同时播放的声音以内。
    const contact=key==='hit'||key==='crash'||key==='blocked';
    if(playing.size>=(contact?20:18)||ctx.state==='closed')return;
    const src=ctx.createBufferSource(),amp=ctx.createGain();src.buffer=synth(key);src.playbackRate.value=pitch;src.loop=key===loopKey;
    amp.gain.value=volume;src.connect(amp);
    const stereo=ctx.createStereoPanner?.();
    if(stereo){stereo.pan.value=x*.58;amp.connect(stereo);stereo.connect(ctx.destination)}else amp.connect(ctx.destination);
    const v={src,amp,stereo,channel};playing.add(v);
    src.onended=()=>{playing.delete(v);src.disconnect();amp.disconnect();stereo?.disconnect()};src.start(ctx.currentTime+delay);return v;
  }
  let idleTask;
  function cancelWarm(){
    if(idleTask!=null)window.cancelIdleCallback(idleTask);
    idleTask=null;
  }
  // 分屏时只淡出进入知识门的那一侧。暂停、静音会停止所有声源，包含尚未起音的预览。
  function stop(channel){
    if(channel==null)cancelWarm();
    const now=ctx.currentTime;
    for(const v of playing){
      if(channel!=null&&v.channel!==channel)continue;
      v.amp.gain.cancelScheduledValues(now);v.amp.gain.setTargetAtTime(0,now,.006);
      v.src.stop(now+.036);playing.delete(v);
    }
  }
  // 只在浏览器有空时预合成一种尚未使用的音色，已缓存的不会重复计算。
  function warm(keys){
    if(!window.requestIdleCallback||!window.cancelIdleCallback)return;
    cancelWarm();
    const pending=keys.filter(k=>!bank.has(k));
    function next(deadline){
      idleTask=null;
      if(ctx.state==='closed')return;
      if(deadline.timeRemaining()>6)synth(pending.shift());
      if(pending.length)idleTask=window.requestIdleCallback(next);
    }
    if(pending.length)idleTask=window.requestIdleCallback(next);
  }
  return {play,stop,warm,prepare:synth};
}
window.SoundBank={create};
})();
