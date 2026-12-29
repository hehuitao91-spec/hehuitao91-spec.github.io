/* Keep the OCR engine off the UI thread. Only the current page is rasterized. */
(function(root,factory){
  if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./formats.js'));
  else root.TingOCR=factory(root.TingFormats);
})(globalThis,function(F){
  'use strict';
  const error=message=>Object.assign(Error(message),{name:'OCRException'});
  const engineError='本机识别组件未能启动。请用新版 Chrome 打开完整体验版，或切换至电脑重试。';
  async function inflate(base64){
    const binary=atob(base64),bytes=new Uint8Array(binary.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  // This function is run in a disposable blob Worker, alongside the local JS glue.
  function worker(){
    let api,core;
    self.onmessage=async({data})=>{
      try{
        if(data.init){
          core=await TesseractCore({wasmBinary:await inflate(data.wasm),printErr:()=>{},TesseractProgress(){}});
          const languages=data.chi_sim?['eng','chi_sim']:['eng'];
          for(const name of languages)core.FS.writeFile('/'+name+'.traineddata',await inflate(data[name]));
          api=new core.TessBaseAPI();
          if(api.Init(null,languages.join('+'),1,''))throw Error();
          api.SetVariable('tessedit_pageseg_mode','3');
          self.postMessage({ok:true});
        }else{
          core.FS.writeFile('/input',new Uint8Array(data.png));
          try{
            if(api.SetImageFile(1,0)===1)throw Error();
            api.SetSourceResolution(data.dpi);
            api.Recognize(null);
            self.postMessage({ok:true,tsv:api.GetTSVText()});
          }finally{api.Clear();core.FS.unlink('/input')}
        }
      }catch{self.postMessage({ok:false})}
    };
  }
  async function makeEngine(lang,signal){
    signal.throwIfAborted();
    let instance,url,waiting;
    function dispose(){
      signal.removeEventListener('abort',dispose);
      if(waiting)waiting.reject(signal.reason||error(engineError));
      instance?.terminate();
      if(url)URL.revokeObjectURL(url);
    }
    function call(data,transfer=[]){
      signal.throwIfAborted();
      let watchdog;
      return new Promise((resolve,reject)=>{
        waiting={resolve,reject};
        watchdog=setTimeout(()=>reject(error('本页识别用时过长，请缩小范围或改用英文模式。')),90000);
        instance.postMessage(data,transfer);
      }).finally(()=>{waiting=null;clearTimeout(watchdog)});
    }
    try{
      await F.script('vendor/ocr-bundle.js');
      const {js,wasm,eng,chi_sim}=globalThis.TingOCRAssets;
      const glue=await inflate(js);
      signal.throwIfAborted();
      url=URL.createObjectURL(new Blob([glue,'\n;',inflate.toString(),'\n(',worker.toString(),')();'],{type:'text/javascript'}));
      instance=new Worker(url);
      instance.onerror=e=>{e.preventDefault();waiting?.reject(error(engineError))};
      instance.onmessage=({data})=>data.ok?waiting?.resolve(data.tsv):waiting?.reject(error('图片无法识别，请更换页码或选择清晰的扫描件。'));
      signal.addEventListener('abort',dispose,{once:true});
      await call({init:true,wasm,eng,chi_sim:lang==='eng'?undefined:chi_sim});
      return {dispose,read:(png,dpi)=>call({png,dpi},[png])};
    }catch(e){dispose();signal.throwIfAborted();throw error(engineError)}
  }
  function decode(tsv){
    let width=1,height=1,last,group;
    const lines=[];
    for(const row of tsv.split('\n')){
      const cols=row.split('\t');
      if(cols[0]==='1'){width=+cols[8];height=+cols[9];continue}
      if(cols[0]!=='5'||!cols[11]?.trim())continue;
      const [x,y,w,h,conf]=cols.slice(6,11).map(Number);
      if(h<2||h>height*.16||w>width*.92)continue;
      const key=cols.slice(2,5).join('.');
      if(last!==key||x-group.right>Math.max(width*.047,h*2.3)){
        group={key,x,right:x+w,top:y,bottom:y+h,words:[]};
        lines.push(group);last=key;
      }
      group.words.push({text:cols[11].normalize('NFKC').trim(),conf});
      group.right=x+w;group.top=Math.min(group.top,y);group.bottom=Math.max(group.bottom,y+h);
    }
    const parts=[];
    for(const l of lines){
      const score=l.words.reduce((n,w)=>n+w.conf,0)/l.words.length;
      const text=l.words.map(w=>w.text).join(' ').replace(/(?<=[\u3400-\u9fff，。、？！；：])\s+(?=[\u3400-\u9fff，。、？！；：])/gu,'')
        .replace(/\s+([,.,:;!?，。！？”’])/g,'$1').replace(/([‘“])\s+/g,'$1').trim();
      if(!/[a-z\u3400-\u9fff]/i.test(text)||(/^.{1,2}$/.test(text)&&!/^I$|[\u3400-\u9fff]/.test(text)))continue;
      if(score<20&&!/lesson|chapter|unit/i.test(text))continue;
      const top=l.top/height;
      parts.push({text,x:l.x/width,top,right:l.right/width,y:(1-top)*1000,size:(l.bottom-l.top)/height*1000,score:Math.round(score)});
    }
    return parts.sort((a,b)=>a.top-b.top||a.x-b.x);
  }
  function heading(row){
    const m=row.text.match(/^[^a-z0-9\u3400-\u9fff]{0,4}(les\s*so?e?n|lesions?|les\.cn|les\.|unit|chapter)\s*([0-9]{1,4}|[lI|\]T]\d{1,3}|[lI|\]])(?=\s|[.:\-‘“”'’"]|[A-Z\u3400-\u9fff]|$)/i);
    if(m&&row.top<.175){
      const type=/^le/i.test(m[1])?'Lesson':/^u/i.test(m[1])?'Unit':'Chapter';
      return type+' '+(Number(m[2].replace(/^[lI|\]T]/,'1')));
    }
    const cn=row.text.match(/^第\s*(\d{1,4})\s*([课章])/);
    if(cn&&row.top<.175)return '第 '+cn[1]+' '+cn[2];
    return null;
  }
  function headings(pages){
    const candidates=pages.map(page=>{
      const top=page.rows.filter(r=>r.top<.175);
      const labeled=top.filter(heading);
      if(new Set(labeled.map(heading)).size!==1)return null;
      const row=labeled[0],name=heading(row);
      const isHeader=row.x>.57&&row.size<16&&row.text.length<24;
      return {n:page.n,y:null,name,isHeader};
    });
    const marks=[];
    for(let i=0;i<pages.length;i++){
      const item=candidates[i],next=candidates[i+1],page=pages[i];
      // A small running header on the next page can corroborate a damaged heading.
      if(!item&&next?.isHeader&&page.rows.some(r=>r.top<.13&&r.x<.5&&/^(lesson|chapter|unit)[? .:]/i.test(r.text))
          &&page.rows.filter(heading).length<2){
        marks.push({name:next.name,n:page.n,y:null,corrected:true});
        continue;
      }
      if(!item||item.name===marks.at(-1)?.name)continue;
      if(item.isHeader&&i>0)continue;
      let name=item.name;
      const parsed=name.match(/^(Lesson|Unit|Chapter) (\d+)$/);
      if(parsed&&next?.isHeader&&next.name!==name){
        const part=parsed[1]+' ';
        const prev=marks.at(-1)?.name,after=candidates[i+2]?.name;
        const verified=Number(next.name.slice(part.length));
        // Never insert a chapter on numbering alone. Require two adjacent headings
        // and a page header agreeing independently with the reading.
        if(next.name.startsWith(part)&&verified>0&&prev===part+(verified-1)&&after===part+(verified+1))name=next.name;
      }
      marks.push({name,n:item.n,y:null,...(item.name!==name?{corrected:true}:{} )});
    }
    return marks;
  }
  // English reading mode is optional. The complete transcription remains in memory for review.
  function english(rows){
    const output=[];
    let buffer='',prev=null;
    const marked=rows.some(r=>heading(r));
    const listen=rows.find(r=>r.top<.20&&/listen to (?:the|this)|tape and answer the/i.test(r.text));
    const notes=rows.some(r=>r.top<.20&&/new words and expressions|notes on the text|written exercises|生词和短语|课文注释/i.test(r.text));
    const flush=()=>{
      if(!buffer)return;
      const content=buffer.replace(/^[^A-Za-z“‘"']+/,'').trim();
      if(/[a-z]{2}/.test(content)&&content.length<2900&&!(content.length<5&&!/[!?.]$/.test(content)))output.push({...prev,text:content});
      buffer='';
    };
    for(const row of rows){
      let text=row.text;
      if(heading(row)||row.top>.969||/^contents\b/i.test(text))continue;
      if((marked||listen)&&row.top<.095)continue;
      if(listen&&row.top<Math.min(.185,listen.top+.048))continue;
      if(/[\u3400-\u9fff]/.test(text)||/https?:|www\.|_{2,}|[=~]|[|/\\]{2,}/i.test(text))continue;
      if(notes&&(!/[.!?]$/.test(text)||/^(new words|notes on|written|[a-z][. ]+(?:copy|answer|read|write|complete)|example)/i.test(text)))continue;
      if(/^(?:\d+[. ]*)?(?:[A-Z][A-Z. '-]{1,20}[:：]?)$/.test(text)||!/[a-z]{2}/.test(text))continue;
      text=text.replace(/^[\s\d.)\-]*(?:[A-Z][A-Z. '-]{0,25}[:：]\s*)?/,'').replace(/[,:;]?\s+\d+\s*$/,'')
        .replace(/([.!?])[\s:;,]+$/,'$1').replace(/(^|\s)\[(?=\s|am\b)/g,'$1I').replace(/\bIam\b/g,'I am').replace(/\bitis\b/g,'it is').trim();
      if(!text||row.score<37)continue;
      if(prev&&(row.top-prev.top>.055||row.top-prev.top<.007||buffer.length+text.length>=2800))flush();
      buffer+=(buffer?' ':'')+text;prev=row;
      if(/[.!?][’”"')\]]*$/.test(text))flush();
    }
    flush();return output;
  }
  function prepare(book){
    const min=book.scope.from;
    const intro=book.pages[0]?.rows.some(r=>/^contents\b|目录/i.test(r.text));
    book.start=intro&&book.guessed&&book.marks[0]?.n>min?book.marks[0].n:min;
    const boundaries=new Set(book.marks.map(m=>m.n));
    let hasBody=false,extra=false;
    for(const p of book.pages){
      if(boundaries.has(p.n)){hasBody=false;extra=false}
      if(book.guessed&&book.marks.length&&p.rows.some(r=>r.top<.13&&/^(?:append\s*ix\b|附录|can you do this test\b|综合测试)/i.test(r.text)))extra=true;
      if(!p.ocr)continue;
      const notes=p.rows.some(r=>r.top<.22&&/notes on the text|new words and expressions|written exercises|生词和短语|书面练习/i.test(r.text));
      const practice=p.rows.some(r=>/written exercises|书面练习/i.test(r.text));
      const filtered=english(p.rows);
      p.reading=extra||notes&&hasBody&&!practice?[]:filtered;
      p.supplement=extra;
      if(!notes&&filtered.length>=2)hasBody=true;
    }
    book.adjusted=book.marks.filter(m=>m.corrected).map(m=>m.n);
    book.preferReading=book.pages.some(p=>p.reading?.length>=2)&&book.marks.length>0;
    return book;
  }
  async function raster(page,maxSide,signal){
    const base=page.getViewport({scale:1}),scale=Math.min(4,maxSide/Math.max(base.width,base.height));
    const view=page.getViewport({scale});
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(view.width);canvas.height=Math.ceil(view.height);
    const ctx=canvas.getContext('2d',{alpha:false});
    const job=page.render({canvasContext:ctx,viewport:view,background:'#ffffff'});
    const stop=()=>job.cancel();
    signal.addEventListener('abort',stop,{once:true});
    try{
      await job.promise;signal.throwIfAborted();
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!image)throw error('本页图片过大，浏览器无法处理。');
      return {image,dpi:Math.min(360,Math.max(120,Math.round(72*scale)))};
    }finally{
      signal.removeEventListener('abort',stop);
      canvas.width=canvas.height=1;
      page.cleanup();
    }
  }
  function check(from,to,total){
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||from>to||to>total)throw error('请填写 1 到 '+total+' 之间的起止页码，结束页不能小于起始页。');
  }
  async function recognize(file,base,{from,to,lang,signal,progress,stopped=()=>false}){
    check(from,to,base.total);
    const length=to-from+1;
    progress(0,length,'正在加载本机识别组件…');
    const engine=await makeEngine(lang,signal);
    try{
      return await TingBook.scan(file,{signal,visit:async doc=>{
        const pages=[],blank=[],bad=[];
        let end=from;
        for(let n=from;n<=to;n++){
          if(n>from&&stopped())break;
          signal.throwIfAborted();
          progress(n-from,length,'识别第 '+n+' 页　·　已完成 '+(n-from)+' / '+length);
          const existing=base.pages[n-1];
          if(existing?.rows.length)pages.push(existing);
          else {
            try{
              const {image,dpi}=await raster(await doc.getPage(n),2480,signal);
              signal.throwIfAborted();
              const rows=decode(await engine.read(await image.arrayBuffer(),dpi));
              if(!rows.length)blank.push(n);
              pages.push({n,view:[0,0,1000,1000],rows,ocr:true});
            }catch(e){
              signal.throwIfAborted();if(e?.name==='OCRException')throw e;
              bad.push(n);pages.push({n,rows:[],view:[0,0,1000,1000]});
            }
          }
          end=n;
          progress(n-from+1,length,'已识别 '+(n-from+1)+' / '+length+' 页');
        }
        signal.throwIfAborted();
        if(!pages.some(p=>p.rows.length))throw error('这些页面没有识别到文字。请选择有清晰正文的页面，或改用粘贴文本。');
        const guessed=headings(pages);
        const marks=base.marks.length>=2?base.marks:guessed;
        return prepare({total:base.total,pages,blank,bad,marks,scope:{from,to:end},ocr:true,guessed:marks===guessed});
      }});
    }finally{engine.dispose()}
  }
  return {recognize,raster,prepare,decode,english,headings,heading,check};
});
