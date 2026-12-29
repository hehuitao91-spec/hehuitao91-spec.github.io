/* Text, subtitle, vocabulary and local document readers. No external requests. */
(function (root) {
  'use strict';
  const docExt = ['txt','md','csv','tsv','srt','vtt','lrc','docx','pdf','epub'];
  const soundExt = ['mp3','wav','m4a','ogg','oga','opus','aac','flac','webm','mp4'];
  const ext = name => name.split('.').pop().toLowerCase();
  const stem = name => name.replace(/\.[^.]+$/, '').trim();
  const clean = s => String(s ?? '').replace(/\u0000/g,'').replace(/\s+/g,' ').trim();
  const han = s => /[\u3400-\u9fff]/u.test(s);
  const pair = (en, zh='') => ({en:clean(en), zh:clean(zh)});
  const SEP = /(?:\s*[|｜\t]\s*|\s+[-—–]\s+(?=[\u3400-\u9fff]))/u;
  const named = {amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '};
  const caption = s => clean(s.replace(/<[^>\n]*>/g,'').replace(/\{\\[^}]+\}/g,'').replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_,k)=>named[k]));
  function clock(code) {
    if (typeof code === 'number') return code;
    const token=String(code).trim().replace(',','.');
    if (!/^(?:\d+:){0,2}\d+(?:\.\d+)?$/.test(token)) return NaN;
    const parts=token.split(':').map(Number);
    if (parts.slice(1).some(n=>n>=60)) return NaN;
    return parts.reduce((n,t)=>n*60+t,0);
  }
  function stamp(time,exact=false){
    const ms=Math.max(0,Math.round((Number(time)||0)*1000)), s=Math.floor(ms/1000);
    const n=x=>('0'+x).slice(-2);
    return (s>=3600?Math.floor(s/3600)+':'+n(Math.floor(s/60)%60):Math.floor(s/60))+':'+n(s%60)+(exact?'.'+String(ms%1000).padStart(3,'0'):'');
  }
  function separate(s) {
    if (SEP.test(s)) {
      const [a,...rest]=s.split(SEP);
      return han(a)&&!han(rest.join(' ')) ? pair(rest.join(' '),a) : pair(a,rest.join(' | '));
    }
    const firstHan=s.search(/[\u3400-\u9fff]/u);
    if(firstHan>0){
      const left=s.slice(0,firstHan).replace(/[,，:：\s]+$/u,'').trim();
      if(/[A-Za-z]/.test(left))return pair(left,s.slice(firstHan));
    }
    return pair(s);
  }
  function sentences(s) {
    const parts=[];
    let start=0;
    for(const match of s.matchAll(/[.!?。？！]+[”’"')\]]*(?=\s|$)/gu)){
      const end=match.index+match[0].length, chunk=s.slice(start,end).trim();
      if (/(?:\b(?:mr|ms|mrs|dr|st|e\.g|i\.e|prof|vs|etc|[a-z])\.|(?:\b[A-Za-z]\.){2,})$/i.test(chunk) && end<s.length) continue;
      if (chunk) parts.push(chunk);
      start=end;
    }
    const tail=s.slice(start).trim();
    if (tail) parts.push(tail);
    return parts;
  }
  function plain(text,byLine=false) {
    const list=text.split(/\r?\n/).map(s=>s.trim().replace(/^#{1,6}\s+/,'').replace(/^\s*[-*•]\s+/,'')).filter(Boolean);
    const out=[];
    if(/^(?:en|english|word|单词|英文|英语|原文)\s*[,，|｜\t]\s*(?:zh|chinese|meaning|translation|中文|汉语|释义|译文|翻译)$/i.test(list[0]||''))list.shift();
    for (let i=0; i<list.length; i++){
      const row=separate(list[i]);
      if (!row.en && !row.zh) continue;
      if (!row.zh && /[A-Za-z]/.test(row.en) && !han(row.en) && han(list[i+1]||'') && !/^[A-Za-z]/.test(list[i+1]) && !SEP.test(list[i+1])) {
        row.zh=clean(list[++i]);
      }
      if (row.zh || byLine || han(row.en)) out.push(row);
      else out.push(...sentences(row.en).map(s=>pair(s)));
    }
    return out;
  }
  function cueLines(raw) {
    const rows=raw.map(caption).filter(Boolean);
    if (rows.length===1) return separate(rows[0]);
    const en=rows.filter(t=>!han(t)),zh=rows.filter(han);
    return en.length ? pair(en.join(' '),zh.join(' ')) : pair(zh.join(' '));
  }
  function subtitles(text) {
    const list=text.replace(/^\uFEFF/,'').replace(/\r/g,'').split('\n');
    const stampLine=/^\s*((?:\d+:)?\d{1,3}:\d\d(?:[,.]\d+)?)\s*-->\s*((?:\d+:)?\d{1,3}:\d\d(?:[,.]\d+)?)(?:\s.*)?$/;
    const out=[];
    for (let i=0;i<list.length;i++) {
      const m=list[i].match(stampLine);
      if (!m) continue;
      const start=clock(m[1]),end=clock(m[2]),body=[];
      while(i+1<list.length&&list[i+1].trim()&&!stampLine.test(list[i+1])&&!(/^\d+$/.test(list[i+1])&&stampLine.test(list[i+2]||'')))body.push(list[++i]);
      const line=cueLines(body);
      if(!Number.isFinite(start)||!(end>start)) throw Error('字幕时间有误，请检查第 '+(out.length+1)+' 条字幕。');
      if(line.en)out.push({...line,start,end});
    }
    if (list.filter(s=>s.includes('-->')).length!==list.filter(s=>stampLine.test(s)).length) throw Error('有无法识别的字幕时间，请检查原文件。');
    return out;
  }
  function lyrics(text) {
    const out=[], offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
    for(const raw of text.split(/\r?\n/)){
      const re=/\[(\d+:\d\d(?:[.:]\d+)?)\]/g, line=caption(raw.replace(re,''));
      if(!line) continue;
      for (const m of raw.matchAll(re)){
        const t=clock(m[1].replace(/^(\d+:\d\d):/,'$1.'));
        if (Number.isFinite(t))out.push({...separate(line),start:Math.max(0,t-offset)});
      }
    }
    return out;
  }
  function mergeCues(list){
    const out=[];
    for (const l of list.sort((a,b)=>a.start-b.start)) {
      const prev=out.at(-1);
      if(prev && prev.start===l.start){
        Object.assign(prev,cueLines([prev.en,prev.zh,l.en,l.zh]));
        if(l.end)prev.end=Math.max(prev.end||0,l.end);
      }else out.push(l);
    }
    return out;
  }
  function csv(text,delimiter=',') {
    const table=[], data=text.replace(/\r\n?/g,'\n')+'\n';
    let row=[],field='',quoted=false;
    for(let i=0;i<data.length;i++){
      const c=data[i];
      if (c==='"'&&(quoted||!field)) {
        if(quoted&&data[i+1]==='"'){field+='"';i++}
        else quoted=!quoted;
      } else if(!quoted&&(c===delimiter||c==='\n')){
        row.push(clean(field));field='';
        if(c==='\n'){if(row.some(Boolean))table.push(row);row=[]}
      }else field+=c;
    }
    if(quoted)throw Error('CSV 有未闭合的引号，请检查文件。');
    if(/^(?:en|english|word|sentence|单词|英文|英语|原文)$/i.test(table[0]?.[0]||'')&&/^(?:zh|chinese|meaning|translation|中文|汉语|释义|译文|翻译)$/i.test(table[0]?.[1]||''))table.shift();
    return table.map(r=>pair(r[0],r[1])).filter(r=>r.en);
  }
  function validate(lines){
    if (!lines.length) throw Error('没有读到课文，请检查文件，或直接粘贴文本。');
    if(lines.length>2500)throw Error('每篇最多 2500 句，请分成几篇再导入。');
    if(lines.some(l=>!l.en||l.en.length>3000||l.zh.length>3000))throw Error('有空白或过长的句子，请检查分行。每句最多 3000 字。');
    return lines;
  }
  function parse(text,type='txt',byLine=false){
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
    if(text.length>1000000)throw Error('文本过长，请分成几篇导入。');
    const timed=['vtt','srt'].includes(type)||/\d:\d\d(?:[.,]\d+)?\s*-->/.test(text);
    if(timed) return validate(mergeCues(subtitles(text)));
    if(type==='lrc'||/^\[\d+:\d\d[.:\]]/m.test(text)) return validate(mergeCues(lyrics(text)));
    if(type==='csv'||type==='tsv'){
      const first=text.split('\n',1)[0];
      const sep=type==='tsv'||(!first.includes(',')&&first.includes('\t'))?'\t':!first.includes(',')&&first.includes('，')?'，':',';
      return validate(csv(text,sep));
    }
    return validate(plain(text,byLine));
  }
  function timeline(lines,duration){
    if(!lines.length || !Number.isFinite(duration) || duration<=0)return {cues:[],kind:'none'};
    const timed=lines.every((l,i)=>Number.isFinite(l.start)&&l.start>=0&&l.start<duration&&(!i||l.start>lines[i-1].start));
    if(timed) return {kind:'timed',cues:lines.map((l,i)=>({start:l.start,end:Math.min(l.end>l.start?l.end:duration,lines[i+1]?.start??duration)}))};
    const weights=lines.map(l=>Math.max(2,(l.en.match(/[a-z0-9’'-]+|[\u3400-\u9fff]/gi)||[]).length+1));
    const total=weights.reduce((a,b)=>a+b,0);
    let n=0;
    const cues=weights.map(w=>{const start=duration*n/total;n+=w;return {start,end:duration*n/total}});
    return {kind:lines.some(l=>l.start!=null)?'mismatch':'estimate',cues};
  }
  function locate(cues,time){
    let lo=0, hi=cues.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(cues[mid].start<=time)lo=mid+1;else hi=mid}
    return Math.max(0,lo-1);
  }
  const normalize = text=>text.normalize('NFKC').toLowerCase().replace(/[’‘']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const cache=new Map();
  function script(path){
    if(!cache.has(path))cache.set(path,new Promise((ok,fail)=>{
      const s=document.createElement('script'),embedded=document.getElementById('offline:'+path);
      let url;
      if(embedded){
        const bytes=Uint8Array.from(atob(embedded.textContent),c=>c.charCodeAt(0));
        url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
      }
      s.src=url||path;
      s.onload=()=>{if(url)URL.revokeObjectURL(url);ok()};
      s.onerror=()=>{if(url)URL.revokeObjectURL(url);cache.delete(path);fail(Error('未找到本地读取组件，请先完整解压体验包。'))};
      document.head.append(s);
    }));
    return cache.get(path);
  }
  async function docx(file){
    await script('vendor/jszip.min.js');
    let part;
    try{part=(await JSZip.loadAsync(file)).file('word/document.xml')}catch{}
    if(!part)throw Error('无法打开该 Word 文件，请另存为未加密的 DOCX。');
    if(part._data.uncompressedSize>12000000)throw Error('Word 文档内容较大，请分篇导入。');
    const xml=await part.async('string');
    if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('请改用普通 Word 文档。');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    if(doc.querySelector('parsererror'))throw Error('Word 文档结构不完整。');
    const paras=Array.from(doc.getElementsByTagNameNS('*','p'));
    return paras.map(p=>Array.from(p.getElementsByTagNameNS('*','*')).map(el=>el.localName==='t'?el.textContent:el.localName==='tab'?'\t':el.localName==='br'?'\n':'').join('')).join('\n');
  }

  function epubBlocks(html){
    let doc=new DOMParser().parseFromString(html,'application/xhtml+xml');
    if(doc.querySelector('parsererror'))doc=new DOMParser().parseFromString(html,'text/html');
    doc.querySelectorAll('script,style,svg,img,nav,header,footer').forEach(el=>el.remove());
    const blocks=Array.from(doc.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,td,th,figcaption'))
      .filter(el=>!el.querySelector('p,li,blockquote,pre,td,th'));
    const texts=[];
    for(const el of blocks){
      const text=clean(el.textContent);
      if(text&&text!==texts[texts.length-1])texts.push(text);
    }
    if(!texts.length){
      for(const line of String(doc.body?.textContent||'').split(/\n+/)){
        const text=clean(line);
        if(text&&text!==texts[texts.length-1])texts.push(text);
      }
    }
    const heading=clean(doc.querySelector('h1,h2')?.textContent||'');
    return {heading,texts};
  }
  async function epub(file){
    await script('vendor/jszip.min.js');
    let zip;
    try{zip=await JSZip.loadAsync(file)}catch{}
    if(!zip)throw Error('无法打开该 EPUB，请确认文件完整且未加密。');
    const xmlOf=async entry=>{
      const text=await entry.async('string');
      if(/<!DOCTYPE[^>]*\[|<!ENTITY/i.test(text))throw Error('EPUB 结构不完整。');
      const doc=new DOMParser().parseFromString(text,'application/xml');
      if(doc.querySelector('parsererror'))throw Error('EPUB 结构不完整。');
      return doc;
    };
    const container=zip.file('META-INF/container.xml');
    if(!container)throw Error('这不是标准的 EPUB 文件，请检查后重试。');
    const opfPath=(await xmlOf(container)).getElementsByTagNameNS('*','rootfile')[0]?.getAttribute('full-path');
    const opfEntry=opfPath&&zip.file(opfPath);
    if(!opfEntry)throw Error('EPUB 目录损坏，找不到书籍内容。');
    const opf=await xmlOf(opfEntry);
    const base=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')+1):'';
    const resolve=href=>{
      let path=String(href||'').split('#')[0];
      try{path=decodeURIComponent(path)}catch{}
      const parts=(base+path).split('/'),out=[];
      for(const part of parts){
        if(part==='..')out.pop();
        else if(part&&part!=='.')out.push(part);
      }
      return out.join('/');
    };
    const items=new Map();
    for(const item of opf.getElementsByTagNameNS('*','item')){
      items.set(item.getAttribute('id'),{href:item.getAttribute('href')||'',
        type:item.getAttribute('media-type')||'',props:item.getAttribute('properties')||''});
    }
    const bookTitle=clean(opf.getElementsByTagNameNS('*','title')[0]?.textContent||'').slice(0,120);
    // Chapter names from the EPUB3 nav document or the EPUB2 NCX, when present.
    const names=new Map();
    for(const item of items.values()){
      const entry=zip.file(resolve(item.href));
      if(!entry)continue;
      try{
        if(/\bnav\b/.test(item.props)){
          const doc=new DOMParser().parseFromString(await entry.async('string'),'text/html');
          for(const a of doc.querySelectorAll('a[href]')){
            const key=resolve(a.getAttribute('href')),name=clean(a.textContent);
            if(name&&!names.has(key))names.set(key,name.slice(0,110));
          }
        }else if(item.type==='application/x-dtbncx+xml'){
          const doc=await xmlOf(entry);
          for(const point of doc.getElementsByTagNameNS('*','navPoint')){
            const name=clean(point.getElementsByTagNameNS('*','text')[0]?.textContent||'');
            const src=point.getElementsByTagNameNS('*','content')[0]?.getAttribute('src');
            const key=src&&resolve(src);
            if(name&&key&&!names.has(key))names.set(key,name.slice(0,110));
          }
        }
      }catch{/* A broken table of contents should not block the book itself. */}
    }
    const spine=opf.getElementsByTagNameNS('*','spine')[0];
    const refs=spine?Array.from(spine.getElementsByTagNameNS('*','itemref')):[];
    if(!refs.length)throw Error('EPUB 里没有可读的章节。');
    if(refs.length>1000)throw Error('这本书章节太多，请分册导入。');
    const chapters=[];let bytes=0,totalLines=0;
    for(const ref of refs){
      if(ref.getAttribute('linear')==='no')continue;
      const item=items.get(ref.getAttribute('idref'));
      if(!item||!/xhtml|html/.test(item.type)||/\bnav\b/.test(item.props))continue;
      const path=resolve(item.href),entry=zip.file(path);
      if(!entry)continue;
      bytes+=entry._data.uncompressedSize;
      if(bytes>24000000)throw Error('这本书正文较大，请分册导入。');
      const {heading,texts}=epubBlocks(await entry.async('string'));
      if(!texts.length)continue;
      const lines=plain(texts.join('\n'));
      // Skip cover / title pages that carry no readable sentences.
      if(lines.length<2&&texts.join(' ').length<80)continue;
      totalLines+=lines.length;
      if(totalLines>30000)throw Error('这本书太长，请分册导入。');
      chapters.push({title:(names.get(path)||heading||'第 '+(chapters.length+1)+' 章').slice(0,110),lines});
    }
    if(!chapters.length)throw Error('没有读到正文。这本 EPUB 可能带 DRM 加密，请改用未加密的版本。');
    return {title:bookTitle,chapters};
  }
  async function read(file){
    const type=ext(file.name);
    if(!docExt.includes(type))throw Error('暂不支持这种文档，请改用 TXT、DOCX、PDF 或 EPUB。');
    if(type==='pdf'){
      const book=await TingBook.scan(file);
      return book.pages.map(p=>p.rows.map(r=>r.text).join('\n')).join('\n');
    }
    if(file.size>(type==='epub'?50:type==='docx'?30:3)*1024*1024)throw Error('文档过大，请拆分后再试。');
    if(type==='docx')return docx(file);
    if(type==='epub'){
      const book=await epub(file);
      return book.chapters.map(c=>c.title+'\n'+c.lines.map(l=>l.en+(l.zh?' | '+l.zh:'')).join('\n')).join('\n');
    }
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(bytes[0]===255&&bytes[1]===254)return new TextDecoder('utf-16le').decode(bytes);
    if(bytes[0]===254&&bytes[1]===255)return new TextDecoder('utf-16be').decode(bytes);
    try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes)}
    catch{return new TextDecoder('gb18030').decode(bytes)}
  }
  function group(files){
    const docs=[],sounds=[];
    if(!files.length)throw Error('请选择文件。');
    if(files.length>60)throw Error('每次最多选择 60 个文件。');
    for(const f of files){
      const type=ext(f.name);
      if(!f.size)throw Error(f.name+' 是空文件。');
      if(soundExt.includes(type)){
        if(f.size>150*1024*1024)throw Error('每段音频请控制在 150 MB 以内。');
        sounds.push(f);
      }else if(docExt.includes(type))docs.push(f);
      else throw Error('暂不支持 '+f.name+'。请选课文、字幕或音频。');
    }
    const result=docs.map(doc=>{
      const index=sounds.findIndex(f=>stem(f.name).toLowerCase()===stem(doc.name).toLowerCase());
      const sound=index>=0?sounds.splice(index,1)[0]:docs.length===1&&sounds.length===1?sounds.shift():null;
      return {doc,sound};
    });
    return [...result,...sounds.map(sound=>({doc:null,sound}))];
  }
  function vocabulary(lines,dict=[]){
    const found=new Map(), seenZh=new Set(),words=new Set();
    for(const l of lines){
      const en=l.en.trim().replace(/[.!?]+$/,'');
      if(/^[a-z]+(?:['’-][a-z]+)*$/i.test(en)&&en.length<=48&&l.zh&&l.zh.length<=48&&han(l.zh))found.set(en.toLowerCase(),{en,zh:l.zh});
      for(const t of en.toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g)||[])words.add(t);
    }
    for(const {en,zh} of dict){const k=en.toLowerCase();if(words.has(k)&&!found.has(k))found.set(k,{en,zh})}
    return [...found.values()].filter(w=>{if(seenZh.has(w.zh))return false;seenZh.add(w.zh);return true}).slice(0,500);
  }
  const api={textRows:plain,docExt,soundExt,stem,ext,clock,stamp,parse,validate,normalize,read,epub,group,timeline,locate,script,vocabulary};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.TingFormats=api;
})(globalThis);
