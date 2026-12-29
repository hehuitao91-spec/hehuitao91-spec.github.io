/* Recognise a user-supplied page reference locally. No network or site text. */
(function(root,factory){
  if(typeof module!=='undefined'&&module.exports)module.exports=factory(require('./formats.js'));
  else root.TingPageText=factory(root.TingFormats);
})(globalThis,function(F){
  'use strict';
  function reference(input){
    const raw=String(input||'').trim();
    if(!/^https:\/\//i.test(raw)||/[\x00-\x20\\]/.test(raw))return null;
    let u;
    try{u=new URL(raw.replace(/&amp;/gi,'&'))}catch{return null}
    if(u.username||u.password||u.port||!['www.youzack.com','youzack.com'].includes(u.hostname))return null;
    const path=u.pathname.replace(/\/+$/,'').toLowerCase();
    const kind={'':'home','/listeningexercise':'home','/listeningexercise/index':'home',
      '/listeningexercise/categoryindex':'category','/listeningexercise/albumindex':'album',
      '/listeningexercise/episode':'episode'}[path];
    if(!kind)return null;
    const ids=[...u.searchParams].filter(([k])=>k.toLowerCase()==='id').map(([,v])=>v);
    const id=ids.length===1&&/^[1-9]\d{0,8}$/.test(ids[0])?Number(ids[0]):0;
    const single=kind==='episode'&&id>0;
    const label={home:'听力首页',category:'分类页',album:'课程目录',episode:'单课页面'}[kind]+(single?' · '+id:'');
    // Keep the public episode ID only. No host-specific book list, URL or tokens.
    const courseKey=single?'episode-'+id:'';
    // Only navigate in response to an explicit click. Discard unrelated parameters.
    const media=[...u.searchParams].find(([key])=>key.toLowerCase()==='mediatype')?.[1];
    u.search='';u.hash='';
    if(id&&kind!=='home')u.searchParams.set(kind==='episode'?'Id':'id',String(id));
    if(kind==='episode'&&id&&['audio','video'].includes(media))u.searchParams.set('mediaType',media);
    return {label,kind,courseKey,href:kind==='home'||id?u.href:''};
  }
  function validKey(key){
    return typeof key==='string'&&/^episode-[1-9]\d{0,8}$/.test(key);
  }
  function matching(list,ref){
    if(!validKey(ref?.courseKey))return [];
    return list.filter(l=>l.lines?.length&&l.courseKey===ref.courseKey).map(lesson=>({lesson}));
  }
  const control=/^(?:All Sentences?|Clear Sentences?|Close|Choose Episode|Subtitle|Show Subtitle|Mark this sentence(?:\s*\(\s*\d+\s*\))?|Delete|Stop Loop|Loop Sentence|Audio Video|Why Play Speed Not Work\?|(?:\d+\s*)?[x×]\s*[\d.]+|[\d.]+\s*x\s*speed|全部句子|所有句子|清空句子|全部字幕|选择课文|选择节目|显示字幕|隐藏字幕|标记本句|收藏此句|取消收藏|清除句子|免责声明|隐私政策|关闭|[<>‹›✔√×←→]+)$/i;
  const nav=/^(?:home|首页|主页)\s*[>›»]|^\s*\[\d+:\d\d\]\s*\[(?:audio|video|音频|视频)\]/i;
  const footer=/^(?:email|邮箱|联系邮箱)\s*[:：].*@|^(?:disclaimer|免责声明)\s*[|｜]\s*(?:privacy|隐私)/i;
  function clean(input){
    if(input.length>1000000)throw Error('粘贴的内容较长，请按课分开导入。');
    let removed=0;
    const rows=[];
    for(let line of input.replace(/[\u200b\ufeff]/g,'').split(/\r\n?|\n/)){
      line=line.trim().replace(/[\t\u00a0 ]+/g,' ');
      if(!line)continue;
      if(control.test(line)||footer.test(line)||nav.test(line)||/^https?:\/\/\S+$/i.test(line)||
        /\b(?:subtitle|字幕)\b.*(?:choose episode|all sentences)|(?:字幕.*选(?:择|集).*句子)|^<\s*>.*(?:subtitle|字幕)|^{{.*}}$/i.test(line)||
        /^(?:the browser version you are using is too old|您的浏览器版本过低)/i.test(line)){
        removed++;continue;
      }
      line=line.replace(/^(?:\[\d{1,3}:\d\d(?::\d\d)?(?:[.,]\d{1,3})?\]|\(?\d{1,3}[.、)])\s+(?=[a-z\u3400-\u9fff])/i,'');
      if(/^\d{1,3}[:：]\d{2}(?:[.,]\d+)?$/.test(line)){removed++;continue}
      if(line)rows.push(line);
    }
    const text=rows.join('\n');
    if(!/[a-z]{2}/i.test(text))throw Error('还没有读到英文正文。请在原页展开「全部句子」（All Sentences），再选中课文复制。');
    return {text,removed};
  }
  function introduction(text){
    const lines=text.split('\n',7);
    if(!/^lesson\s*\d+\b/i.test(lines[0]))return 0;
    const index=lines.slice(1,4).findIndex(t=>/^listen to the (?:tape|recording)\b.*\banswer\b.*\bquestion(?:s)?\b/i.test(t));
    if(index<0)return 0;
    const end=index+2;
    if(!lines[end]||!lines[end+1]||!/[?？]$/.test(lines[end]))return 0;
    return end+1;
  }
  function parse(input,{strip=true,bodyOnly=false}={}){
    const source=strip?clean(input):{text:input,removed:0};
    const count=strip&&bodyOnly?introduction(source.text):0;
    const text=count?source.text.split('\n').slice(count).join('\n'):source.text;
    const lines=F.parse(text,'txt',true);
    return {text,removed:source.removed+count,lines};
  }
  return {reference,matching,validKey,clean,introduction,parse};
});
