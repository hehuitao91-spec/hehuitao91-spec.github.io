'use strict';
/* Import is always staged. No document or audio enters IndexedDB until Save. */
window.TingTransfer=function({$, $$,icon,esc,notify,sheet,player,current,items,audio,save,remove,openLesson}){
  const F=TingFormats,S=TingStorage,B=TingBook;
  let scanning=null,linkValue='',preferred=null;
  const cache={value:'',href:'',strip:true};
  const audioTypes=F.soundExt.map(x=>'.'+x).join(',');
  const docTypes=F.docExt.map(x=>'.'+x).join(',');
  const maxZip=250*1024*1024;
  let drafts=[], at=0, stage='', cleanup=()=>{}, session=0, locked=false, tab='file', pasted='',name='',byLine=false;
  const demoText='The sun is up. | 太阳升起来了。\nMy dog runs to the lake. | 我的小狗跑向湖边。\nWe see a duck and a fish. | 我们看到一只鸭子和一条鱼。\nI share an apple with my brother. | 我和哥哥分吃一个苹果。';
  function close(){
    if(locked){scanning?.abort();return}
    ++session;cleanup();cleanup=()=>{};
    if(sheet.open)sheet.close();
    sheet.innerHTML='';drafts=[];pasted=name=linkValue=cache.value=cache.href='';preferred=null;stage='';
  }
  // A file chooser also bubbles a cancel event. Only the dialog itself can dismiss a draft.
  sheet.oncancel=e=>{if(e.target!==sheet)return;e.preventDefault();close()};
  addEventListener('beforeunload',e=>{
    if(locked && sheet.open){e.preventDefault();e.returnValue=''}
  });
  function show(title,body,foot,small=false){
    cleanup();cleanup=()=>{};
    document.body.classList.remove('drawerOpen');
    $('#main').inert=false;
    if(matchMedia('(max-width:880px)').matches){$('#sidebar').inert=true;$('#libraryToggle').setAttribute('aria-expanded','false')}
    player.pause();
    sheet.className=small?'small':'';
    sheet.innerHTML=`<div class="sheetHead"><h2 id="sheetTitle">${title}</h2><button class="square" aria-label="关闭" id="dismiss">${icon('X')}</button></div><div class="sheetBody">${body}</div><div id="sheetError" role="alert" hidden></div><div class="sheetFoot">${foot}</div>`;
    if(!sheet.open)sheet.showModal();
    $('#dismiss').onclick=close;
    if($('#cancel'))$('#cancel').onclick=close;
    $('.sheetBody').scrollTop=0;
  }
  function message(text){
    if(!sheet.open){notify(text);return}
    $('#sheetError').hidden=!text;$('#sheetError').textContent=text;
  }
  function busy(yes,label='处理中…'){
    locked=yes;
    if(!sheet.open)return;
    sheet.setAttribute('aria-busy',String(yes));
    $('.sheetBody').inert=yes;$('.sheetFoot').inert=yes;
    $('#dismiss').disabled=yes;
    if(yes){message('');sheet.dataset.info=label}
  }
  async function run(action,label){
    if(locked)return;
    const token=session;
    busy(true,label);
    try{await action()}
    catch(e){
      if(e?.name==='AbortError'){message('已取消读取，未保存任何新资料。');return}
      if(token===session)message(e?.name==='QuotaExceededError'?'浏览器剩余空间不足，请先备份，再释放空间。':e?.message||'操作没有完成，请重试。');
    }finally{busy(false)}
  }
  const cancel='<button id="cancel" class="ghost">取消</button>';
  const shield=`<p class="localnote">${icon('ShieldCheck')}仅在本机处理，请使用自己有权使用的资料。</p>`;
  const empty=()=>({title:'',type:'txt',lines:[],sound:null,raw:'',fromFile:'',art:'picnic'});
  function start(files=[]){
    session++;drafts=[];at=0;preferred=null;name=pasted=linkValue=cache.value=cache.href='';byLine=false;tab='file';
    source();if(files.length)drop(files);
  }
  function source(){
    stage='source';preferred=null;
    const isFile=tab==='file',isLink=tab==='link';
    const tabs=`<div class="importTabs"><button data-tab="file" aria-pressed="${isFile}">${icon('FolderOpen')}选择文件</button><button data-tab="paste" aria-pressed="${tab==='paste'}">${icon('ClipboardPaste')}粘贴文本</button><button data-tab="link" aria-pressed="${isLink}">${icon('Link2')}粘贴链接</button></div>`;
    const files=`<input hidden id="chooseFiles" type="file" accept="${docTypes},${audioTypes},.zip" multiple>
      <button id="dropzone"><span class="uploadMark">${icon('FileUp')}</span><b>点击选择文件，或拖到这里</b><span>可以只选课文、只选录音，或一起选</span></button>
      <div class="types">
        <div>${icon('FileText')}<b>课文</b><span>TXT、Word (.docx)、MD</span></div>
        <div>${icon('BookOpenText')}<b>电子书</b><span>PDF 自动分课，EPUB 按章节导入，扫描 PDF 可识别</span></div>
        <div>${icon('Captions')}<b>字幕</b><span>SRT、VTT、LRC，支持时间码</span></div>
        <div>${icon('Headphones')}<b>录音</b><span>MP3、M4A、WAV 等，单段不超过 150 MB</span></div>
        <div>${icon('BookMarked')}<b>词表</b><span>CSV、TSV，前两列为英文和中文</span></div>
      </div>
      <p class="smallTip">同时选中同名课文和录音会自动配对。也可以选择之前导出的听页 ZIP 备份。</p>`;
    const paste=`<div class="pasteHead"><label for="pasteTitle">资料标题</label><button id="tryText" class="link">${icon('Sparkles')}填入示例</button></div>
      <input id="pasteTitle" class="field" maxlength="120" placeholder="例如：周末的小故事" value="${esc(name)}">
      <label for="pasteText" class="fieldTitle">课文内容</label><textarea class="field" id="pasteText" rows="8" spellcheck="false" placeholder="I see a bird. | 我看到一只鸟。&#10;It can fly. | 它会飞。">${esc(pasted)}</textarea>
      <label class="check"><input id="byLine" type="checkbox" ${byLine?'checked':''}>保留原分行，每行一句</label>
      <p class="helpText">可只粘贴英文，也可用竖线分隔中英文，或英文一行、译文一行。下一步可以添加录音。</p>`;
    const link=`<div class="pasteHead"><label for="linkURL">文件直链或课文链接</label><button class="link" id="clearURL">清空</button></div>
      <input id="linkURL" type="url" inputmode="url" class="field" spellcheck="false" autocomplete="off" autocapitalize="none" maxlength="4096" placeholder="粘贴以 https:// 开头的链接" value="${esc(linkValue)}" aria-describedby="linkHint">
      <p class="helpText" id="linkHint">支持 PDF、EPUB、DOCX、文本、字幕和词表直链（最大 100 MB）。YouZack 单课链接可关联本机课文，首次使用请选已有资料或导入正文。</p>
      <section id="pagePanel" hidden aria-label="网页课文"></section>
      <div class="linkDemos"><button id="tryOffline" aria-pressed="false">${icon('BookOpenText')}<span><b>森林学校</b><small>离线模拟 · PDF 3 课</small></span>${icon('ChevronRight')}</button>
      <button id="tryLive" aria-pressed="false">${icon('Globe')}<span><b>彼得兔的故事</b><small>在线示例 · 英文 TXT</small></span>${icon('ChevronRight')}</button></div>
      <div class="smallTip" id="linkInfo" aria-live="polite"></div>`;
    const readButton=`<button class="primary" id="readLink">读取链接${icon('ArrowRight')}</button>`;
    show('导入资料',tabs+(isFile?files:isLink?link:paste),shield+(isFile?'':isLink?readButton:`<button class="primary" id="parsePaste">预览分句${icon('ArrowRight')}</button>`));
    if(isLink)sheet.classList.add('linkSheet');
    for(const b of $$('[data-tab]'))b.onclick=()=>{tab=b.dataset.tab;source()};
    if(isFile){
      $('#dropzone').onclick=()=>$('#chooseFiles').click();
      $('#chooseFiles').onchange=e=>{const files=[...e.target.files];e.target.value='';if(files.length)drop(files)};
    }else if(isLink){
      const input=$('#linkURL'),info=$('#linkInfo'),read=$('#readLink'),L=TingLinks;
      const page=TingPagePicker({$,icon,esc,items,cache,run,message,
        openLesson:id=>{close();openLesson(id)},
        associate:async(lesson,courseKey)=>{
          if(!items().includes(lesson)||!TingPageText.validKey(courseKey))throw Error('请重新选择课文。');
          await save([{lesson:{...lesson,courseKey}}]);
          done('已在本机关联这课，下次粘贴同一链接即可打开。');
        },
        receiveBook:async(file,ref)=>{
          const list=await unzip(file),hit=TingPageText.matching(list,ref)[0];
          if(!hit)throw Error('这份备份里没有匹配「'+ref.label+'」的课文。可先从「选择文件」恢复备份，再选择本机课文关联。');
          drafts=list;preferred=hit.lesson;at=list.indexOf(preferred);preview();
        },
        receiveText:(ref,result)=>{
          const title=ref.courseKey?ref.label:result.lines[0].en.slice(0,46);
          drafts=[{...empty(),title,courseKey:ref.courseKey,lines:result.lines,raw:result.text,byLine:true,fromFile:'手动粘贴'+(result.removed?' · 已过滤 '+result.removed+' 行':'')}];
          at=0;preview();
        }
      });
      function update(){
        linkValue=input.value.trim();message('');
        const demo=linkValue===L.offline,live=linkValue===L.example;
        $('#tryOffline').setAttribute('aria-pressed',demo);$('#tryLive').setAttribute('aria-pressed',live);
        $('#clearURL').disabled=!input.value;read.disabled=!linkValue;
        info.textContent=demo?'离线模拟使用内置原创 PDF，不会访问网络。读取后可选择章节并预览。':
          live?'点击读取后将访问 GitHub 的公版英文原文，自动提取故事正文。作者 Beatrix Potter，1902 年出版。':
          '仅在点击读取后访问文件所在的网站，不保存链接。登录页和网盘分享页请先下载，再从「选择文件」导入。';
        page.update(linkValue);
      }
      const fill=value=>{input.value=value;update();if(!value)input.focus()};
      input.oninput=update;
      $('#tryOffline').onclick=()=>fill(L.offline);$('#tryLive').onclick=()=>fill(L.example);
      $('#clearURL').onclick=()=>{cache.href=cache.value='';fill('')};
      read.onclick=()=>{
        if(page.activate())return;
        run(async()=>{
          const url=L.address(linkValue);
          const file=await operation('正在读取链接',url.href===L.offline?'离线模拟':url.hostname,'Link2',async({signal,progress})=>
            L.read(linkValue,{signal,onProgress:(bytes,total)=>progress(bytes,total,'已读取 '+(bytes/1048576).toFixed(2)+' MB')}));
          if(url.href===L.example){
            const raw=L.story(await F.read(file));
            drafts=[{...empty(),title:F.stem(file.name),type:'txt',raw,lines:F.parse(raw),fromFile:'Beatrix Potter · Project Gutenberg #14838 · 公版英文故事'}];
            at=0;preview();return;
          }
          await receive([file]);
        },'正在读取链接…');
      };
      input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();read.click()}};
      update();if(!matchMedia('(pointer:coarse)').matches)input.focus();
    }else{
      $('#pasteText').oninput=e=>pasted=e.target.value;
      $('#pasteTitle').oninput=e=>name=e.target.value;
      $('#byLine').onchange=e=>byLine=e.target.checked;
      $('#tryText').onclick=()=>{pasted=$('#pasteText').value=demoText;name=$('#pasteTitle').value='A Sunny Morning';message('')};
      $('#parsePaste').onclick=()=>run(async()=>{
        const lines=F.parse(pasted,'txt',byLine);
        drafts=[{...empty(),title:name.trim()||lines[0].en.slice(0,46),lines,raw:pasted,byLine}];at=0;preview();
      });
    }
  }
  async function readPair({doc,sound}){
    const title=F.stem((doc||sound).name).slice(0,120);
    const type=doc?F.ext(doc.name):'audio';
    const raw=doc?await F.read(doc):'';
    return {...empty(),title,lines:doc?F.parse(raw,type):[],sound,type,raw,fromFile:doc?.name||''};
  }
  async function operation(label,detail,symbol,action,partial=false){
    const active=new AbortController();
    scanning=active;
    const box=document.createElement('div');box.className='readingBook';
    box.innerHTML=`${icon(symbol)}<b>${esc(label)}</b><p>${esc(detail)}</p><progress aria-label="读取进度"></progress><output role="status">正在准备…</output><div class="readActions"><button class="ghost">取消读取</button>${partial?'<button class="soft" data-stop disabled>预览已识别页</button>':''}</div>`;
    sheet.classList.add('scanning');sheet.append(box);
    const bar=box.querySelector('progress'),state=box.querySelector('output'),stop=box.querySelector('[data-stop]');
    box.querySelector('button').onclick=()=>active.abort();
    let stopped=false;
    if(stop)stop.onclick=()=>{stopped=true;stop.disabled=true;stop.textContent='正在收尾…'};
    const progress=(n,total,text)=>{
      if(total){bar.max=total;bar.value=n}
      state.textContent=text;
      if(stop&&!stopped&&n>0)stop.disabled=false;
    };
    try{return await action({signal:active.signal,progress,stopped:()=>stopped})}
    finally{box.remove();sheet.classList.remove('scanning');scanning=null}
  }
  const readBook=file=>operation('正在读取 PDF',file.name,'BookOpenText',({signal,progress})=>
    B.scan(file,{signal,onProgress:(n,total)=>progress(n,total,'第 '+n+' / '+total+' 页　'+Math.floor(n*100/total)+'%')}));
  // Compare only a small local file sample to offer the previous book as a destination.
  // The user confirms the destination, and saving always adds new lesson records.
  async function fileKey(file){
    if(!globalThis.crypto?.subtle)return '';
    try{
      const data=new Blob([file.slice(0,65536),file.slice(-65536),String(file.size)]);
      const hash=await crypto.subtle.digest('SHA-256',await data.arrayBuffer());
      return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
    }catch{return ''}
  }
  function fromParts(file,bookTitle,sections,total,sound,key='',prior=null,opts={}){
    const id=prior?.id||S.id();
    const result=sections.map((v,i)=>({
      ...empty(),title:v.title,lines:v.lines,type:opts.type||'pdf',fromFile:file.name,
      book:{id,title:bookTitle,order:i,from:v.from,to:v.to,total,...(opts.unit?{unit:opts.unit}:{}),...(key?{sourceKey:key}:{})},
      sound:sections.length===1?sound:null
    }));
    if(sound&&sections.length>1)result.push({...empty(),title:F.stem(sound.name).slice(0,109)+' · 录音',type:'audio',sound});
    return result;
  }
  async function pdfInput(pair,multi=false,replace=null){
    const {doc,sound}=pair, book=await readBook(doc);
    const title=F.stem(doc.name).slice(0,120);
    const key=multi||replace?'':await fileKey(doc);
    const prior=key?items().find(l=>l.book?.sourceKey===key&&l.book.total===book.total)?.book:null;
    const saved=prior?items().filter(l=>l.book?.id===prior.id).map(l=>l.book):[];
    const until=saved.reduce((n,part)=>Math.max(n,part.to),0);
    if(!book.pages.some(p=>p.rows.length)){
      if(multi)throw Error('检测到扫描件，请单独选择这份 PDF 进行本机识别。');
      scanOptions();return null;
    }
    if(book.total<=10&&book.marks.length<2&&!book.bad.length&&!book.blank.length){
      const simple=B.build(book);
      if(simple.sections.length===1){
        const lines=simple.sections[0].lines;
        return [{...empty(),title,lines,type:'pdf',sound,fromFile:doc.name,raw:book.pages.flatMap(p=>p.rows.map(r=>r.text)).join('\n')}];
      }
    }
    if(multi){
      const {sections}=B.build(book);
      if(!sections.length)throw Error('没有可导入的正文。');
      return fromParts(doc,title,sections,book.total,sound);
    }
    chooseBook(book);
    return null;
    function scanOptions(previous){
      stage='scan';
      const picker=TingScanPicker({$,icon,esc,show,message,run,operation,onDispose:fn=>{cleanup=fn},
        back:()=>book.pages.some(p=>p.rows.length)?chooseBook(book):replace?preview():source(),
        accept:chooseBook});
      picker.start(doc,book,previous,until<book.total?until:0);
    }
    function chooseBook(result,range){
      stage='book';
      const picker=TingBookPicker({$,icon,esc,show,message,run,prior,saved,
      supplement:!result.ocr&&book.blank.length?()=>scanOptions():null,
      back:()=>result.ocr?scanOptions(range):replace?preview():source(),
      accept:async(bookTitle,chosen,join)=>{
        if(replace){
          Object.assign(replace,{lines:chosen[0].lines,type:'pdf',raw:'',fromFile:doc.name,manual:false,byLine:false});
          preview();return;
        }
        if(join&&(!prior||bookTitle!==prior.title||B.overlaps(saved,chosen)))throw Error('页码或书名有变化，无法补入已有书。请调整选择。');
        drafts=fromParts(doc,bookTitle,chosen,book.total,sound,key,join?prior:null);
        at=0;await commit();
      }
    });
      picker.start(doc,result,sound,!!replace);
    }
  }
  async function epubInput(pair){
    const {doc,sound}=pair;
    if(doc.size>50*1024*1024)throw Error('EPUB 超过 50 MB，请分册导入。');
    const book=await operation('正在读取 EPUB',doc.name,'BookOpenText',async({progress})=>{
      progress(1,2,'正在解析章节…');
      const result=await F.epub(doc);
      progress(2,2,'已读到 '+result.chapters.length+' 章');
      return result;
    });
    const bookTitle=(book.title||F.stem(doc.name)).slice(0,120);
    const sections=[];
    book.chapters.forEach((chapter,index)=>{
      const chunks=[];
      for(let i=0;i<chapter.lines.length;i+=360)chunks.push(chapter.lines.slice(i,i+360));
      chunks.forEach((lines,i)=>sections.push({
        title:chunks.length>1?chapter.title+'（'+(i+1)+'/'+chunks.length+'）':chapter.title,
        lines,from:index+1,to:index+1}));
    });
    if(sections.length===1){
      return [{...empty(),title:bookTitle,lines:sections[0].lines,type:'epub',sound,fromFile:doc.name}];
    }
    return fromParts(doc,bookTitle,sections,book.chapters.length,sound,'',null,{type:'epub',unit:'章'});
  }
  function drop(files){
    if(locked||stage!=='source')return;
    run(()=>receive(files),'正在读取本地文件…');
  }
  async function receive(files){
      if(files.length===1&&F.ext(files[0].name)==='zip'){
        drafts=await unzip(files[0]);
      }else{
        const pairs=F.group(files),entries=[];
        for(const pair of pairs){
          try{
            if(pair.doc&&F.ext(pair.doc.name)==='pdf'){
              const result=await pdfInput(pair,pairs.length>1);
              if(!result)return;
              entries.push(...result);
            }else if(pair.doc&&F.ext(pair.doc.name)==='epub'){
              entries.push(...await epubInput(pair));
            }else entries.push(await readPair(pair));
          }catch(e){if(e.name==='AbortError')throw e;throw Error((pair.doc?.name||'录音')+'　'+e.message)}
        }
        drafts=entries;
      }
      at=0;preview();
  }
  function edit(){
    const l=current();session++;at=0;
    drafts=[{...empty(),id:l.demo?null:l.id,title:l.title,subtitle:l.subtitle||'',art:l.art,type:l.type||'txt',lines:l.lines.map(r=>({...r})),sound:audio()||null,old:l.demo?null:l,book:l.book,manual:l.manual||false,copy:!!l.demo}];
    preview();
  }
  function audioBar(d){
    const has=!!d.sound;
    return `<div class="audioBar">${icon(has?'FileAudio2':'Headphones')}<div><b>${has?esc(d.sound.name):'使用本机英文朗读'}</b><small>${has?d.lines.some(l=>l.start!=null)?'按字幕时间定位，保存后可校准':d.lines.length?'按句长估算时间，保存后可校准':'仅听录音，保存后可以补充课文':'也可配上你自己的录音'}</small></div><button id="attach" class="link">${icon(has?'RefreshCw':'Plus')}${has?'换录音':'添加录音'}</button>${has?`<button id="detach" class="square" title="移除录音" aria-label="移除录音">${icon('X')}</button>`:''}<input type="file" id="soundFile" hidden accept="${audioTypes}"></div>`;
  }
  function preview(scroll=0){
    stage='preview';
    const d=drafts[at], many=drafts.length>1, hasTiming=d.lines.some(l=>l.start!=null);
    const title=d.old?'编辑资料':d.copy?'复制并编辑':'确认导入';
    const multi=many?`<div class="batch"><span>共 ${drafts.length} 篇</span><select id="which" class="field" aria-label="切换预览资料">${drafts.map((v,i)=>`<option value="${i}" ${i===at?'selected':''}>${i+1}. ${esc(v.title)}</option>`).join('')}</select><button id="skip" class="link red">移除此篇</button></div>`:'';
    const tools=`<div class="previewHead"><b>分句预览 <span>${d.lines.length} 句</span></b>
      <button id="attachText" class="link">${icon('FileText')}${d.lines.length?'更换课文':'选择课文'}</button>
      <input type="file" id="docFile" hidden accept="${docTypes}">
      <button id="pasteMore" class="link">${icon('ClipboardPaste')}粘贴</button></div>`;
    const rows=d.lines.map((l,i)=>`<div class="editRow" data-index="${i}"><span class="num">${l.start!=null?F.stamp(l.start):String(i+1).padStart(2,'0')}</span><textarea rows="1" spellcheck="false" maxlength="3000" data-en aria-label="第 ${i+1} 句原文" placeholder="英文">${esc(l.en)}</textarea><textarea rows="1" maxlength="3000" data-zh aria-label="第 ${i+1} 句译文" placeholder="中文（选填）">${esc(l.zh)}</textarea><button class="square" data-del title="删除这句" aria-label="删除第 ${i+1} 句">${icon('X')}</button></div>`).join('');
    const reflow=d.raw&&!hasTiming&&!['csv','tsv'].includes(d.type)?`<button class="link" id="reflow">${icon('AlignLeft')}${d.byLine?'按标点重新分句':'按原文每行一句'}</button>`:'';
    const bookNotice=preferred&&drafts.includes(preferred)?'<p class="smallTip sourceNotice">已定位到资料包内对应的课。保存将导入下拉列表中的全部资料。</p>':'';
    const body=bookNotice+multi+`<label class="fieldTitle first" for="editTitle">资料标题</label><input class="field" id="editTitle" maxlength="120" value="${esc(d.title)}" placeholder="给资料起个名字">${audioBar(d)}${tools}
      ${d.fromFile?`<p class="filename">${esc(d.fromFile)}</p>`:''}
      <div class="rowWrap">${rows||'<p class="helpText">没有课文也能先听录音，随时可以补充字幕或文字。</p>'}</div>
      <div class="appendBar"><button class="link" id="addLine">${icon('Plus')}加一句</button>${reflow}</div>`;
    const allowBack=!d.old&&!d.copy;
    show(title,body,`${allowBack?'<button class="ghost" id="back">重新选择</button>':cancel}<span class="spacer"></span><button id="commit" class="primary">${icon('Check')}${d.old?'保存修改':many?'导入 '+drafts.length+' 篇':'保存并学习'}</button>`);
    $('#editTitle').oninput=e=>d.title=e.target.value;
    if(allowBack)$('#back').onclick=()=>{drafts=[];source()};
    if(many){
      $('#which').onchange=e=>{at=Number(e.target.value);preview()};
      $('#skip').onclick=()=>{drafts.splice(at,1);at=Math.min(at,drafts.length-1);preview()};
    }
    $('#attach').onclick=()=>$('#soundFile').click();
    $('#soundFile').onchange=e=>{
      const file=e.target.files[0];if(!file)return;
      run(async()=>{
        if(!F.group([file])[0].sound)throw Error('请选择一段音频。');
        d.sound=file;preview();
      });
    };
    if($('#detach'))$('#detach').onclick=()=>{d.sound=null;preview()};
    $('#attachText').onclick=()=>$('#docFile').click();
    $('#docFile').onchange=e=>{
      const doc=e.target.files[0];if(!doc)return;
      run(async()=>{
        if(F.ext(doc.name)==='epub'){
          const parts=await epubInput({doc,sound:d.sound});
          const lines=parts.flatMap(v=>v.lines);
          if(lines.length>2500)throw Error('这本 EPUB 较长，请从「导入资料」整本按章节导入。');
          Object.assign(d,{lines,raw:'',type:'epub',fromFile:doc.name,manual:false,byLine:false});preview();return;
        }
        const next=F.ext(doc.name)==='pdf'?(await pdfInput({doc,sound:d.sound},false,d))?.[0]:await readPair({doc,sound:d.sound});
        if(!next)return;
        Object.assign(d,{lines:next.lines,raw:next.raw,type:next.type,fromFile:doc.name,manual:false,byLine:false});preview();
      });
    };
    $('#pasteMore').onclick=()=>replaceText(d);
    $('.rowWrap').oninput=e=>{
      const row=e.target.closest('[data-index]');if(!row)return;
      const line=d.lines[Number(row.dataset.index)];
      line[e.target.hasAttribute('data-en')?'en':'zh']=e.target.value;
      d.raw='';$('#reflow')?.remove();
      fit(e.target);
    };
    $('.rowWrap').onclick=e=>{
      const b=e.target.closest('[data-del]');if(!b)return;
      d.lines.splice(Number(b.closest('[data-index]').dataset.index),1);d.raw='';preview($('.sheetBody').scrollTop);
    };
    $('#addLine').onclick=()=>{
      if(d.lines.length>=2500){message('每篇最多 2500 句。');return}
      d.lines.push({en:'',zh:''});d.raw='';preview();
      const el=$$('.editRow [data-en]').at(-1);el.focus();el.scrollIntoView({block:'center'});
    };
    if($('#reflow'))$('#reflow').onclick=()=>run(async()=>{
      const lines=F.parse(d.raw,d.type,!d.byLine);d.byLine=!d.byLine;d.lines=lines;preview();
    });
    $('#commit').onclick=()=>run(commit,'正在保存到本机…');
    $('.sheetBody').scrollTop=scroll;
    function fit(el){el.style.height='auto';el.style.height=Math.min(140,el.scrollHeight+2)+'px'}
    if(d.lines.length<150){
      const els=$$('.editRow textarea');const sizes=els.map(el=>el.scrollHeight);
      els.forEach((el,i)=>el.style.height=Math.min(140,sizes[i]+2)+'px');
    }
  }
  function replaceText(d){
    const old=d.lines.map(l=>l.en+(l.zh?' | '+l.zh:'')).join('\n');
    show('粘贴课文',`<p class="helpText">替换当前课文后，将根据新文本重新分句。原有录音会保留。</p><textarea id="replacement" rows="10" class="field" spellcheck="false" placeholder="每行一句，中英文之间可用 | 分隔">${esc(old)}</textarea><label class="check"><input type="checkbox" id="byLine" checked>保留原分行</label>`,'<button id="back" class="ghost">返回</button><span class="spacer"></span><button id="replaceNow" class="primary">更新预览</button>');
    $('#back').onclick=()=>preview();
    $('#replaceNow').onclick=()=>run(async()=>{
      const raw=$('#replacement').value,byLine=$('#byLine').checked,lines=F.parse(raw,'txt',byLine);
      Object.assign(d,{lines,raw,byLine,type:'txt',manual:false,fromFile:''});preview();
    });
  }
  function done(text){busy(false);close();notify(text)}
  async function commit(){
    const entries=[],now=Date.now();
    for(let i=0;i<drafts.length;i++){
      const d=drafts[i];
      try{
        const title=d.title.trim();
        if(!title)throw Error('请填写资料标题。');
        const lines=d.lines.map(l=>({...l,en:l.en.trim(),zh:l.zh.trim()})).filter(l=>l.en||l.zh);
        if(lines.length||!d.sound)F.validate(lines);
        const lesson={id:d.id||S.id(),created:d.old?.created??now-i,title,subtitle:d.subtitle||'',type:d.type||'txt',audioName:d.sound?.name||'',art:d.art||'picnic',manual:!!d.manual,lines};
        if(d.book)lesson.book={...d.book};
        const courseKey=d.old?.courseKey||d.courseKey;
        if(TingPageText.validKey(courseKey))lesson.courseKey=courseKey;
        const changed=!!d.old&&JSON.stringify(d.old.lines)!==JSON.stringify(lines);
        const unchangedAudio=d.old&&d.sound===audio();
        entries.push({lesson,audio:unchangedAudio?undefined:d.sound,progress:d.progress,reset:changed});
      }catch(e){
        if(i!==at){at=i;preview()}
        throw e;
      }
    }
    const focus=drafts.indexOf(preferred);
    await save(entries,focus>=0?entries[focus].lesson.id:undefined);
    const bookSize=entries.filter(e=>e.lesson.book).length;
    done(S.transient?'当前为临时模式，关闭前请记得导出备份。':bookSize&&stage==='book'?'已保存为一本书，共 '+bookSize+' 节。':entries.length>1?'已导入 '+entries.length+' 篇资料。':'已保存到这个浏览器。');
  }
  function manage(){
    const n=items().length, sounds=items().filter(l=>l.audioName).length;
    show('管理与备份',`<div class="localCard">${icon('ShieldCheck')}<div><b>${S.transient?'当前为临时模式':'资料保存在此浏览器'}</b><p>已导入 ${n} 篇资料，含 ${sounds} 段录音</p></div></div>
    <div class="guideText">
      <p>文档在本机解析，保留提取的文字和你选择的录音。学习页使用设备上的英文语音，不需要账号。</p>
      <p>清除浏览数据、更换浏览器或移动体验版目录后，资料可能不再可见。请先导出 ZIP 文件，之后可从「导入资料」恢复为副本。</p>
      <p>备份包含课文、录音和学习进度，未加密，请妥善保管。</p>
    </div>
    <button class="manageAction" id="getBackup" ${n?'':'disabled'}>${icon('Download')}导出全部资料<span>ZIP</span></button>
    <button class="manageAction" id="readBackup">${icon('FileUp')}从备份导入${icon('ChevronRight')}</button>
    <button class="manageAction red" id="removeAll" ${n?'':'disabled'}>${icon('Trash2')}清空我的导入${icon('ChevronRight')}</button>`,'<span class="spacer"></span><button class="primary" id="cancel">完成</button>',true);
    $('#getBackup').onclick=()=>exportData(items());
    $('#readBackup').onclick=()=>start();
    $('#removeAll').onclick=()=>confirmDelete(items());
  }
  function confirmDelete(list,wholeBook=false){
    if(!list.length||list.some(l=>l.demo))return;
    const many=list.length>1;
    show(wholeBook?'删除这本书？':many?'清空我的导入？':'删除这份资料？',`<div class="guideText"><p>将从此浏览器移除${wholeBook?'「'+esc(list[0].book.title)+'」中的 '+list.length+' 节':many?'全部 '+list.length+' 篇导入的资料':'「'+esc(list[0].title)+'」'}、配套录音及学习进度。原文件和原创示例会保留。</p><p>删除后只能从你自己保存的备份恢复。</p></div>`,cancel+'<span class="spacer"></span><button class="danger" id="reallyDelete">确认删除</button>',true);
    $('#reallyDelete').onclick=()=>run(async()=>{await remove(list.map(l=>l.id));done('已从此浏览器删除。')});
  }
  function exportData(list){
    if(!list?.length)return;
    const bookName=list.length>1&&list[0].book&&list.every(l=>l.book?.id===list[0].book.id)?list[0].book.title:'';
    if(!sheet.open){
      show(bookName?'导出整本书':'导出本课',`<div class="guideText"><p>把「${esc(bookName||list[0].title)}」的课文、学习进度和配套录音打包为未加密的 ZIP 文件。请妥善保管。</p></div>`,cancel+'<span class="spacer"></span><button class="primary" id="doExport">导出 ZIP</button>',true);
      $('#doExport').onclick=()=>exportData(list);return;
    }
    run(async()=>{
      await F.script('vendor/jszip.min.js');
      const zip=new JSZip(), manifest={format:'tingye-local',version:1,lessons:[]};
      let size=0;
      for(const l of list){
        const id=manifest.lessons.length;
        const meta={title:l.title,type:l.type,subtitle:l.subtitle,art:l.art,manual:l.manual,book:l.book,lines:l.lines,progress:S.get(l.id,{})};
        if(l.courseKey)meta.courseKey=l.courseKey;
        if(l.audioName){
          const sound=await S.audio(l.id);
          if(!sound)throw Error(l.title+' 的录音不可用，请更换录音后再试。');
          size+=sound.size;
          if(size>maxZip-1024*1024)throw Error('录音总量较大，请从每篇资料右上方的更多菜单分别导出。');
          meta.audioName=l.audioName;zip.file('audio/'+id+'.'+F.ext(l.audioName),sound);
        }
        manifest.lessons.push(meta);
      }
      const json=JSON.stringify(manifest);
      if(new Blob([json]).size>20000000||size+new Blob([json]).size>maxZip-100000)throw Error('一次备份的资料过多，请分篇导出。');
      zip.file('manifest.json',json);
      const blob=await zip.generateAsync({type:'blob',compression:'STORE',mimeType:'application/zip'});
      const a=document.createElement('a'),url=URL.createObjectURL(blob);
      a.href=url;a.download='听页-'+(list.length===1?list[0].title:bookName||'全部资料').replace(/[\\/:*?"<>|]/g,'_').slice(0,54)+'.tingye.zip';
      sheet.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
      done('备份已生成，可从「导入资料」恢复。');
    },'正在生成备份…');
  }
  async function unzip(file){
    if(file.size>maxZip)throw Error('备份文件过大，请使用 250 MB 以内的听页备份。');
    await F.script('vendor/jszip.min.js');
    const bad='无法识别这个备份。请选择由听页导出的原始 ZIP 文件。';
    const result=[],newBooks=new Map();
    try{
      const zip=await JSZip.loadAsync(file), entry=zip.file('manifest.json');
      if(!entry||entry._data.uncompressedSize>20000000)throw Error();
      const manifest=JSON.parse(await entry.async('string'));
      if(manifest.format!=='tingye-local'||manifest.version!==1||!Array.isArray(manifest.lessons)||!manifest.lessons.length)throw Error();
      let size=0;
      for(const data of manifest.lessons){
        if(!Array.isArray(data.lines)||data.lines.length>2500||typeof data.title!=='string')throw Error();
        const lines=data.lines.map(l=>{
          if(typeof l.en!=='string'||typeof l.zh!=='string')throw Error();
          const row={en:l.en,zh:l.zh};
          if(Number.isFinite(l.start)&&l.start>=0)row.start=l.start;
          if(Number.isFinite(l.end)&&l.end>l.start)row.end=l.end;
          return row;
        });
        let sound=null;
        if(data.audioName){
          const type=F.ext(data.audioName);
          if(!F.soundExt.includes(type))throw Error();
          const audio=zip.file('audio/'+result.length+'.'+type);
          if(!audio||audio._data.uncompressedSize>150*1024*1024||(size+=audio._data.uncompressedSize)>maxZip)throw Error();
          const media={mp3:'audio/mpeg',m4a:'audio/mp4',opus:'audio/ogg',oga:'audio/ogg'};
          sound=new File([await audio.async('uint8array')],data.audioName,{type:media[type]||'audio/'+type});
        }
        if(lines.length||!sound)F.validate(lines);
        const p=data.progress||{},progress={};
        for(const k of ['visited','line','time'])if(Number.isFinite(p[k])&&p[k]>=0)progress[k]=p[k];
        if(Array.isArray(p.solved))progress.solved=p.solved.filter(s=>typeof s==='string'&&/^(听写|中译英|英译中)\d+$/.test(s)).slice(0,7500);
        let book;
        const source=data.book;
        if(source&&typeof source.id==='string'&&typeof source.title==='string'&&
          [source.order,source.from,source.to,source.total].every(Number.isSafeInteger)&&
          source.order>=0&&source.from>0&&source.from<=source.to&&source.to<=source.total){
          if(!newBooks.has(source.id))newBooks.set(source.id,S.id());
          book={id:newBooks.get(source.id),title:source.title.slice(0,120),order:source.order,from:source.from,to:source.to,total:source.total};
          if(source.unit==='章')book.unit='章';
          if(typeof source.sourceKey==='string'&&/^[a-f0-9]{64}$/.test(source.sourceKey))book.sourceKey=source.sourceKey;
        }
        const courseKey=TingPageText.validKey(data.courseKey)?data.courseKey:'';
        result.push({...empty(),book,courseKey,title:data.title.slice(0,120),subtitle:String(data.subtitle||'').slice(0,120),lines,sound,progress,
          manual:data.manual===true,art:['picnic','boat','camp'].includes(data.art)?data.art:'picnic',type:[...F.docExt,'audio'].includes(data.type)?data.type:'txt'});
      }
    }catch{throw Error(bad)}
    return result;
  }
  function sync(){
    const lesson=current(),blob=audio(),cues=player.cues,duration=player.duration;
    if(!blob||!cues.length||!duration)return;
    const start=player.line();
    let chosen=start;
    const fields=cues.map((cue,i)=>`<div class="syncRow" data-at="${i}"><button aria-label="试听第 ${i+1} 句" title="从此句播放" data-hear>${icon('Play')}</button><span>${esc(lesson.lines[i].en)}</span><input class="field" aria-label="第 ${i+1} 句开始时间" value="${F.stamp(cue.start,true)}" inputmode="text"><button data-set title="将当前播放位置设为开始时间">标记</button></div>`).join('');
    show('校准分句时间',`<p class="helpText">播放录音，听到一句开头时点该行的「标记」，或直接修改时间。下一句的开头就是本句的结尾。</p>
      <div class="syncPlayer"><audio id="audition" controls preload="auto"></audio><div><output id="now">0:00.000</output><button class="soft" id="mark">标记第 ${start+1} 句</button></div></div>
      <div class="syncRows">${fields}</div>`,cancel+'<span class="spacer"></span><button class="primary" id="saveSync">保存时间</button>');
    const a=$('#audition'),url=URL.createObjectURL(blob);
    a.onloadedmetadata=()=>{a.currentTime=cues[start].start};
    a.src=url;
    cleanup=()=>{a.onloadedmetadata=a.ontimeupdate=null;a.pause();a.removeAttribute('src');a.load();URL.revokeObjectURL(url)};
    const rows=$$('.syncRow'),inputs=rows.map(r=>r.querySelector('input'));
    function select(n,scroll=false){
      rows[chosen].classList.remove('chosen');chosen=n;rows[chosen].classList.add('chosen');$('#mark').textContent='标记第 '+(chosen+1)+' 句';
      if(scroll)rows[chosen].scrollIntoView({block:'nearest'});
    }
    select(start,true);
    const now=$('#now');a.ontimeupdate=()=>now.textContent=F.stamp(a.currentTime,true);
    function mark(i){
      message('');inputs[i].value=F.stamp(a.currentTime,true);select(Math.min(i+1,rows.length-1),true);
    }
    $('#mark').onclick=()=>mark(chosen);
    rows.forEach((r,i)=>{
      r.querySelector('[data-set]').onclick=()=>mark(i);
      r.querySelector('[data-hear]').onclick=()=>{
        const t=F.clock(inputs[i].value);
        if(!Number.isFinite(t)||t<0||t>=duration){message('请先输入有效的开始时间。');return}
        select(i);a.currentTime=t;a.play().catch(()=>message('暂时无法试听，请检查录音。'));
      };
      inputs[i].onfocus=()=>select(i);
    });
    $('#saveSync').onclick=()=>run(async()=>{
      const times=inputs.map(t=>F.clock(t.value));
      for(let i=0;i<times.length;i++){
        const t=times[i];
        if(!Number.isFinite(t)||t<0||t>=duration||(i&&t<=times[i-1])){
          select(i,true);throw Error('请检查第 '+(i+1)+' 句的时间，应逐句递增并小于录音总时长。');
        }
      }
      const lines=lesson.lines.map((l,i)=>({en:l.en,zh:l.zh,start:times[i]}));
      await save([{lesson:{...lesson,manual:true,lines}}]);
      done('已按新的时间同步。');
    });
  }
  return {start,edit,drop,sync,manage,exportData,confirmDelete};
};
