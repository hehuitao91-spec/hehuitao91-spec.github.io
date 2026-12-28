(function(root,factory){const b=factory();if(typeof module==='object'&&module.exports)module.exports=b;else root.Banks=b})(globalThis,function(){
  'use strict';
  const str=x=>String(x??'').trim();
  function data(text,sep){
    let row=[],result=[],s='',quotes=false;
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'&&(!s||quotes)){
        if(quotes&&text[i+1]==='"'){s+='"';i++}else quotes=!quotes;
      }else if(ch===sep&&!quotes){row.push(s);s=''}
      else if(ch==='\n'&&!quotes){row.push(s);result.push(row);row=[];s=''}
      else s+=ch;
    }
    if(quotes)throw Error('引号未闭合，请检查表格。');
    if(s||row.length){row.push(s);result.push(row)}return result;
  }
  const letters=['A','B','C','D'];
  function numeric(s){
    const value=s.replace(/^−/,'-');
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value)&&Number.isFinite(+value)?+value:s;
  }
  const explicit=q=>q?.options!==undefined||letters.some(l=>q?.[l]!==undefined);
  const answerOf=q=>str(q?.answer??q?.['答案']??q?.['正确答案']);
  function normalize(input){
    if(!Array.isArray(input)||!input.length)throw Error('没有读到题目，请检查文件。');
    // 干扰项只从简答题取。同一个数的不同写法不能同时出现在备选项里。
    const answers=new Map();
    for(const q of input)if(!explicit(q)){
      const a=answerOf(q);if(a)answers.set(numeric(a),a);
    }
    const pool=[...answers.values()];
    return input.map((q,i)=>{
      const fail=msg=>{throw Error(`第 ${i+1} 题${msg}`)};
      if(!q||typeof q!=='object'||Array.isArray(q))fail('格式有误');
      const prompt=str(q.prompt??q.question??q['题目']??q['题干']??q['问题']);if(!prompt)fail('缺少题干');
      const a=answerOf(q),index=q.correctIndex;
      const hasIndex=index!=null&&!(typeof index==='string'&&!str(index));
      let opts=[],k=-1;
      if(!explicit(q)){
        if(hasIndex)fail('指定 correctIndex 时须填写四个选项');
        if(!a)fail('缺少答案');
        const key=numeric(a);
        for(let j=0;j<pool.length&&opts.length<3;j++){
          const text=pool[(i+j)%pool.length];if(numeric(text)!==key)opts.push(text);
        }
        if(typeof key==='number')for(const delta of [1,-1,2,3,10]){
          if(opts.length===3)break;
          const value=Number((key+delta).toPrecision(15));
          if(Number.isFinite(value)&&value!==key&&!answers.has(value)&&!opts.includes(String(value)))opts.push(String(value));
        }
        if(opts.length<3)fail('需要 3 个干扰项。两列文字题库请提供至少 4 个不同答案，或使用四选项模板。');
        k=(i*3+1)%4;opts.splice(k,0,a);
      }else{
        if(q.options!==undefined&&!Array.isArray(q.options))fail('的 options 应为四个选项组成的数组');
        opts=q.options?Array.from(q.options,str):letters.map(l=>str(q[l]));
        if(opts.length!==4||opts.some(v=>!v)||new Set(opts).size!==4)fail('需要 4 个不同的非空选项');
        if(a){
          const letter=a.normalize('NFKC').toUpperCase();
          if(letters.includes(letter))k=letters.indexOf(letter);
          else if(opts.includes(a))k=opts.indexOf(a);
          else if(/^[1-4]$/.test(a))k=Number(a)-1;
          else fail('的答案无效，请填写 A、B、C 或 D');
        }
        if(hasIndex){
          if(!['number','string'].includes(typeof index)||!/^[0-3]$/.test(str(index)))fail('的 correctIndex 必须是 0 至 3 的整数');
          if(k>=0&&k!==Number(index))fail('的答案与 correctIndex 不一致');
          k=Number(index);
        }
        if(k<0)fail('缺少答案，请填写 A、B、C 或 D');
      }
      return {id:String(i+1),prompt,options:opts,correctIndex:k,explanation:str(q.explanation??q.explain??q['解析'])};
    });
  }
  function rows(arr){
    if(!Array.isArray(arr)||!arr.every(Array.isArray))throw Error('请将每道题放在单独一行');
    const rs=arr.map(r=>Array.from(r,str)).filter(r=>r.some(Boolean));if(!rs.length)throw Error('表格为空');
    // 在整张表上确定题型，避免把漏填 B、C、D 和答案的行当成两列题。
    const header=rs[0].map(t=>t.normalize('NFKC').toLowerCase().replace(/\s/g,''));
    const find=re=>header.findIndex(v=>re.test(v));
    let prompt=find(/^(题干|题目|问题|prompt|question|题目内容)$/),idx=find(/^correctindex$/);
    let ans=find(/^(答案|正确答案|正确选项|answer)$/),exp=find(/^(解析|答案解析|解释|explanation|explain)$/);
    const optionHeaders=letters.map((l,i)=>new RegExp(`^(?:选项|option)?${l}$|^${l}选项$|^选项${i+1}$`,'i'));
    let cols=optionHeaders.map(find);
    const has=prompt>=0&&(ans>=0||idx>=0||cols.every(j=>j>=0));
    let width;
    if(has){
      rs.shift();width=header.length;
      if(ans<0&&idx<0)throw Error('表头缺少答案列，请添加“答案”或 correctIndex');
      if(optionHeaders.some(re=>header.filter(v=>re.test(v)).length>1))throw Error('表头含重复选项列，请检查 A、B、C、D');
      if(cols.every(j=>j<0)&&idx<0&&header.filter(Boolean).length<6)cols=[];
      else if(cols.some(j=>j<0))throw Error('请在表头写全 A、B、C、D 四个选项');
    }else{
      const short=rs.every(r=>r.length<6&&!r.slice(2).some(Boolean));
      prompt=0;idx=-1;ans=short?1:5;exp=short?-1:6;cols=short?[]:[1,2,3,4];width=short?2:7;
    }
    return normalize(rs.map((r,i)=>{
      if(r.slice(width).some(Boolean))throw Error(`第 ${i+1} 题列数过多，请检查分隔符，含分隔符的内容请用英文双引号括起`);
      const q={prompt:r[prompt],answer:r[ans],correctIndex:r[idx],explanation:r[exp]};
      if(cols.length)q.options=cols.map(j=>r[j]);
      return q;
    }));
  }
  function json(text){
    try{return JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('JSON 格式有误，请检查双引号、逗号和括号。')}
  }
  function fromJSON(obj){
    const r=obj?.questions??obj;return Array.isArray(r?.[0])?rows(r):normalize(r);
  }
  function parse(text,format){
    text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
    if(format==='json'||format==='txt'&&/^\s*(?:\[\s*[\[\]{}]|\{\s*")/.test(text))return fromJSON(json(text));
    const first=text.split('\n').find(line=>line.trim())||'';
    let sep;
    if(format==='tsv')sep='\t';
    else if(format==='csv')sep=first.includes(';')&&!first.includes(',')?';':',';
    else{
      const candidates=['\t','|',',','，','；',';','：'].filter(ch=>first.includes(ch));
      sep=candidates.find(ch=>[2,6,7].includes(first.split(ch).length))||candidates[0];
    }
    if(!sep)return rows(text.split('\n').map(l=>l.trim().split(/\s+/)));
    return rows(data(text,sep));
  }
  function csv(rs){return '\ufeff'+rs.map(row=>row.map(v=>{let a=String(v??'');if(/^[\s]*[=+@-]/.test(a))a="'"+a;return '"'+a.replace(/"/g,'""')+'"'}).join(',')).join('\r\n')}
  // 新成绩使用毫秒时间戳，旧版课堂包只有本地显示时间，如 2026/9/8 14:03:00。
  function scoreTime(entry){
    if(Number.isSafeInteger(entry.playedAt)&&entry.playedAt>0)return entry.playedAt;
    const date=str(entry.date);
    const parts=/^(\d{4})[年\/-](\d{1,2})[月\/-](\d{1,2})日?(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(date);
    if(parts){
      const [y,m,d,h,min,sec]=parts.slice(1).map(v=>Number(v||0));
      const t=new Date(y,m-1,d,h,min,sec);
      if(t.getFullYear()===y&&t.getMonth()===m-1&&t.getDate()===d&&h<24&&min<60&&sec<60)return t.getTime();
    }
    const iso=/^\d{4}-\d\d-\d\dT/.test(date)?Date.parse(date):NaN;
    return Number.isFinite(iso)?iso:-Infinity;
  }
  function mergeHistory(local,incoming=[]){
    // 同一份备份重复导入时不挤掉其他成绩。同一秒内不同选手的记录分别保留。
    const seen=new Set(),rows=[];
    for(const entry of local.concat(incoming)){
      if(!entry||!Number.isFinite(entry.points))continue;
      const time=scoreTime(entry);
      if(Number.isFinite(time)){
        const key=JSON.stringify(entry);
        if(seen.has(key))continue;
        seen.add(key);
      }
      rows.push({entry,time});
    }
    // 同时或时间未知时维持原顺序，本机记录优先。
    return rows.sort((a,b)=>a.time===b.time?0:b.time-a.time).slice(0,30).map(row=>row.entry);
  }
  // 分类按名称合并，保留用户的顺序和空分类。旧版「自定义」只表示来源。
  function categories(names,items){
    return [...new Set([...names,...items.map(b=>b.category)].filter(n=>typeof n==='string').map(str).filter(Boolean))];
  }
  function changeCategory(names,items,index,value){
    const name=str(value),next=names.slice(),old=names[index];
    if(index!==-1&&!old)throw Error('没有找到该分类');
    if(value!==null&&!name)throw Error('请填写分类名称');
    if(name!==old&&names.includes(name))throw Error('这个分类已经存在');
    if(index===-1)next.push(name);
    else if(name)next[index]=name;
    else next.splice(index,1);
    const updated=old?items.map(b=>b.category===old?{...b,category:name}:b):items;
    return {names:next,items:updated};
  }
  function classroom(v){
    if(v.version!=null&&v.version!==1)throw Error('不支持此课堂包版本，请使用版本 1。');
    if(!Array.isArray(v.banks)||!Array.isArray(v.roster)||!Array.isArray(v.draw??[])||!Array.isArray(v.history??[]))throw Error('课堂包格式有误，请检查题库、名单、抽取进度和成绩。');
    if(!Array.isArray(v.categories??[])||!(v.categories??[]).every(n=>typeof n==='string'))throw Error('课堂包分类格式有误');
    const stamp=Date.now();
    const items=v.banks.map((b,i)=>{
      const title=str(b?.title);if(!title)throw Error(`课堂包第 ${i+1} 个题库缺少名称`);
      let questions;
      try{questions=normalize(b.questions)}catch(e){throw Error(`《${title}》${e.message}`)}
      return {id:'set'+stamp+'-'+i,title,category:typeof b.category==='string'?str(b.category):'',theme:[0,1,2].includes(b.theme)?b.theme:0,questions};
    });
    const names=[...new Set(v.roster.map(str).filter(Boolean))];
    const draw=[...new Set((v.draw??[]).map(str).filter(n=>names.includes(n)))];
    const history=mergeHistory(v.history??[]);
    return {items,names,draw,history,categories:categories(v.categories??[],items)};
  }
  return {parse,rows,normalize,csv,json,fromJSON,classroom,mergeHistory,categories,changeCategory};
});
