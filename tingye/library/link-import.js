/* Explicit, user-triggered HTTPS imports. File contents never leave this device. */
(function(root,factory){
  if(typeof module!=='undefined'&&module.exports)module.exports=factory();
  else root.TingLinks=factory();
})(globalThis,function(){
  'use strict';
  const example='https://raw.githubusercontent.com/GITenberg/The-Tale-of-Peter-Rabbit_14838/master/14838.txt';
  const offline='https://demo.tingye.example/Forest-School.pdf';
  const MB=1048576, limit=100*MB;
  const types={'text/plain':'txt','text/markdown':'md','text/csv':'csv','text/tab-separated-values':'tsv',
    'application/x-subrip':'srt','text/vtt':'vtt','application/pdf':'pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'docx','application/epub+zip':'epub'};
  const textTypes=['txt','csv','tsv','md','srt','vtt','lrc'];
  const web='链接返回了网页。请改用文件下载直链，或将有权使用的文件下载后选「选择文件」。';
  const blocked='未能读取链接。网站可能不允许跨站读取、需要跳转或网络不可用。可下载到本机后选「选择文件」。';
  const unsupported='仅支持 PDF、EPUB、DOCX、纯文本、字幕和词表的直链。请检查文件格式。';
  function address(input){
    const raw=String(input||'').trim();
    if(!raw)throw Error('先粘贴一个文件链接，或试用示例。');
    let url;
    try{url=new URL(raw)}catch{throw Error('请粘贴完整的 HTTPS 文件直链。')}
    if(!/^https:\/\//i.test(raw)||url.protocol!=='https:'||url.username||url.password||/[\u0000-\u0020\\]/.test(raw))
      throw Error('请使用不含账号、密码或空格的 HTTPS 文件直链。');
    const h=url.hostname.replace(/\.$/,'');
    if(!h.includes('.')||h.includes(':')||/(?:^|\.)(?:localhost|local|internal|lan|home|home\.arpa|intranet|localdomain|test|invalid)$|^\d+(?:\.\d+){3}$/i.test(h))
      throw Error('仅支持公开网站的域名。本机文件请直接选「选择文件」。');
    url.hash='';
    return url;
  }
  function nameOf(url){
    let name=url.pathname.split('/').pop();
    try{name=decodeURIComponent(name)}catch{}
    return name.normalize('NFKC').replace(/[\x00-\x1f\x7f\\/:*?"<>|\u202a-\u202e\u2066-\u2069]/g,'_').trim();
  }
  function detect(name,mime,bytes){
    if(!bytes.length)throw Error('链接返回了空文件。');
    const ext=(name.match(/\.([a-z0-9]{1,10})$/i)?.[1]||'').toLowerCase();
    const head=new TextDecoder().decode(bytes.slice(0,4096)).trimStart();
    if(/html|xml/i.test(mime)||/^(?:<!--[\s\S]*?-->\s*)*<(?:!doctype|html|head|body|script|meta|title|div|form|\?xml|svg|iframe)\b/i.test(head))throw Error(web);
    if(head.startsWith('%PDF-'))return 'pdf';
    if(ext==='pdf'||mime==='application/pdf')throw Error('文件内容与 PDF 格式不符，请检查下载地址。');
    if(bytes[0]===80&&bytes[1]===75){
      if(ext==='docx'||types[mime]==='docx')return 'docx';
      if(ext==='epub'||types[mime]==='epub')return 'epub';
      throw Error('压缩包请先保存在本机，再用「选择文件」导入听页备份。');
    }
    if(/(?:java|ecma)script|json|^image\/|^audio\/|^video\//i.test(mime)||/^(?:js|mjs|json|php|exe|css|html?|xml|docx|zip)$/i.test(ext)&&mime!=='text/plain')throw Error(unsupported);
    const utf16=(bytes[0]===255&&bytes[1]===254)||(bytes[0]===254&&bytes[1]===255);
    if(!utf16&&/[\x00-\x08\x0e-\x1a]/.test(head))throw Error(unsupported);
    const format=textTypes.includes(ext)?ext:types[mime];
    if(!textTypes.includes(format)||/^(?:js|mjs|json|exe|css|html?|xml|docx|zip)$/.test(ext))throw Error(unsupported);
    return format;
  }
  async function read(input,{signal,onProgress=()=>{},request=globalThis.fetch.bind(globalThis)}={}){
    const url=address(input);
    signal?.throwIfAborted();
    if(url.href===offline){
      const bytes=Uint8Array.from(atob(rootExample()),c=>c.charCodeAt(0));
      return new File([bytes],'Forest School.pdf',{type:'application/pdf'});
    }
    const timer=new AbortController();
    const cancel=()=>timer.abort();
    signal?.addEventListener('abort',cancel,{once:true});
    let idle,reader,finished=false;
    const watch=()=>{clearTimeout(idle);idle=setTimeout(cancel,30000)};
    const timeout=setTimeout(cancel,180000);
    try{
      watch();
      const response=await request(url.href,{method:'GET',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
        redirect:'error',cache:'no-store',signal:timer.signal});
      if(!response.ok)throw Error([401,403].includes(response.status)?'该文件需要登录或没有读取权限，请改用本地文件。':
        response.status===404?'未找到文件，链接可能已失效。':'网站暂时未提供文件（'+response.status+'）。');
      const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
      if(/html|xml/.test(mime))throw Error(web);
      const total=Number(response.headers.get('content-length'))||0;
      if(total>limit)throw Error('链接导入最多 100 MB。大文件请下载到本机再导入。');
      if(!response.body)throw Error('未读到文件，请检查链接。');
      reader=response.body.getReader();
      const chunks=[];let size=0;
      for(;;){
        const {done,value}=await reader.read();
        timer.signal.throwIfAborted();
        if(done)break;
        size+=value.length;
        if(size>limit)throw Error('链接导入最多 100 MB。大文件请下载到本机再导入。');
        chunks.push(value);onProgress(size,total);watch();
      }
      const name=nameOf(url),blob=new Blob(chunks),bytes=new Uint8Array(await blob.slice(0,4096).arrayBuffer());
      const format=detect(name,mime,bytes);
      if(format!=='pdf'&&size>(format==='epub'?50:format==='docx'?30:3)*MB)throw Error('资料较大，请分篇导入。文本限 3 MB，Word 限 30 MB，EPUB 限 50 MB。');
      const stem=(url.href===example?'The Tale of Peter Rabbit':name.replace(/\.[a-z0-9]{1,10}$/i,'').slice(0,115))||'链接资料';
      signal?.throwIfAborted();
      finished=true;
      return new File([blob],stem+'.'+format,{type:mime});
    }catch(e){
      signal?.throwIfAborted();
      if(timer.signal.aborted)throw Error('读取超时，请重试或改用本地文件。');
      if(e instanceof TypeError||e.name==='NetworkError')throw Error(blocked);
      throw e;
    }finally{
      clearTimeout(idle);clearTimeout(timeout);signal?.removeEventListener('abort',cancel);
      if(!finished){cancel();reader?.cancel().catch(()=>{})}
      reader?.releaseLock();
    }
  }
  function rootExample(){return globalThis.TingSamplePDF}
  // Extract the story for the preview only. Keep the source and licensing link visible.
  function story(raw){
    const complete=raw.replace(/\r\n?/g,'\n');
    const body=complete.match(/^\*{3} START OF .*?\*{3}([\s\S]*?)^\*{3} END OF /mi)?.[1];
    if(!body)return raw;
    const first=body.search(/^Once upon a time\b/m),last=body.search(/^\s*THE END\s*$/m);
    if(first<0||last<=first)return raw;
    return body.slice(first,last).replace(/^\[Illustration\]\s*$/gmi,'').split(/\n\s*\n/)
      .map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n').replace(/--\n/g,' — ');
  }
  return {example,offline,address,read,detect,story};
});
