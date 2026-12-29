(function(root){
  'use strict';
  const F=TingFormats;
  const clamp=(v,a,b)=>Math.min(Math.max(a,v),b);
  function create({onLine,onState,onTime,onTrack,notify}){
    const audio=document.getElementById('audio'), speech=window.speechSynthesis;
    let lesson, url, index=0, cues=[], duration=0, speed=1, playing=false, loop=false, single=false;
    let generation=0, ticket=0, frame, currentSpeech, delay, pending=false, exhausted=false;
    const hasAudio=()=>!!url;
    const count=()=>lesson?.lines.length||0;
    const active=()=>playing;
    const line=()=>index;
    const voice=()=>{
      const voices=speech?.getVoices().filter(v=>v.localService&&/^en(?:-|_|$)/i.test(v.lang))||[];
      return voices.find(v=>/^en-US$/i.test(v.lang))||voices[0];
    };
    voice();
    function announce(){
      onState({playing,loop,speed});
      onTime(hasAudio()?audio.currentTime:index,hasAudio()?duration:Math.max(0,count()-1),hasAudio(),index);
    }
    function mark(i,scroll=true){
      const next=clamp(i,0,Math.max(0,count()-1));
      if(index===next)return;
      index=next;onLine(index,scroll);
    }
    function pause(){
      ticket++;playing=false;pending=false;
      clearTimeout(delay);cancelAnimationFrame(frame);
      if(currentSpeech){currentSpeech=null;speech?.cancel()}
      audio.pause();announce();
    }
    function set(lessonData,blob,position=0,time=0){
      pause();
      const gen=++generation;
      audio.onerror=audio.onloadedmetadata=audio.onended=audio.ontimeupdate=null;
      if(url)URL.revokeObjectURL(url);
      url=null;audio.removeAttribute('src');audio.load();
      lesson=lessonData;duration=0;cues=[];exhausted=false;loop=false;
      index=clamp(position,0,Math.max(0,count()-1));
      if(blob){
        url=URL.createObjectURL(blob);
        audio.onloadedmetadata=()=>{
          if(generation!==gen)return;
          if(!Number.isFinite(audio.duration)||!audio.duration){audio.onerror();return}
          duration=audio.duration;
          const map=F.timeline(lesson.lines,duration);cues=map.cues;
          audio.currentTime=cues[index]?.start??(time>=0&&time<duration?time:0);
          audio.playbackRate=speed;
          onTrack(map.kind,cues,duration);announce();
          if(pending){pending=false;play(undefined,single)}
        };
        audio.onerror=()=>{
          if(generation!==gen)return;
          pause();URL.revokeObjectURL(url);url=null;
          onTrack('error',[],0);announce();
        };
        audio.onended=()=>{if(playing)finishAudio()};
        audio.ontimeupdate=()=>{if(playing&&duration)tick()};
        audio.src=url;audio.load();
      }else onTrack('speech',[],0);
      announce();
    }
    function finishAudio(){
      if(loop&&cues.length){play(index,single);return}
      exhausted=!single;pause();
    }
    function tick(){
      cancelAnimationFrame(frame);
      if(!playing||!duration||!url)return;
      const time=audio.currentTime, cue=cues[index];
      if((loop||single)&&cue&&time>=cue.end-.015){
        if(loop){audio.currentTime=cue.start;if(audio.paused)play(index,single)}
        else{pause();audio.currentTime=cue.start;announce();return}
      } else if(!single&&!loop&&cues.length)mark(F.locate(cues,time));
      onTime(audio.currentTime,duration,true,index);
      frame=requestAnimationFrame(tick);
    }
    function read(ticketId,attempt=0){
      if(ticketId!==ticket||!playing)return;
      const local=voice();
      if(!local){
        if(speech&&attempt<6){delay=setTimeout(()=>read(ticketId,attempt+1),160);return}
        pause();notify('未发现本机英文语音。可以安装系统英文语音包，或为课文添加自己的录音。');return;
      }
      const phrase=new SpeechSynthesisUtterance(lesson.lines[index].en);
      phrase.voice=local;phrase.lang=local.lang;phrase.rate=speed*.9;
      currentSpeech=phrase;
      phrase.onend=()=>{
        if(ticketId!==ticket||currentSpeech!==phrase)return;
        currentSpeech=null;
        if(!loop && (single || index===count()-1)){exhausted=!single;pause();return}
        delay=setTimeout(()=>{if(ticketId!==ticket)return;if(!loop)mark(index+1);announce();read(ticketId)},320);
      };
      phrase.onerror=()=>{
        if(ticketId!==ticket)return;
        currentSpeech=null;pause();notify('本机朗读暂时不可用，可以为课文添加录音。');
      };
      speech.speak(phrase);
    }
    function play(i,one=false){
      if(!lesson)return;
      const chosen=Number.isInteger(i);
      if(chosen)mark(i);
      if(!chosen&&exhausted&&!one){mark(0);if(url&&duration)audio.currentTime=0}
      pause();single=one;exhausted=false;
      if(url&&!duration){pending=true;return}
      if(!url&&!count()){notify('请先添加可播放的录音或课文。');return}
      const t=ticket;playing=true;
      if(url){
        const cue=cues[index];
        if(cue&&(chosen||single||loop||audio.ended))audio.currentTime=cue.start;
        else if(audio.ended)audio.currentTime=0;
        audio.playbackRate=speed;
        audio.play().then(()=>{if(t===ticket)tick()}).catch(()=>{
          if(t===ticket){pause();notify('录音播放失败，请检查录音格式或重试。')}
        });
      }else read(t);
      announce();
    }
    function toggle(one=false){if(playing||pending)pause();else play(undefined,one)}
    function go(i,autoplay=playing,one=single){
      pause();exhausted=false;
      mark(i);
      if(url&&duration)audio.currentTime=cues[index]?.start||0;
      if(autoplay)play(index,one);else announce();
    }
    function seek(value){
      if(!lesson)return;
      exhausted=false;
      if(url&&duration){
        const t=clamp(value*duration,0,duration);
        mark(F.locate(cues,t));
        audio.currentTime=t;announce();
      }else if(!url)go(Math.round(value*(count()-1)));
    }
    function setSpeed(value){
      speed=value;
      if(url)audio.playbackRate=value;
      else if(playing)play(index,single);
      announce();
    }
    function repeat(){
      if(!count())return;
      loop=!loop;announce();
    }
    function destroy(){pause();if(url)URL.revokeObjectURL(url);url=null}
    return {set,play,pause,toggle,go,seek,repeat,setSpeed,line,active,hasAudio,destroy,
      get duration(){return duration},get cues(){return cues},get time(){return audio.currentTime||0}};
  }
  root.TingPlayer={create};
})(window);
