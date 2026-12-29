'use strict';
/* A single review screen for long PDFs. Changes stay in memory until confirmation. */
window.TingBookPicker=function({$,icon,esc,show,message,run,accept,back,supplement,prior,saved=[]}){
  const B=TingBook;
  function start(file,book,pairedSound=null,replacing=false){
    const begin=book.scope?.from||1,end=book.scope?.to||book.total;
    const outlines=book.marks.length>=(book.guessed?1:2),stem=prior?.title||TingFormats.stem(file.name).slice(0,120);
    const size=file.size/1048576;
    const report=[];
    if(book.blank.length)report.push(book.blank.length+' 页未提取到文字');
    if(book.adjusted?.length)report.push(book.adjusted.length+' 处课号参考了相邻页眉');
    if(book.bad.length)report.push(book.bad.length+' 页读取失败');
    const header=`<div class="bookFile"><i>${icon('BookOpenText')}</i><div><input id="bookTitle" aria-label="书名" maxlength="120" value="${esc(stem)}"><p>${book.total} 页　·　${size<.1?'< 0.1':size.toFixed(1)} MB　·　${book.ocr?'已识别'+B.label(begin,end)+'　·　':''}${outlines?book.marks.length+(book.guessed?' 个课标题':' 条目录'):'按页分组'}</p></div></div>`;
    const reportHtml=report.length?`<details class="pdfReport"><summary>${report.join('，')}，查看页码</summary>${book.blank.length?`<p>无文字页　${book.blank.join('、')}</p>`:''}${book.bad.length?`<p>未读到的页　${book.bad.join('、')}</p>`:''}${book.adjusted?.length?`<p>请核对标题　${book.adjusted.join('、')} 页</p>`:''}${book.bad.length||book.blank.length?'<p>未读到文字的页面不会生成课文。</p>':''}</details>`:'';
    const step=Math.min(book.ocr?2:10,end-begin+1);
    const form=`<div class="bookOptions"><div class="bookCols">
      <label class="pdfMode">分课方式<select id="pdfMode" class="field">${outlines?'<option value="outline">'+(book.guessed?'按识别课号':'按原书目录')+'</option>':''}<option value="pages">按固定页数</option></select></label>
      <div><span>PDF 页码</span><div class="rangeBox"><input class="field" aria-label="起始页" type="number" inputmode="numeric" min="${begin}" max="${end}" id="pageFrom" value="${book.start||begin}"><span>至</span><input class="field" type="number" aria-label="结束页" inputmode="numeric" min="${begin}" max="${end}" id="pageTo" value="${end}"><button class="link" id="allPages">全部</button></div></div>
      </div>
      <div class="stepBox" ${outlines?'hidden':''}><label for="perSection">每节页数</label><input type="number" id="perSection" class="field" min="1" max="${book.total}" inputmode="numeric" value="${step}"><small>长章节会继续自动分段</small></div>
      ${book.ocr?`<label class="check"><input type="checkbox" id="ocrReading" ${book.preferReading?'checked':''}>优先英文正文 <span>合并换行，过滤注释和插图编号</span></label>`:'<label class="check"><input type="checkbox" id="sentencesOnly">只留英文例句 <span>过滤零散词条和说明</span></label>'}
      </div>`;
    const extra=supplement?'<button id="supplement" class="link">识别扫描页</button>':'';
    const join=prior?`<label class="check joinSection"><input id="mergeBook" type="checkbox" checked><span id="mergeText"></span></label>`:'';
    const content=header+reportHtml+extra+form+join+`<div class="bookSelect"><b id="sectionCount"></b>${replacing?'':'<button id="selectParts" class="link">全选</button><button id="clearParts" class="link">清空选择</button>'}</div><div id="bookIndex" aria-label="选取章节"></div>
      <div class="bookHint">${icon('Info')}<span id="bookInfo"></span></div>`;
    const foot=`<button id="readerBack" class="ghost">返回</button><div class="saveCount" id="selectedTotal"></div><button class="primary" id="importBook"></button>`;
    show(replacing?'选择要替换的章节':'导入 PDF',content,foot);
    $('#sheet').classList.add('bookSheet');
    if(supplement)$('#supplement').onclick=supplement;
    let sections=[],picked=new Set(),reading=-1,selectionKey='',lastPrint='',valid=false;
    const target=$('#bookIndex'), use=$('#importBook'), note=$('#bookInfo');
    const options=()=>({mode:$('#pdfMode').value,from:$('#pageFrom').valueAsNumber,to:$('#pageTo').valueAsNumber,step:$('#pdfMode').value==='pages'?$('#perSection').valueAsNumber:step,sentences:!!$('#sentencesOnly')?.checked,reading:!!$('#ocrReading')?.checked});
    let preferJoin=true;
    const merge=$('#mergeBook');
    if(merge){
      merge.onchange=()=>{preferJoin=merge.checked;totals()};
      $('#bookTitle').oninput=()=>totals();
    }
    function totals(){
      let n=0;for(const i of picked)n+=sections[i].lines.length;
      $('#selectedTotal').textContent='已选 '+picked.size+' 节 · '+n.toLocaleString('zh-CN')+' 句';
      use.innerHTML=icon('Check')+(replacing?'使用本节':picked.size===sections.length&&picked.size&&$('#pageFrom').valueAsNumber===1&&$('#pageTo').valueAsNumber===book.total?'整本导入':'导入所选');
      use.disabled=!picked.size||!valid;
      if(merge){
        const changed=$('#bookTitle').value.trim()!==prior.title;
        const duplicate=B.overlaps(saved,[...picked].map(i=>sections[i]));
        merge.disabled=!picked.size||changed||duplicate;
        merge.checked=!merge.disabled&&preferJoin;
        $('#mergeText').textContent=changed?'书名已更改，将另存为新书。':duplicate?'与已导入的页面重叠，将另存为新书。':'补入原书（已有 '+saved.length+' 节），保留学习记录';
        if(merge.checked)use.innerHTML=icon('Plus')+'补入原书';
      }
      if(!replacing){
        $('#selectParts').disabled=!valid||picked.size===sections.length;
        $('#clearParts').disabled=!picked.size;
      }
      if(pairedSound&&!replacing)note.textContent=picked.size>1?'配套录音将单独保存为听力资料，避免把同一段录音重复配给每一课。':'已选录音会与这一节配对，保存后可手动校准。';
      else if(book.ocr)note.textContent=($('#ocrReading').checked?'已过滤部分练习和附录。取消勾选可查看原始识别结果。':'')+'识别可能有误，请点开预览核对。返回可调整识别范围。';
      else note.textContent=$('#sentencesOnly').checked?'按英文词数和句末标点筛选，可能漏掉短句。请点击预览核对。':'点开任意一节核对分句。复杂排版可能识别有误，保存后仍可逐句修改。';
    }
    function glimpse(i){
      if(reading>=0){
        const old=target.querySelector('[data-preview="'+reading+'"]');
        old?.setAttribute('aria-expanded','false');target.querySelector('.bookSamples')?.remove();
      }
      if(reading===i){reading=-1;return}
      reading=i;
      const row=target.querySelector('[data-part="'+i+'"]'),btn=row.querySelector('[data-preview]');
      btn.setAttribute('aria-expanded','true');
      const section=sections[i];
      const panel=document.createElement('div');panel.className='bookSamples';
      panel.innerHTML=section.lines.map(l=>`<p>${esc(l.en)}${l.zh?`<span>${esc(l.zh)}</span>`:''}</p>`).join('');
      row.after(panel);
      if(row.offsetTop+row.offsetHeight+90>target.offsetTop+target.scrollTop+target.clientHeight)target.scrollTop+=Math.min(130,target.clientHeight*.6);
    }
    function paint(){
      reading=-1;
      target.innerHTML=sections.map((s,i)=>`<div class="bookPart" data-part="${i}"><label><input name="chapters" type="${replacing?'radio':'checkbox'}" value="${i}" ${picked.has(i)?'checked':''}><span><b>${esc(s.title)}</b><small>${B.label(s.from,s.to)} · ${s.lines.length} 句</small></span></label><button class="link" aria-expanded="false" data-preview="${i}">预览${icon('ChevronDown')}</button></div>`).join('')||'<p class="emptyHint">没有匹配的课文，请调整页码或筛选条件。</p>';
      totals();
    }
    function recalc(){
      const opts=options(),key=JSON.stringify(opts);
      if(lastPrint===key)return;
      lastPrint=key;message('');
      $('.stepBox').hidden=opts.mode!=='pages';
      try{
        const previous=sections;
        const result=B.build(book,opts);
        sections=result.sections;valid=true;
        const id=JSON.stringify([opts.mode,opts.from,opts.to,opts.step]);
        const old=selectionKey===id?new Set([...picked].map(i=>previous[i].sectionKey)):null;
        const keep=old&&picked.size!==previous.length&&!replacing&&previous.length>0;
        picked=new Set(sections.map((s,i)=>i).filter(i=>replacing?i===0:!keep||old.has(sections[i].sectionKey)));
        selectionKey=id;$('#sectionCount').textContent='目录 · '+sections.length+' 节';
      }catch(e){sections=[];picked.clear();valid=false;$('#sectionCount').textContent='目录';message(e.message)}
      paint();target.scrollTop=0;
    }
    target.onchange=e=>{
      if(!e.target.matches('input'))return;
      const n=Number(e.target.value);
      if(replacing)picked.clear();
      if(e.target.checked)picked.add(n);else picked.delete(n);
      totals();
    };
    target.onclick=e=>{const b=e.target.closest('[data-preview]');if(b)glimpse(Number(b.dataset.preview))};
    if(!replacing){
      $('#selectParts').onclick=()=>{picked=new Set(sections.map((s,i)=>i));paint()};
      $('#clearParts').onclick=()=>{picked.clear();paint()};
    }
    $('#allPages').onclick=()=>{$('#pageFrom').value=begin;$('#pageTo').value=end;recalc()};
    for(const id of ['#pdfMode','#pageFrom','#pageTo','#perSection',book.ocr?'#ocrReading':'#sentencesOnly'])$(id).oninput=recalc;
    $('#readerBack').onclick=back;
    use.onclick=()=>run(async()=>{
      recalc();
      if(!picked.size||!valid)throw Error('请至少选择一节。');
      const bookTitle=$('#bookTitle').value.trim();
      if(!bookTitle)throw Error('请填写书名。');
      await accept(bookTitle,sections.filter((s,i)=>picked.has(i)),!!merge?.checked);
    },replacing?'正在准备课文…':'正在保存到本机…');
    recalc();
  }
  return {start};
};
