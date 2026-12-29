(async function(){
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const preview=window.TingPreview;
  const F=TingFormats,S=TingStorage, demos=TingStories, dict=KartWords.packs.flatMap(p=>p.words);
  // A small original supplement for common first-reader words.
  for(const pair of ['boat|小船','sail|船帆','water|水','wind|风','beach|海滩','fish|鱼','bird|鸟','wave|海浪','dad|爸爸','light|灯光','tent|帐篷','sun|太阳','hill|小山','lake|湖','brother|兄弟','night|夜晚','sky|天空','cloud|云','leaf|叶子','rain|雨','park|公园','picnic|野餐','tree|树','bag|包','day|白天','stars|星星','garden|花园','book|书','morning|早晨','bright|明亮的','little|小的','hungry|饥饿的','tiny|微小的','happy|快乐的','weekend|周末','red|红色','yellow|黄色','blue|蓝色','green|绿色','big|大的','small|小的','own|自己的','school|学校','friend|朋友','home|家','house|房子','boy|男孩','girl|女孩','family|家庭','baby|宝宝','mother|母亲','father|父亲','sister|姐妹','mom|妈妈','mum|妈妈','grandma|奶奶或外婆','grandpa|爷爷或外公','chair|椅子','table|桌子','bed|床','window|窗户','desk|书桌','pen|钢笔','key|钥匙','brush|刷子','name|名字','good|好的','hello|你好','look|看','run|跑','jump|跳','sleep|睡觉','eat|吃','drink|喝','dog|狗','cat|猫','milk|牛奶','street|街道','bus|公交车','train|火车','ball|球','car|汽车','bike|自行车','door|门','fox|狐狸','frog|青蛙','monkey|猴子','rice|米饭','fruit|水果','flower|花','fast|快的','slow|慢的','sunny|晴朗的']){
    const [en,zh]=pair.split('|');dict.push({en,zh});
  }
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=name=>`<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">${TingIcons[name]||''}</svg>`;
  const pad=n=>String(n).padStart(2,'0');
  const drawer=matchMedia('(max-width: 880px)');
  const sheet=$('#sheet'), main=$('#main'), study=$('#study');
  let toastTimer,local=[],current=null,sound=null,version=0,mode='read',hideEn=false,hideZh=false,reverse=false;
  let wordList=[],progress={},lastAudioTime=-1,oldIndex=-1,quiz={},savedSpeed=Number(S.get('speed',1));
  if(![.5,.75,.9,1,1.25,1.5,2].includes(savedSpeed))savedSpeed=1;
  for(const el of $$('[data-icon]')) el.innerHTML=icon(el.dataset.icon);
  function notify(text){
    const toast=$('#toast');
    toast.textContent=text;toast.hidden=false;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.hidden=true,4500);
  }
  function drawerState(open){
    const mobile=drawer.matches;
    document.body.classList.toggle('drawerOpen',mobile&&open);
    document.body.classList.toggle('collapsed',!mobile&&!open);
    $('#libraryToggle').setAttribute('aria-expanded',String(open));
    main.inert=mobile&&open;
    $('#sidebar').inert=!open;
    if(mobile&&open)$('#hideDrawer').focus({preventScroll:true});
  }
  function closeDrawer(){if(drawer.matches)drawerState(false)}
  $('#libraryToggle').onclick=()=>drawerState($('#libraryToggle').getAttribute('aria-expanded')!=='true');
  $('#veil').onclick=$('#hideDrawer').onclick=closeDrawer;
  drawer.addEventListener('change',()=>drawerState(!drawer.matches));
  drawerState(!drawer.matches);
  // Keep playback controls reachable while the user reads long imports.
  function dockPlayer(){
    $('#player').style.top=-$('.land').offsetHeight+'px';
  }
  dockPlayer();
  if(window.ResizeObserver)new ResizeObserver(dockPlayer).observe($('.land'));
  else window.addEventListener('resize',dockPlayer);
  const openBooks=new Set(),B=TingBook;
  const parts=id=>local.filter(l=>l.book?.id===id).sort((a,b)=>a.book.from-b.book.from||a.book.order-b.book.order);
  const label=l=>l.lines.length?l.lines.length+' 句':'纯音频';
  function card(l){
    const selected=l.id===current?.id, p=selected?progress:S.get(l.id,{});
    const pct=l.lines.length&&p.visited?Math.min(100,100*p.visited/l.lines.length):0;
    const desc=[l.demo?l.subtitle:(l.audioName?'录音':l.type?.toUpperCase()||'文本'),label(l)].join(' · ');
    return `<button class="item${selected?' selected':''}" data-id="${esc(l.id)}" aria-current="${selected}" title="${esc(l.title)}"><span class="thumb ${l.demo?l.art:''}">${l.demo?'':icon(l.audioName?'FileAudio2':'FileText')}<i class="mini" style="width:${pct}%"></i></span><span class="itemName"><b>${esc(l.title)}</b><small>${esc(desc)}</small></span>${selected?icon('AudioLines'):''}</button>`;
  }
  function chapter(l){
    const selected=l.id===current?.id;
    return `<button data-id="${esc(l.id)}" class="chapter item${selected?' selected':''}" aria-current="${selected}" title="${esc(l.title)}"><span class="itemName"><b>${esc(l.title)}</b><small>${B.label(l.book.from,l.book.to,l.book.unit)} · ${label(l)}</small></span>${selected?icon('AudioLines'):''}</button>`;
  }
  function folder(list,q){
    const b=list[0].book,show=q||openBooks.has(b.id);
    const sorted=list.slice().sort((a,b)=>a.book.from-b.book.from||a.book.order-b.book.order);
    return `<div class="volume"><button data-book="${esc(b.id)}" aria-expanded="${!!show}" title="${esc(b.title)}"><span class="thumb">${icon('BookOpenText')}</span><span class="itemName"><b>${esc(b.title)}</b><small>${q?'匹配 ':''}${list.length} 节 · PDF</small></span>${icon('ChevronDown')}</button>
      ${show?`<div class="chapters">${sorted.map(chapter).join('')}</div>`:''}</div>`;
  }
  function renderCatalog(){
    const q=$('#search').value.trim().toLowerCase();
    const match=l=>!q||[l.title,l.subtitle,l.book?.title].some(t=>t?.toLowerCase().includes(q))||l.lines.some(r=>r.en.toLowerCase().includes(q)||r.zh.includes(q));
    const mine=local.filter(match), examples=demos.filter(match), groups=new Map();
    for(const l of mine){
      const id=l.book?.id||l.id;
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(l);
    }
    $('#catalog').innerHTML=(preview?'':`<h3>我的导入 <span>${groups.size}</span><button data-add title="导入资料" aria-label="导入资料">${icon('Plus')}</button></h3>`+
      (mine.length?[...groups.values()].map(list=>list[0].book?folder(list,q):card(list[0])).join(''):q?'':`<button data-add class="dropmini"><b>${icon('FolderUp')}导入第一份资料</b><small>选择文件、粘贴文本或链接</small></button>`))+
      (examples.length?`<h3>原创示例 <span>${examples.length}</span></h3>`+examples.map(card).join(''):'')+
      (!mine.length&&!examples.length?`<p class="emptyHint">没有找到匹配的资料</p>`:'');
  }
  function bookNav(){
    const nav=$('#bookNav'),b=current.book;
    nav.hidden=!b;
    if(!b){nav.innerHTML='';return}
    const list=parts(b.id),pos=list.findIndex(l=>l.id===current.id);
    const opt=list.map((l,i)=>`<option value="${i}" ${i===pos?'selected':''}>${esc(l.title)} · ${B.label(l.book.from,l.book.to,l.book.unit)}</option>`).join('');
    nav.innerHTML=`<button id="prevPart" class="link" ${pos<=0?'disabled':''}>${icon('ChevronLeft')}上一节</button><label>${icon('ListMusic')}<span>目录　${pos+1} / ${list.length}</span>${icon('ChevronDown')}<select id="jumpPart" aria-label="跳转章节">${opt}</select></label><button id="nextPart" class="link" ${pos>=list.length-1?'disabled':''}>下一节${icon('ChevronRight')}</button>`;
    $('#prevPart').onclick=()=>select(list[pos-1].id);
    $('#nextPart').onclick=()=>select(list[pos+1].id);
    $('#jumpPart').onchange=e=>select(list[+e.target.value].id);
  }
  function saveProgress(){
    if(!current)return;
    progress.line=player.line();
    if(!current.lines.length&&player.duration)progress.time=player.time;
    S.set(current.id,progress);
    const bar=$('.item.selected .mini');
    if(bar&&current.lines.length)bar.style.width=Math.min(100,100*(progress.visited||0)/current.lines.length)+'%';
  }
  function closeMenu(){$('#menu').hidden=true;$('#more').setAttribute('aria-expanded','false')}
  const player=TingPlayer.create({
    onLine:(n,scroll)=>{
      progress.visited=Math.max(progress.visited||0,n+1);saveProgress();syncKeys();
      if(mode==='read')highlight(scroll);
      else if(['write','translate'].includes(mode))exercise();
    },
    onState:({playing,loop})=>{
      if(playing)preview?.send('play');
      $('#play').innerHTML=icon(playing?'Pause':'Play');
      $('#play').title=playing?'暂停':'播放';
      $('#play').setAttribute('aria-label',$('#play').title);
      $('#loop').setAttribute('aria-pressed',String(loop));
      document.body.classList.toggle('playing',playing);
      const btn=$('.sentence.current .round');
      if(btn)btn.innerHTML=icon(playing?'Pause':'Volume2');
    },
    onTime:(time,end,hasAudio,index)=>{
      const pos=end?Math.round(time/end*1000):0;
      $('#seek').value=pos;$('#seek').style.setProperty('--pos',pos/10+'%');
      $('#elapsed').textContent=hasAudio?F.stamp(time):pad(index+1);
      $('#duration').textContent=hasAudio?F.stamp(end):pad(current?.lines.length||0);
      $('#seek').setAttribute('aria-valuetext',hasAudio?F.stamp(time)+' / '+F.stamp(end):'第 '+(index+1)+' 句');
      if(current&&!current.lines.length&&hasAudio&&end&&Math.floor(time)!==lastAudioTime){lastAudioTime=Math.floor(time);saveProgress()}
    },
    onTrack:(kind,cues,duration)=>{
      if(!current)return;
      const box=$('#syncNotice'), error=kind==='error', estimated=['estimate','mismatch'].includes(kind);
      $('#voiceType').innerHTML=icon(player.hasAudio()?'AudioLines':'Volume2')+(player.hasAudio()?'本地录音':'本机朗读');
      $('#count').textContent=label(current);
      box.hidden=!(error||estimated||kind==='timed');
      if(error){
        box.innerHTML=`${icon('TriangleAlert')}<span>这段录音无法播放，请换成浏览器支持的 MP3 或 WAV。</span><button data-act="edit">更换录音</button>`;
      }else if(!box.hidden){
        const info=kind==='mismatch'?'时间码与录音时长不符，已临时按句长估算。':estimated?'分句时间按句长估算，听不准时可以手动校准。':(current.manual?'已按手动校准时间同步':'已按字幕时间同步');
        box.innerHTML=`${icon(estimated?'Clock3':'CircleCheck')}<span>${info}</span><button data-act="sync">${icon('SlidersHorizontal')}校准时间</button>`;
      }
      if(mode==='read')renderRead();
    },notify
  });
  function find(id){return [...local,...demos].find(l=>l.id===id)}
  async function select(id,reset=false){
    const next=find(id)||demos[0], token=++version;
    closeDrawer();closeMenu();player.pause();
    if(current&&!reset&&find(current.id))saveProgress();
    let blob=null;
    if(next.audioName){
      try{blob=await S.audio(next.id)}catch{notify('暂时无法读取这段录音。')}
      if(token!==version)return;
      if(!blob)notify('未找到录音，请编辑资料并重新添加。');
    }
    current=next;sound=blob;
    progress=reset?{}:S.get(current.id,{});
    if(reset)S.set(current.id,undefined);
    lastAudioTime=-1;
    S.set('last',current.id);
    wordList=F.vocabulary(current.lines,dict);
    quiz={};mode='read';hideEn=hideZh=false;
    $('#player').dataset.art=current.art||'picnic';
    $('#groupName').textContent=current.demo?'原创示例':'我的导入';
    $('#subName').textContent=current.book?.title||current.subtitle||current.title;
    if(current.book)openBooks.add(current.book.id);
    bookNav();
    $('#lessonTitle').textContent=$('#lessonTitle').title=current.title;
    $('#lessonTitle').classList.toggle('long',current.title.length>26||/[\u3400-\u9fff]/.test(current.title)&&current.title.length>12);
    $('#translationTitle').textContent=current.book?B.label(current.book.from,current.book.to,current.book.unit)+' · '+current.book.title:current.subtitle||(current.audioName?current.audioName:current.lines.some(l=>l.zh)?'中英对照':'英文课文');
    $('#edit').innerHTML=icon(current.demo?'Copy':'PencilLine')+`<span>${current.demo?'复制并编辑':'编辑资料'}</span>`;
    $('#voiceType').innerHTML=icon(blob?'AudioLines':'Volume2')+(blob?'本地录音':'本机朗读');
    $('#count').textContent=label(current);
    $('#syncNotice').hidden=true;
    $('#loop').disabled=!current.lines.length;
    $('#seek').disabled=!blob&&current.lines.length<=1;
    player.set(current,blob,Number.isInteger(progress.line)?progress.line:0,progress.time||0);
    player.setSpeed(savedSpeed);
    $('#rate').value=[...$('#rate').options].find(o=>+o.value===savedSpeed).value;
    renderCatalog();setMode('read');main.scrollTop=0;
    if(!preview)$('#catalog .selected')?.scrollIntoView({block:'nearest'});
    if(player.line()>4)highlight(true);
  }
  const sym=()=>'<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  function num(n){return player.cues[n]?F.stamp(player.cues[n].start):pad(n+1)}
  function highlight(scroll){
    const n=player.line();
    const old=study.querySelector('.current'), row=study.querySelector('[data-row="'+n+'"]');
    if(!row)return;
    if(old&&old!==row){
      old.classList.remove('current');old.removeAttribute('aria-current');old.querySelector('.num').textContent=num(oldIndex);
      old.querySelector('.round').innerHTML=icon('Volume2');
    }
    oldIndex=n;row.classList.add('current');row.setAttribute('aria-current','true');
    row.querySelector('.num').innerHTML=sym();
    row.querySelector('.round').innerHTML=icon(player.active()?'Pause':'Volume2');
    if(scroll){
      const rect=row.getBoundingClientRect(),box=main.getBoundingClientRect();
      if(rect.bottom>box.bottom-16||rect.top<box.top+$('.controls').offsetHeight+8)row.scrollIntoView({block:'center',behavior:Math.abs(rect.top-box.top)>box.height*1.5||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    }
  }
  function visibility(btn,hidden,what){
    btn.innerHTML=icon(hidden?'EyeOff':'Eye')+(hidden?'显示':'隐藏')+what;
    btn.setAttribute('aria-pressed',String(hidden));
  }
  function renderRead(){
    if(!current)return;
    const zh=current.lines.some(l=>l.zh);
    $('#hideZh').hidden=!zh;visibility($('#hideEn'),hideEn,'原文');visibility($('#hideZh'),hideZh,'译文');
    $('#toggles').hidden=!current.lines.length;
    if(!current.lines.length){
      study.innerHTML=`<div class="blank">${icon('Headphones')}<h3>已导入录音</h3><p>现在就能听。补充字幕或课文后，还可以逐句练习。</p><button class="primary" data-act="edit">${icon('Plus')}补充课文</button></div>`;return
    }
    study.innerHTML=current.lines.map((l,i)=>`<button data-row="${i}" class="sentence${zh?'':' noZh'}" aria-label="播放第 ${i+1} 句"><span class="num">${num(i)}</span><span lang="en" class="en${hideEn?' mask':''}">${hideEn?'••••••••':esc(l.en)}</span>${zh?`<span class="zh${hideZh?' mask':''}">${hideZh?'••••••':esc(l.zh)}</span>`:''}<span class="round">${icon('Volume2')}</span></button>`).join('');
    highlight(false);
  }
  function setMode(next){
    player.pause();mode=next;
    for(const b of $$('#tabs button')){
      b.setAttribute('aria-pressed',String(b.dataset.mode===next));
      b.disabled=!current.lines.length&&b.dataset.mode!=='read';
    }
    $('#toggles').hidden=mode!=='read';
    if(mode==='read')renderRead();
    if(mode==='write'||mode==='translate')exercise();
    if(mode==='words')words();
    syncKeys();
  }
  const practice=()=>['write','translate'].includes(mode);
  const validLines=()=>current.lines.map((l,i)=>mode!=='translate'||l.zh?i:-1).filter(i=>i!==-1);
  function syncKeys(){
    const list=validLines(),n=player.line();
    $('#prev').disabled=!list.some(i=>i<n);$('#next').disabled=!list.some(i=>i>n);
  }
  function step(by,force=false){
    const n=player.line(),list=validLines();
    const i=by===1?list.find(i=>i>n):list.reverse().find(i=>i<n);
    if(i!=null)player.go(i,force||player.active(),practice());
    syncKeys();
  }
  function exercise(){
    const list=validLines(),i=player.line(),l=current.lines[i], trans=mode==='translate';
    syncKeys();
    if(!list.length){
      study.innerHTML=`<div class="blank">${icon('Languages')}<h3>这篇课文还没有译文</h3><p>在编辑页给英文句子补充中文，就能练习双向翻译。</p><button class="soft" data-act="edit">${icon('PencilLine')}添加译文</button></div>`;return;
    }
    if(!list.includes(i)){player.go(list.find(n=>n>i)??list[0],false,true);return}
    const direction=trans?(reverse?'英译中':'中译英'):'听写';
    const key=direction+i, value=quiz[key]||'';
    const answer=reverse&&trans?l.zh:l.en;
    study.innerHTML=`<form id="practice">
      <div class="exerciseTitle"><b>${direction}　${list.indexOf(i)+1} / ${list.length}</b>${trans?`<button type="button" class="link" data-act="reverse">${icon('ArrowUpDown')}切换为${reverse?'中译英':'英译中'}</button>`:'<small>忽略大小写和标点</small>'}</div>
      <p class="prompt">${trans?esc(reverse?l.en:l.zh):'听一听，写下你听到的句子。'}</p>
      <button class="soft" type="button" data-act="replay">${icon('Volume2')}播放本句</button>
      <textarea id="answer" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="我的答案" placeholder="${trans?'写下你的翻译':'在这里输入听到的英文…'}">${esc(value)}</textarea>
      <div id="feedback" role="status" hidden></div>
      <div class="practiceFoot"><button type="button" class="link" id="reveal">查看参考</button><div><button class="primary">检查答案</button><button type="button" class="ghost" data-act="forward" ${list.at(-1)===i?'disabled':''}>下一句${icon('ChevronRight')}</button></div></div>
    </form>`;
    const input=$('#answer'),feedback=$('#feedback');
    input.oninput=()=>{quiz[key]=input.value;feedback.hidden=true};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('#practice').requestSubmit()}};
    $('#practice').onsubmit=e=>{
      e.preventDefault();
      if(!F.normalize(input.value)){input.focus();return}
      const good=F.normalize(input.value)===F.normalize(answer);
      feedback.hidden=false;feedback.className=good?'pass':'try';
      feedback.textContent=good?'答对了！':trans?'表达可以有多种，参考译法为「'+answer+'」':'再听一遍，检查一下拼写。';
      if(good){progress.solved=Array.from(new Set([...(progress.solved||[]),key]));saveProgress()}
    };
    $('#reveal').onclick=()=>{feedback.hidden=false;feedback.className='hint';feedback.textContent=answer};
  }
  function words(){
    study.innerHTML=`<div class="words">
    <div class="wordTop"><div><h3>本课单词 · ${wordList.length}</h3><p>优先采用你导入的中英词对，其余来自本机词库匹配。</p></div></div>
    ${wordList.length?`<div class="wordGrid">${wordList.map(w=>`<div><b>${esc(w.en)}</b><span>${esc(w.zh)}</span></div>`).join('')}</div>`:''}
    ${wordList.length<4?`<div class="smallTip">可以导入自己的双语词表，每行写一个词和中文意思，如 apple | 苹果。<button class="link" data-act="add">导入词表</button></div>`:''}</div>`;
  }
  const transfer=TingTransfer({
    $, $$,icon,esc,notify,sheet,player,
    current:()=>current, items:()=>local, audio:()=>sound,
    openLesson:id=>{$('#search').value='';return select(id)},
    async save(entries,focusId){
      await S.change(entries);
      const ids=new Set(entries.map(e=>e.lesson.id));
      local=[...entries.map(e=>e.lesson),...local.filter(l=>!ids.has(l.id))].sort((a,b)=>b.created-a.created);
      for(const {lesson,progress:prior} of entries){
        if(prior!==undefined)S.set(lesson.id,prior);
      }
      $('#search').value='';
      const first=entries[0];
      const entry=first.lesson.book&&entries.length>1?entries.find(e=>e.lesson.book?.id===first.lesson.book.id&&/^第 1(?: 课|–)/.test(e.lesson.title))||first:first;
      await select(focusId||entry.lesson.id,entry.reset===true);
    },
    async remove(ids){
      const removed=new Set(ids);
      await S.change([],ids);
      local=local.filter(l=>!removed.has(l.id));
      for(const id of ids)S.set(id,undefined);
      if(removed.has(current.id))await select(local[0]?.id||demos[0].id);
      else {renderCatalog();bookNav()}
    }
  });
  const actions={
    add:()=>preview?preview.send('import'):transfer.start(),
    edit:()=>transfer.edit(),
    sync:()=>transfer.sync(),
    remove:()=>transfer.confirmDelete([current]),
    export:()=>transfer.exportData([current]),
    exportBook:()=>transfer.exportData(parts(current.book.id)),
    removeBook:()=>transfer.confirmDelete(parts(current.book.id),true),
    manage:()=>transfer.manage(),
    replay:()=>player.play(player.line(),true),
    forward:()=>step(1,mode==='write'),
    reverse:()=>{player.pause();reverse=!reverse;exercise()}
  };
  $('#import').onclick=actions.add;
  $('#privacy').onclick=$('#manage').onclick=actions.manage;
  $('#edit').onclick=actions.edit;
  $('#more').onclick=()=>{
    if(!$('#menu').hidden){closeMenu();return}
    const items=[['edit',current.demo?'复制并编辑':'编辑资料','PencilLine'],['export','导出本课','FileDown'],['manage','管理与备份','FolderCog']];
    if(player.cues.length&&!current.demo)items.splice(1,0,['sync','校准时间','SlidersHorizontal']);
    if(current.book)items.splice(items.length-1,0,['exportBook','导出整本书','BookOpenText']);
    if(!current.demo)items.push(['remove',current.book?'删除本节':'删除资料','Trash2']);
    if(current.book)items.push(['removeBook','删除整本书','Trash2']);
    $('#menu').innerHTML=items.map(([act,label,img])=>`<button data-act="${act}" class="${act.startsWith('remove')?'red':''}">${icon(img)}${label}</button>`).join('');
    $('#menu').hidden=false;$('#more').setAttribute('aria-expanded','true');
  };
  $('#catalog').onclick=e=>{
    const card=e.target.closest('[data-id]'),volume=e.target.closest('[data-book]');
    if(volume){
      const id=volume.dataset.book;
      if(openBooks.has(id))openBooks.delete(id);else openBooks.add(id);
      if($('#search').value){$('#search').value='';openBooks.add(id)}
      renderCatalog();
    }else if(card)select(card.dataset.id);
    else if(e.target.closest('[data-add]'))actions.add();
  };
  $('#search').oninput=renderCatalog;
  $('#tabs').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn||btn.disabled)return;
    setMode(btn.dataset.mode);
  };
  document.addEventListener('click',e=>{
    const action=e.target.closest('[data-act]');
    if(!e.target.closest('#more'))closeMenu();
    if(action&&!action.disabled&&Object.hasOwn(actions,action.dataset.act))actions[action.dataset.act]();
  });
  $('#hideEn').onclick=()=>{hideEn=!hideEn;renderRead()};
  $('#hideZh').onclick=()=>{hideZh=!hideZh;renderRead()};
  $('#play').onclick=()=>player.toggle(practice());
  $('#prev').onclick=()=>step(-1);
  $('#next').onclick=()=>step(1);
  $('#loop').onclick=()=>player.repeat();
  $('#rate').onchange=e=>{savedSpeed=Number(e.target.value);player.setSpeed(savedSpeed);S.set('speed',savedSpeed)};
  $('#seek').oninput=e=>{player.seek(e.target.value/1000);syncKeys()};
  study.addEventListener('click',e=>{
    const row=e.target.closest('.sentence');if(!row)return;
    const n=Number(row.dataset.row);
    if(player.active()&&player.line()===n)player.pause();
    else{player.play(n,true);progress.visited=Math.max(progress.visited||0,n+1);saveProgress()}
    syncKeys();
  });
  document.addEventListener('keydown',e=>{
    if(sheet.open||e.isComposing)return;
    if(e.key==='Escape'){closeDrawer();closeMenu();return}
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,button,a,select,[contenteditable]'))return;
    if(e.code==='Space'){e.preventDefault();player.toggle(practice())}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  });
  let dragDepth=0;
  const dragging=e=>e.dataTransfer?.types.includes('Files');
  document.addEventListener('dragenter',e=>{if(dragging(e)){e.preventDefault();dragDepth++;if(!sheet.open)document.body.classList.add('over')}});
  document.addEventListener('dragleave',()=>{dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)document.body.classList.remove('over')});
  document.addEventListener('dragover',e=>{if(dragging(e))e.preventDefault()});
  document.addEventListener('drop',e=>{
    if(!dragging(e))return;
    e.preventDefault();dragDepth=0;document.body.classList.remove('over');
    if(preview){notify('请点「导入资料」进入学习空间，再选择文件。');return}
    if(!sheet.open)transfer.start([...e.dataTransfer.files]);
    else if(sheet.querySelector('#chooseFiles'))transfer.drop([...e.dataTransfer.files]);
  });
  window.addEventListener('pagehide',()=>{player.pause();saveProgress()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveProgress()});
  local=await S.open();
  if(S.transient){
    $('#warning').hidden=false;
    $('#warning').textContent='临时模式 · 当前浏览器无法持久保存资料，关闭或刷新页面前请先导出备份。';
    $('#privacy b').textContent='本次临时使用';
  }
  await select(S.get('last',''));
  if(preview){
    $('#homeLink').onclick=e=>{e.preventDefault();preview.send('home')};
    $('#sidebar h2').lastChild.textContent='课程目录';
    preview.controls(async action=>{
      player.pause();
      if(action==='pause')return;
      if(current!==demos[0])await select(demos[0].id);
      closeDrawer();
      hideEn=hideZh=reverse=false;
      player.go(0,false);
      setMode(action);
      main.scrollTop=action==='read'?0:$('.land').offsetHeight;
      if(action==='read')player.play(0,true);
    });
  }else{
    const url=new URL(location.href);
    if(url.searchParams.get('import')==='1'){
      url.searchParams.delete('import');
      history.replaceState(history.state,'',url);
      transfer.start();
    }
  }
  document.body.dataset.ready='true';
})().catch(e=>{
  console.error(e);
  const warning=document.querySelector('#warning');
  warning.hidden=false;
  warning.textContent='打开体验版失败。请完整解压全部文件，使用新版 Chrome 或 Safari 打开 index.html。';
});
