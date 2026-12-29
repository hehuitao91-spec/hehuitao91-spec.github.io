'use strict';
/* Visible text or an existing local lesson is always the source of the preview.
   A web address never causes a third-party request on its own. */
window.TingPagePicker=function({$,icon,esc,items,openLesson,associate,receiveBook,receiveText,run,message,cache}){
  const P=TingPageText;
  const panel=$('#pagePanel'),read=$('#readLink'),demos=$('.linkDemos'),info=$('#linkInfo'),hint=$('#linkHint');
  let ref=null,matches=[],previous='',how='';
  const normal=read.innerHTML;
  function selected(){return matches[Number($('#pageMatch')?.value||0)]}
  function render(){
    const copy=cache.value.trim(),match=selected(),valid=!!ref.href;
    read.disabled=!copy&&!match&&!valid;
    read.innerHTML=copy?'预览分句'+icon('ArrowRight'):match?'打开本机课文'+icon('ArrowRight'):valid?'打开原页'+icon('ExternalLink'):'请粘贴正文';
    $('#openSource').hidden=!valid||!copy&&!match;
    if($('#matchText')){
      $('#matchText').textContent=match?.lesson.lines[0]?.en||'';
      $('#matchText').title=match?.lesson.lines[0]?.en||'';
      $('.webMatches').hidden=!!copy;
    }
    $('#pageCleanLabel').hidden=!copy;
    if($('#pageLocal'))$('#pageLocal').hidden=!!copy;
    const guide=$('#webHow');
    const details=copy?(ref.courseKey?'核对分句并保存后，再贴同一链接就能打开本机课文。':'请预览分句，核对正文后再保存。'):how;
    if(guide.textContent!==details)guide.textContent=details;
    let intro=0;
    if(copy&&cache.strip){
      try{intro=P.introduction(P.clean(cache.value.slice(0,5000)).text)}catch{}
    }
    $('#pageBodyLabel').hidden=!intro;
    if(!intro){$('#pageBodyOnly').checked=false;cache.bodyOnly=false}
  }
  function update(value){
    ref=P.reference(value);
    panel.hidden=!ref;
    demos.hidden=!!ref;info.hidden=!!ref;hint.hidden=!!ref;
    $('#linkURL').setAttribute('aria-describedby',ref?'pageKind webHow':'linkHint');
    if(!ref){panel.replaceChildren();previous='';matches=[];read.innerHTML=normal;return}
    if(ref.href===previous&&panel.childElementCount){render();return}
    previous=ref.href;
    if(cache.href!==ref.href){cache.value='';cache.href=ref.href;cache.strip=true;cache.bodyOnly=false}
    matches=P.matching(items(),ref);
    const canMatch=!!ref.courseKey;
    const local=canMatch&&!matches.length?items().filter(l=>l.lines?.length&&!P.validKey(l.courseKey)):[];
    if(!ref.href)how='链接缺少有效编号，请重新复制完整链接，或直接粘贴正文。';
    else if(ref.kind!=='episode')how='这是目录页。请打开原页，选中一课后复制单课链接，粘贴到上方。';
    else if(matches.length)how='核对课名和首句后即可打开本机课文，无需重复导入。';
    else how='链接只能定位课程。点「打开原页」→「全部句子」（All Sentences），复制正文后粘贴到下方。';
    const matchCard=matches.length?`<div class="webMatches">
      <label for="pageMatch">${icon('BookOpenText')}已匹配本机资料</label>
      <select id="pageMatch" aria-label="选择本机课文" class="field">${matches.map(({lesson},i)=>`<option value="${i}">${esc(lesson.title)} · ${esc(lesson.book?.title||'本机单课')}（${lesson.lines.length} 句）</option>`).join('')}</select>
      <p id="matchText" lang="en"></p></div>`:canMatch?`<div id="pageLocal">
      <span>${icon('BookOpenText')}本机还没找到这课</span>
      <button class="link" id="pageZipLink">${icon('FolderOpen')}导入听页 ZIP${icon('ChevronRight')}</button>
      <input type="file" hidden id="pageZip" accept=".zip">
      ${local.length?`<select class="field" id="localLesson" aria-label="选择要关联的本机资料">
        <option value="">已导入过？选择本机课文或 PDF 章节</option>
        ${local.map((l,i)=>`<option value="${i}">${esc(l.book?.title?l.book.title+' · ':'')}${esc(l.title)}</option>`).join('')}
      </select><button id="attachLesson" class="link" disabled>关联链接并打开</button>`:''}</div>`:'';
    panel.innerHTML=`<div class="webHeading"><b>${icon('Globe')}YouZack</b><span id="pageKind" role="status">${esc(ref.label)}</span>
      <a class="link" id="openSource" target="_blank" rel="noreferrer noopener" href="${esc(ref.href)}">原页${icon('ExternalLink')}</a></div>
      ${matchCard}
      <p class="helpText" id="webHow"></p>
      <div class="pasteHead"><label for="webText">${matches.length?'也可粘贴其他正文':'粘贴课文'}</label><label id="pageCleanLabel"><input type="checkbox" id="pageClean" ${cache.strip?'checked':''}>过滤导航和按钮</label></div>
      <textarea class="field" id="webText" aria-describedby="webHow" rows="4" maxlength="1000000" spellcheck="false" placeholder="在这里粘贴英文或中英对照，每行一句。">${esc(cache.value)}</textarea>
      <label class="check" id="pageBodyLabel" hidden><input type="checkbox" id="pageBodyOnly" ${cache.bodyOnly?'checked':''}>跳过开头的课号、标题和听力提问</label>`;
    $('#webText').oninput=e=>{cache.value=e.target.value;message('');render()};
    $('#pageClean').onchange=e=>{cache.strip=e.target.checked;message('');render()};
    $('#pageBodyOnly').onchange=e=>{cache.bodyOnly=e.target.checked;message('')};
    if($('#pageMatch'))$('#pageMatch').onchange=()=>{message('');render()};
    if($('#localLesson')){
      const sel=$('#localLesson'),btn=$('#attachLesson');
      sel.onchange=()=>{btn.disabled=sel.value===''};
      btn.onclick=()=>{if(sel.value!=='')run(()=>associate(local[Number(sel.value)],ref.courseKey),'正在关联本机资料…')};
    }
    if($('#pageZipLink')){
      $('#pageZipLink').onclick=()=>$('#pageZip').click();
      $('#pageZip').onchange=e=>{
        const file=e.target.files[0];e.target.value='';
        if(!file)return;
        run(()=>receiveBook(file,ref),'正在核对本机资料包…');
      };
    }
    render();
  }
  function activate(){
    if(!ref)return false;
    if(cache.value.trim()){
      run(async()=>{
        const result=P.parse(cache.value,{strip:cache.strip,bodyOnly:cache.bodyOnly});
        receiveText(ref,result);
      });
    }else if(selected()){
      openLesson(selected().lesson.id);
    }else if(ref.href){
      $('#openSource').click();
    }else message('请填写完整单课链接，或粘贴正文。');
    return true;
  }
  return {update,activate};
};
