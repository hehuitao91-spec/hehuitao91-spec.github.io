// 每次只收一个词。内置词在本机打分，导入的生词可单独选择浏览器识别。
(function(root){
'use strict';
const Context=root.AudioContext||root.webkitAudioContext;
const Recognition=root.SpeechRecognition||root.webkitSpeechRecognition;
function mode(word){
  if(!root.KartAcoustic)return null;
  if(root.KartAcoustic.has(word))return Context&&navigator.mediaDevices?.getUserMedia?'local':null;
  return Recognition&&root.isSecureContext&&normalize(word)?'browser':null;
}
const normalize=text=>String(text).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
function recognitionScore(word,result){
  const best=result?.[0],confidence=best?.confidence;
  if(!best||!normalize(best.transcript)||!normalize(word))return null;
  if(normalize(best.transcript)!==normalize(word))return 0;
  if(!Number.isFinite(confidence)||confidence<=0||confidence>1)return null;
  return Math.floor(confidence*100);
}
function listen(word,method,signal,ready){
  return new Promise(resolve=>{
    let finished=false,timer,ctx,source,stream,processor,recognizer,previous;
    const stopTracks=s=>s?.getTracks().forEach(track=>track.stop());
    const abort=()=>finish('cancel');
    function finish(status,score=null){
      if(finished)return;
      finished=true;
      clearTimeout(timer);
      signal.removeEventListener('abort',abort);
      if(recognizer){
        recognizer.onresult=recognizer.onerror=recognizer.onend=recognizer.onstart=null;
        try{recognizer.abort()}catch{}
      }
      if(processor){
        processor.onaudioprocess=null;
        processor.disconnect();
      }
      source?.disconnect();
      stopTracks(stream);
      if(ctx&&ctx.state!=='closed')ctx.close().catch(()=>{});
      if(previous!==undefined)try{navigator.audioSession.type=previous}catch{}
      resolve({status,score});
    }
    if(signal.aborted)return abort();
    if(!method||method!==mode(word))return finish('unsupported');
    signal.addEventListener('abort',abort,{once:true});
    timer=setTimeout(()=>finish('timeout'),15000);
    function report(score){finish(Number.isFinite(score)?'score':'unclear',score)}
    function fail(e){
      const code=e?.name||e?.error;
      if(['NotAllowedError','SecurityError','not-allowed','service-not-allowed'].includes(code))finish('denied');
      else finish(code==='no-speech'?'unclear':'unavailable');
    }
    try{
      if(navigator.audioSession){
        previous=navigator.audioSession.type;
        navigator.audioSession.type='play-and-record';
      }
    }catch{}
    try{
      if(method==='browser'){
        recognizer=new Recognition();
        recognizer.lang='en-US';
        recognizer.interimResults=recognizer.continuous=false;
        recognizer.maxAlternatives=1;
        recognizer.onstart=()=>{
          clearTimeout(timer);
          timer=setTimeout(()=>finish('unclear'),5500);
          ready();
        };
        recognizer.onerror=fail;
        recognizer.onend=()=>finish('unclear');
        recognizer.onresult=e=>report(recognitionScore(word,e.results[e.resultIndex||0]));
        recognizer.start();
        return;
      }
      // Start the context from the answer gesture, including on iOS. Drop any
      // trailing audio from the prompt before signalling the player to speak.
      const earliest=performance.now()+340;
      ctx=new Context();
      const resumed=ctx.resume();
      const input=navigator.mediaDevices.getUserMedia({audio:{
        channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true
      }}).then(s=>{
        if(finished)stopTracks(s);
        else stream=s;
      });
      Promise.all([resumed,input]).then(()=>{
        if(finished)return;
        clearTimeout(timer);
        timer=setTimeout(()=>finish('unclear'),5100);
        const hz=ctx.sampleRate,samples=new Float32Array(Math.ceil(4.3*hz));
        let n=0,voiced=0,lastVoice=0,started=false;
        source=ctx.createMediaStreamSource(stream);
        // Compatible with embedded browsers and file://. No microphone data
        // is copied to the output, a recording file, storage or the network.
        processor=ctx.createScriptProcessor(1024,1,1);
        processor.onaudioprocess=e=>{
          if(finished||performance.now()<earliest)return;
          if(!started){started=true;ready();if(finished)return}
          const block=e.inputBuffer.getChannelData(0);
          samples.set(block.subarray(0,samples.length-n),n);
          n=Math.min(samples.length,n+block.length);
          let energy=0;
          for(let i=0;i<block.length;i++)energy+=block[i]*block[i];
          if(energy>block.length*.000036){lastVoice=n;voiced+=block.length}
          if(n<samples.length&&(voiced<hz*.1||n-lastVoice<hz*.58))return;
          try{
            report(root.KartAcoustic.score(word,samples.subarray(0,n),hz));
          }catch{finish('unavailable')}
        };
        source.connect(processor);
        processor.connect(ctx.destination);
      }).catch(fail);
    }catch(e){fail(e)}
  });
}
root.KartSpeech={mode,listen};
})(globalThis);
