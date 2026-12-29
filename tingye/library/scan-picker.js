'use strict';
/* Preview the scan before committing to the expensive part. Generated URLs live
   only for the lifetime of this dialog. Changing pages cancels the old render. */
window.TingScanPicker=function({$,icon,esc,show,message,run,operation,back,accept,onDispose}){
  const B=TingBook,O=TingOCR;
  function start(file,book,previous,until=0){
    const total=book.total,begin=previous?.from||1,last=previous?.to||Math.min(total,10);
    const mixed=book.pages.some(p=>p.rows.length);
    const body=`<div class="bookFile"><i>${icon('TextSelect')}</i><div><b>${esc(file.name)}</b>
      <p>共 ${total} 页　·　${mixed?book.blank.length+' 页没有文字层':'图片扫描版'}　·　本机处理</p></div></div>
      ${until?`<button class="link resumeScan" id="scanResume">${icon('BookOpen')}已导入至第 ${until} 页，从第 ${until+1} 页继续${icon('ArrowRight')}</button>`:''}
      <div class="scanHeading"><b>选择从哪一页开始</b><div>
        <button class="square" id="scanPrev" aria-label="前一组缩略图">${icon('ChevronLeft')}</button>
        <span id="scanCount"></span><button class="square" id="scanNext" aria-label="后一组缩略图">${icon('ChevronRight')}</button>
      </div></div>
      <div class="scanStrip" role="group" aria-label="点击缩略图选择起始页"></div>
      <div class="bookCols scanSettings">
        <div><span>识别范围</span><div class="rangeBox">
          <input type="number" inputmode="numeric" class="field" id="scanFrom" aria-label="识别起始页" min="1" max="${total}" value="${begin}">
          <span>至</span><input type="number" inputmode="numeric" class="field" id="scanTo" aria-label="识别结束页" min="1" max="${total}" value="${last}">
          <button id="scanAll" class="link">整本</button>
        </div></div>
        <label class="pdfMode">文字语言<select id="scanLang" class="field">
          <option value="both">英文和简体中文</option><option value="eng">仅英文 · 更快</option>
        </select></label>
      </div>
      <p class="smallTip">${mixed?'已有的文字会保留，只识别缺少文字的页面。':''}建议先选几页试读。识别期间请保持页面打开，可随时预览已完成的部分。手写体、音标和多栏排版请对照原件核对。</p>`;
    const foot=`<button id="scanBack" class="ghost">返回</button><span class="spacer"></span><button id="startScan" class="primary"></button>`;
    show('识别扫描件',body,foot);
    $('#sheet').classList.add('scanSheet');
    const from=$('#scanFrom'),to=$('#scanTo'),lang=$('#scanLang'),use=$('#startScan'),strip=$('.scanStrip');
    if(previous?.lang)lang.value=previous.lang;
    const pageCount=5;
    let first=Math.floor((begin-1)/pageCount)*pageCount+1,active,urls=[];
    function release(){
      active?.abort();
      urls.forEach(url=>URL.revokeObjectURL(url));urls=[];
    }
    onDispose(release);
    const values=()=>({from:from.valueAsNumber,to:to.valueAsNumber,lang:lang.value});
    function highlight(){
      const v=values();
      for(const b of strip.children){
        const n=Number(b.dataset.page);
        b.setAttribute('aria-pressed',n===v.from);
        b.classList.toggle('inside',n>=v.from&&n<=v.to);
      }
    }
    function check(){
      const v=values();highlight();
      message('');
      try{
        O.check(v.from,v.to,total);
        use.disabled=false;use.textContent='识别 '+(v.to-v.from+1)+' 页并预览';
      }catch(e){
        use.disabled=true;use.textContent='开始识别';
        if(from.value&&to.value)message(e.message);
      }
    }
    function jump(n){
      first=Math.min(total,Math.max(1,n));release();
      const end=Math.min(total,first+pageCount-1);
      $('#scanCount').textContent=B.label(first,end);
      $('#scanPrev').disabled=first===1;$('#scanNext').disabled=end>=total;
      strip.replaceChildren();
      for(let n=first;n<=end;n++){
        const b=document.createElement('button');b.dataset.page=n;
        b.innerHTML=`<span>${icon('FileText')}</span><small>第 ${n} 页</small>`;
        b.onclick=()=>{
          from.value=n;
          if(!to.value||to.valueAsNumber<n)to.value=Math.min(total,n+9);
          check();
        };
        strip.append(b);
      }
      highlight();
      const controller=active=new AbortController(),signal=controller.signal;
      B.scan(file,{signal,visit:async doc=>{
        for(const b of Array.from(strip.children)){
          signal.throwIfAborted();
          const page=await doc.getPage(+b.dataset.page);
          signal.throwIfAborted();
          const {image}=await O.raster(page,300,signal);
          signal.throwIfAborted();
          const img=new Image();img.alt='';img.src=URL.createObjectURL(image);urls.push(img.src);
          b.firstElementChild.replaceChildren(img);
        }
      }}).catch(()=>{/* Page numbers are still usable if a thumbnail cannot render. */});
    }
    if(until)$('#scanResume').onclick=()=>{
      from.value=until+1;to.value=Math.min(total,until+10);
      jump(1+pageCount*Math.floor(until/pageCount));check();
    };
    $('#scanPrev').onclick=()=>jump(first-pageCount);
    $('#scanNext').onclick=()=>jump(first+pageCount);
    $('#scanAll').onclick=()=>{from.value=1;to.value=total;check();if(first!==1)jump(1)};
    from.oninput=to.oninput=check;
    from.onchange=()=>{if(from.valueAsNumber>=1&&from.valueAsNumber<=total)jump(1+pageCount*Math.floor((from.valueAsNumber-1)/pageCount))};
    $('#scanBack').onclick=back;
    use.onclick=()=>run(async()=>{
      const v=values();O.check(v.from,v.to,total);
      active?.abort();
      const result=await operation('正在本机识别文字',file.name,'TextSelect',options=>O.recognize(file,book,{...v,...options}),true);
      accept(result,{...v,to:result.scope.to});
    },'正在识别文字…');
    jump(first);check();
  }
  return {start};
};
