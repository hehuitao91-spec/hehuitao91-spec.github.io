/* 只在用户手势后建立音频环境。所有声音在本机合成，不需要加载文件。 */
(function (root) {
  'use strict';
  const lengths = {
    click:.11, count:.22, start:.82, turbo:.85,
    drift:.32, hit:.5, coin:.31, question:.31, right:.55, wrong:.41,
    finish:1.48, ready:.48
  };
  function render(name, { chirp, rush, chime }) {
    const notes = (hz, interval, length, gain) => {
      hz.forEach((f,i) => chime(i*interval, length, f, gain));
    };
    switch (name) {
      case 'click':
        chirp(0,.085,640,380,.105,4,.002);
        chime(.02,.085,988,.046);
        break;
      case 'count':
        chime(0,.21,494,.155);
        chirp(0,.15,247,247,.09,2);
        break;
      case 'start':
        chime(0,.59,988,.18);
        chime(.012,.63,494,.088);
        rush(0,.78,280,4000,.39,2.8,.12);
        chirp(.02,.64,82,276,.16,2,.036,.43);
        break;
      case 'turbo':
        rush(0,.38,200,4900,.58,1.8,.07);
        chirp(0,.35,92,780,.16,2,.027,.35);
        rush(.10,.73,3600,340,.5,3.6,.042);
        chirp(.11,.53,226,56,.22,4,.009,.59);
        break;
      case 'drift':
        chirp(0,.2,235,740,.1,2.6,.008,.2);
        chime(.075,.235,1175,.056);
        break;
      case 'hit':
        chirp(0,.26,183,41,.38,4,.002,.82);
        rush(0,.39,5000,200,.6,5.4);
        for (const at of [.024,.078,.16]) {
          chirp(at,.16,690-at*1900,134,.092,4,.003,1.3);
          rush(at,.18,3400,650,.18);
        }
        chirp(.09,.4,126,57,.16,4,.007);
        break;
      case 'coin':
        chime(0,.23,880,.113);
        chime(.042,.25,1320,.072);
        break;
      case 'question': notes([587,880],.085,.22,.082); break;
      case 'right': notes([523,659,784],.072,.4,.119); break;
      case 'wrong':
        chirp(0,.23,392,330,.114,3,.008);
        chirp(.12,.28,294,220,.11,3,.008,.16);
        break;
      case 'ready': notes([784,988,1319],.064,.34,.096); break;
      case 'finish':
        notes([392,523,659,784,1047,1568],.11,.86,.13);
        notes([196,262,330,392,523,784],.11,.91,.085);
        rush(0,.6,390,3300,.27,2.7,.11);
        break;
    }
  }
  let ctx, sounds, on=true, effects=true, music=true, track=null, player=null;
  let offset=0, primed=false, blocked=false, previousSession, inLobby=false;
  let lastCoin = -Infinity, note = 0;
  const pitches = [1,9/8,5/4,3/2,5/3,2];
  const loops = new Map();

  // On Safari, route game audio to the media playback session when supported.
  function playback(active) {
    try {
      const session = navigator.audioSession;
      if (!session) return;
      if (active && previousSession === undefined) {
        previousSession = session.type;
        session.type = 'playback';
      } else if (!active && previousSession !== undefined) {
        session.type = previousSession;
        previousSession = undefined;
      }
    } catch { /* The browser chooses its own output route. */ }
  }
  function report(failed) {
    if (blocked === failed) return;
    blocked = failed;
    root.dispatchEvent(new CustomEvent('kart-audio-status',{detail:{blocked}}));
  }
  function stopLoop() {
    if (!player) return;
    const {source,amp,start} = player;
    player = null;
    const now=ctx.currentTime;
    offset = Math.max(0,now-start) % source.buffer.duration;
    amp.gain.cancelScheduledValues(now);
    amp.gain.setTargetAtTime(0,now,.012);
    source.stop(now+.07);
  }
  function syncLoop() {
    if (!on || !music || track===null || document.hidden) { stopLoop();return }
    if (player || ctx?.state!=='running') return;
    if (!loops.has(track)) loops.set(track,root.KartMusic.create(ctx,track));
    const source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=loops.get(track);
    source.loop=true;
    source.connect(amp);
    amp.connect(ctx.destination);
    source.onended=()=>{source.disconnect();amp.disconnect()};
    const now=ctx.currentTime;
    amp.gain.setValueAtTime(0,now);
    amp.gain.linearRampToValueAtTime(inLobby ? .17 : .23,now+.16);
    source.start(now,offset);
    player={source,amp,start:now-offset};
  }
  // Resume synchronously in a user gesture, including the first touch after an interruption.
  function unlock() {
    if (!on || document.hidden || (!effects && !music)) return;
    if (ctx?.state==='running' && primed) { playback(true);return }
    const Context = root.AudioContext || root.webkitAudioContext;
    if (!Context || !root.SoundBank) { report(true);return }
    try {
      playback(true);
      if (!ctx || ctx.state==='closed') {
        ctx=new Context();
        primed=false;
        sounds=root.SoundBank.create(ctx,lengths,render);
        sounds.warm(['start','coin','turbo','hit','right','wrong','finish']);
        ctx.onstatechange=()=>{
          if (ctx.state==='running') { report(false);syncLoop() }
          else if(ctx.state==='closed'){player=null;primed=false}
          if (inLobby) root.dispatchEvent(new Event('kart-lobby-audio'));
        };
      }
      if(ctx.state!=='running')ctx.resume()?.catch(()=>{if(ctx.state!=='running'&&on)report(true)});
      if (!primed) {
        const source=ctx.createBufferSource();
        source.buffer=ctx.createBuffer(1,1,ctx.sampleRate);
        source.connect(ctx.destination);
        source.onended=()=>source.disconnect();
        source.start();
        primed=true;
      }
      if (ctx.state==='running') { report(false);syncLoop() }
    } catch { report(true) }
  }
  function race(winter,restart=false) {
    if (restart || inLobby) { stopLoop();offset=0 }
    inLobby=false;
    track=winter;
    syncLoop();
  }
  function lobby(winter) {
    // A delayed dialog/visibility callback must never stop a race that just started.
    if (track!==null && !inLobby) return false;
    if (winter===null) {
      if (inLobby) idle();
      return false;
    }
    if (track!==null && track!==winter) { stopLoop();offset=0 }
    inLobby=true;
    track=winter;
    syncLoop();
    return !!player && ctx.state==='running';
  }
  function idle(stopEffects=false) {
    inLobby=false;
    track=null;
    stopLoop();
    lastCoin=-Infinity;
    if(stopEffects)sounds?.stop();
  }
  function configure(state) {
    on=state.sound;
    effects=state.effects;
    music=state.music;
    if (!on || !effects) sounds?.stop();
    if (!on || (!effects && !music)) { playback(false);report(false) }
    syncLoop();
  }
  function cue(name) {
    if (!on || !effects || !ctx || document.hidden || !Object.hasOwn(lengths,name)) return;
    // A mobile context can still be starting on the countdown's first tap.
    if (ctx.state!=='running' && !(ctx.state==='suspended' && (name==='count'||name==='click'))) return;
    let pitch = 1;
    if (name === 'coin') {
      note = ctx.currentTime-lastCoin<.52 ? (note+1)%pitches.length : 0;
      lastCoin = ctx.currentTime;
      pitch = pitches[note];
    } else if (name === 'hit') pitch = .94+Math.random()*.12;
    sounds.play(name,.98,0,0,pitch);
  }
  function dispose() {
    idle(true);
    playback(false);
    if(ctx && ctx.state!=='closed')ctx.close()?.catch(()=>{});
  }
  for (const type of ['pointerdown','touchend','keydown','click']) {
    document.addEventListener(type,unlock,{capture:true,passive:true});
  }
  root.addEventListener('pagehide',dispose);
  root.KartAudio = {unlock,configure,idle,cue,race,lobby,dispose};
})(window);
