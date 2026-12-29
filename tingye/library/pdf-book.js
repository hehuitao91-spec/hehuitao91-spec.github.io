/* Local PDF import. Keep only text and bookmark positions while the preview is open. */
(function(root,factory){
  if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./formats.js'));
  else root.TingBook=factory(root.TingFormats);
})(globalThis,function(F){
  'use strict';
  const MAX_ROWS=360, block=262144;
  const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
  const label=(a,b,unit='页')=>a===b?'第 '+a+' '+unit:'第 '+a+'–'+b+' '+unit;
  const title=text=>{
    const clean=String(text||'').trim().replace(/\s+/g,' ');
    const m=clean.match(/^(\d{1,4})(?:[\s、,，&+–—~-]+(\d{1,4}))?$/);
    return (m?'第 '+m[1]+(m[2]?'–'+m[2]:'')+' 课':clean).slice(0,110);
  };
  // Destinations can point to different heights on one page.
  async function bookmarks(doc,signal){
    const marks=[],pages=new Map();
    const stack=Array.from(await doc.getOutline().catch(()=>null)||[]).reverse();
    while(stack.length){
      signal?.throwIfAborted();
      const item=stack.pop();
      if(item.items?.length)stack.push(...item.items.slice().reverse());
      if(!item.dest||!item.title?.trim())continue;
      try{
        const dest=typeof item.dest==='string'?await doc.getDestination(item.dest):item.dest;
        if(!Array.isArray(dest)||!dest.length)continue;
        const ref=dest[0],key=typeof ref==='number'?ref:ref.num+'_'+ref.gen;
        if(!pages.has(key))pages.set(key,typeof ref==='number'?ref+1:1+await doc.getPageIndex(ref));
        const n=pages.get(key);
        if(n<1||n>doc.numPages)continue;
        const kind=dest[1]?.name, y=kind==='XYZ'?dest[3]:['FitH','FitBH'].includes(kind)?dest[2]:kind==='FitR'?dest[5]:null;
        marks.push({n,y:Number.isFinite(y)?y:null,name:title(item.title)});
      }catch{/* Ignore an invalid link without discarding text on the page. */}
    }
    marks.sort((a,b)=>a.n-b.n||(b.y??1e7)-(a.y??1e7));
    return marks.filter((m,i)=>!i||m.n!==marks[i-1].n||m.y!==marks[i-1].y);
  }
  // Text extraction order is often unrelated to the page layout. Group by baseline
  // and only join nearby runs, so two columns don't become one long sentence.
  function pageRows(items,view){
    const [x0,y0,x1,y1]=view, width=x1-x0, height=y1-y0;
    const runs=[];
    for(const it of items){
      if(!it.str?.trim()||!it.transform)continue;
      const x=it.transform[4],y=it.transform[5],size=Math.max(1,Math.abs(it.height||it.transform[3]||9));
      const text=it.str.normalize('NFKC').replace(/\u0000/g,'').trim();
      if(!text)continue;
      if(/^[—–-]?\s*\d{1,5}\s*[—–-]?$/.test(text)&&size<18&&(y<y0+.05*height||y>y1-.04*height))continue;
      runs.push({x,y,size,right:x+Math.abs(it.width||0),text});
    }
    runs.sort((a,b)=>b.y-a.y||a.x-b.x);
    const groups=[];
    for(const run of runs){
      const last=groups.at(-1);
      if(!last||Math.abs(last[0].y-run.y)>Math.max(1.3,Math.min(run.size,last[0].size)*.22))groups.push([run]);
      else last.push(run);
    }
    const rows=[];
    for(const group of groups){
      group.sort((a,b)=>a.x-b.x);
      let row=null;
      for(const r of group){
        const gap=row?r.x-row.right:0;
        if(!row||gap>Math.max(r.size*1.65,width*.026)||gap<-r.size*2){
          row={...r};rows.push(row);
        }else{
          if(r.text===row.text&&Math.abs(r.x-row.x)<1)continue;
          const space=gap>r.size*.12&&!/^[.,!?;:’')\]]/.test(r.text)&&!(/[\u3400-\u9fff]$/.test(row.text)&&/^[\u3400-\u9fff]/.test(r.text));
          row.text+=(space?' ':'')+r.text;
          row.right=Math.max(r.right,row.right);row.size=Math.max(row.size,r.size);
        }
      }
    }
    return rows.map(r=>({text:r.text,y:r.y,size:r.size}));
  }
  async function scan(file,{signal,onProgress=()=>{},visit}={}){
    signal?.throwIfAborted();
    // A transport destroyed while PDF.js is still opening can leave task.promise
    // pending. Return control immediately, then clean up at the next read boundary.
    let interrupt;
    const stopped=new Promise((_,reject)=>{interrupt=reject});
    const cancel=()=>interrupt(signal.reason);
    signal?.addEventListener('abort',cancel,{once:true});
    try{
      return await Promise.race([readLocal(file,signal,onProgress,interrupt,visit),stopped]);
    }finally{signal?.removeEventListener('abort',cancel)}
  }
  async function readLocal(file,signal,onProgress,interrupt,visit){
    await F.script('vendor/pdf.worker.js');await F.script('vendor/pdf.js');
    let task,failedRead=false,range;
    const readChunk=async(start,end)=>new Uint8Array(await file.slice(start,end).arrayBuffer());
    const failRead=()=>{
      if(failedRead)return;
      failedRead=true;interrupt(Error('文件读取中断，请检查原文件后重新选择。'));
      range?.abort();task?.destroy().catch(()=>{});
    };
    try{
      signal?.throwIfAborted();
      const options={useWorkerFetch:false,isEvalSupported:false,useWasm:false,isOffscreenCanvasSupported:false,
        disableFontFace:true,enableXfa:false,useSystemFonts:false,verbosity:0};
      if(file.size>block*4){
        // Use local Blob slices. Never convert a large PDF to a base64 data URL.
        let stopped=false;
        class LocalRanges extends pdfjsLib.PDFDataRangeTransport {
          async requestDataRange(start,end){
            if(stopped)return;
            try{const bytes=await readChunk(start,end);if(!stopped)this.onDataRange(start,bytes)}
            catch{if(!stopped)failRead()}
          }
          abort(){stopped=true}
        }
        range=new LocalRanges(file.size,await readChunk(0,block));
        Object.assign(options,{range,rangeChunkSize:block,disableAutoFetch:true,disableStream:true});
      }else options.data=await readChunk(0,file.size);
      signal?.throwIfAborted();
      task=pdfjsLib.getDocument(options);
      const doc=await task.promise;
      signal?.throwIfAborted();
      if(visit)return await visit(doc);
      onProgress(0,doc.numPages);
      const marks=await bookmarks(doc,signal),pages=[],bad=[],blank=[];
      let lastUpdate=performance.now();
      for(let n=1;n<=doc.numPages;n++){
        signal?.throwIfAborted();
        let page,rows=[],view;
        try{
          page=await doc.getPage(n);view=page.view;
          const items=(await page.getTextContent()).items;
          rows=pageRows(items,view);
          if(!rows.length)blank.push(n);
        }catch(e){
          if(signal?.aborted||failedRead)throw e;
          bad.push(n);
        }finally{page?.cleanup()}
        signal?.throwIfAborted();
        pages.push({n,rows,view});
        if(n===1||n===doc.numPages||n%12===0||performance.now()-lastUpdate>42){
          onProgress(n,doc.numPages);await tick();lastUpdate=performance.now();
        }
      }
      signal?.throwIfAborted();
      if(bad.length===doc.numPages)throw Error('BROKEN_PDF');
      return {pages,marks,bad,blank,total:doc.numPages};
    }catch(e){
      signal?.throwIfAborted();
      if(e?.name==='OCRException')throw e;
      if(e?.name==='PasswordException')throw Error('这份 PDF 需要密码。请使用你有权限打开的未加密副本。');
      if(e instanceof RangeError)throw Error('浏览器内存不足，建议在电脑浏览器中打开这份 PDF。');
      throw Error(failedRead?'文件读取中断，请检查原文件后重新选择。':'无法读取这个 PDF，请检查加密或损坏情况，也可直接粘贴文本。');
    }finally{
      range?.abort();
      if(task&&!task.destroyed)await task.destroy().catch(()=>{});
    }
  }
  function divideLong(raw){
    const result=[];
    while(raw.length>2800){
      let at=raw.lastIndexOf(' ',2800);
      if(at<1400)at=2800;
      if(/[\ud800-\udbff]/.test(raw[at-1]))at--;
      result.push(raw.slice(0,at));raw=raw.slice(at).trimStart();
    }
    if(raw)result.push(raw);
    return result;
  }
  function sectionText(rows,onlySentences){
    const lines=[];
    for(const r of rows){
      let s=r.text;
      if(onlySentences){
        s=s.replace(/^(?:\(?\d{1,3}[.)、]?\s+)?(?:[A-Z]{1,3}\s*[:：]\s*)?/,'').replace(/^=\s*/,'').trim();
        if(!/[A-Za-z]/.test(s)||/^[\/\[][^\/\]]+[\/\]]$/.test(s))continue;
      }
      lines.push(...divideLong(s));
    }
    // Text from disjoint blocks should not be treated as a translation pair.
    const parsed=F.textRows(lines.join('\n')).filter(l=>l.en);
    if(!onlySentences)return parsed;
    return parsed.filter(l=>{
      const en=l.en.replace(/^\W+/,'').trim(),words=en.match(/[a-z]+(?:['’\-][a-z]+)*/gi)||[];
      if(!words.length||/[\u3400-\u9fff]/.test(en)||/https?:\/\/|www\.|_{2,}|\.{3,}/i.test(en))return false;
      return words.length>=2&&!/\s(?:n|v|adj|adv|vt|vi|prep|conj|pron|art|pl|num|aux)\.$/i.test(en)&&/[.!?]["”')\]]*$/.test(en);
    });
  }
  function build(book,{from=book.scope?.from||1,to=book.scope?.to||book.total,mode=book.marks.length>=(book.guessed?1:2)?'outline':'pages',step=Math.min(10,book.total),sentences=false,reading=false}={}){
    if(book.scope&&(from<book.scope.from||to>book.scope.to))throw Error('请在已识别范围内选择页码，或返回重新选择识别范围。');
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<1||to>book.total||to<from)throw Error('请输入 1 到 '+book.total+' 之间的有效起止页码。');
    if(!Number.isInteger(step)||step<1||step>book.total)throw Error('每节页数应在 1 到 '+book.total+' 之间。');
    const outline=mode==='outline'&&book.marks.length>=(book.guessed?1:2);
    const units=[],chapters=outline?book.marks:[],seen=[];
    let position=-1,unit=null;
    for(const page of book.pages){
      const n=page.n;
      if(n<from||n>to)continue;
      const pageGroups=[];
      while(chapters[position+1]?.n<n)position++;
      for(const row of (reading?page.reading??page.rows:page.rows)){
        while(position+1<chapters.length){
          const mark=chapters[position+1];
          if(mark.n>n)break;
          // A destination at the top of a page should include the heading itself.
          if(mark.n===n&&mark.y!==null&&mark.y<page.view[3]-(page.view[3]-page.view[1])*.08&&row.y>mark.y+2)break;
          position++;
        }
        const key=outline?position:Math.floor((n-from)/step);
        if(outline&&row.size>17&&title(row.text)===chapters[position]?.name)continue;
        if(pageGroups.at(-1)?.key!==key)pageGroups.push({key,rows:[]});
        pageGroups.at(-1).rows.push(row);
      }
      for(const g of pageGroups){
        const parsed=sectionText(g.rows,sentences);
        if(!parsed.length)continue;
        seen.push(n);
        if(!unit||unit.key!==g.key){
          unit={key:g.key,name:outline?(chapters[g.key]?.name||'前言'):'',parts:[]};units.push(unit);
        }
        for(const l of parsed){
          let part=unit.parts.at(-1);
          if(!part||part.lines.length>=MAX_ROWS){
            part={from:n,to:n,lines:[]};unit.parts.push(part);
          }
          part.lines.push(l);part.to=n;
        }
      }
    }
    if(outline&&book.guessed){
      for(const unit of units){
        const chapter=chapters[unit.key];
        if(!chapter||chapter.n<from||chapter.n>to)continue;
        unit.parts[0].from=chapter.n;
        const limit=Math.min(to,(chapters[unit.key+1]?.n||to+1)-1);
        const last=unit.parts.at(-1);
        for(let n=last.to+1;n<=limit;n++){
          const p=book.pages[n-(book.scope?.from||1)];
          if(!p||p.n!==n||reading&&p.supplement)break;
          last.to=n;
        }
      }
    }
    const sections=units.flatMap(u=>u.parts.map((p,i)=>({
      ...p,sectionKey:u.key+'/'+i,title:(u.name||label(p.from,p.to))+(u.parts.length>1?' · '+(i+1)+'/'+u.parts.length:'')
    })));
    return {sections,covered:new Set(seen).size,lines:sections.reduce((s,x)=>s+x.lines.length,0)};
  }
  function overlaps(saved,selected){
    return selected.some(part=>saved.some(old=>old.from<=part.to&&old.to>=part.from));
  }
  return {scan,build,label,title,pageRows,sectionText,MAX_ROWS,overlaps};
});
