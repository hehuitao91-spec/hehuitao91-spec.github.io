// Landing page and sample player. Only the full learning page opens the user's library.
(() => {
'use strict'
const $=q=>document.querySelector(q), all=q=>[...document.querySelectorAll(q)]
const bar=$('#bar'),hamb=$('#hamb'),nav=$('#nav'),stage=$('.stage'),frame=$('#app')
function menu(open){
  nav.classList.toggle('open',open)
  hamb.setAttribute('aria-expanded',open)
  hamb.setAttribute('aria-label',open?'关闭导航':'展开导航')
  updateNav()
}
hamb.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!hamb.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);hamb.focus()}})
const panels=all('[data-nav]')
panels.forEach(panel=>{
  const anchor=document.createElement('a')
  anchor.href='#'+panel.id
  anchor.setAttribute('aria-label',panel.dataset.nav)
  $('#rail').append(anchor)
})
const anchors=all('nav a,#rail a')
function updateNav(){
  bar.classList.toggle('solid',scrollY>20||nav.classList.contains('open'))
  const current=panels.filter(p=>p.getBoundingClientRect().top<innerHeight*.34).pop()||panels[0]
  anchors.forEach(a=>a.classList.toggle('current',a.hash==='#'+current.id))
  stage.classList.toggle('active',stage.getBoundingClientRect().top<170)
}
addEventListener('scroll',updateNav,{passive:true})
addEventListener('resize',updateNav)
updateNav()
const target=location.protocol==='file:'?'*':location.origin
let ready=false,pending=''
function tell(action){
 if(!ready){pending=action;return}
 frame.contentWindow.postMessage({type:'ty-control',action},target)
}
addEventListener('message',e=>{
 if(e.source!==frame.contentWindow||e.data?.type!=='ty-preview'||(target!=='*'&&e.origin!==target))return
 switch(e.data.action){
  case 'ready':
   ready=true
   if(pending){tell(pending);pending=''}
   break
  case 'play':
   stopSample()
   break
  case 'home':
   location.hash='home'
   break
  case 'import':
   location.assign($('.importHere').href)
   break
 }
})
// A cached child can load before deferred scripts in the parent.
frame.contentWindow.postMessage({type:'ty-control',action:'ready?'},target)
$('#stepAction').onclick=()=>{
 stopSample()
 stage.scrollIntoView({block:'start'})
 tell($('#stepAction').dataset.mode)
}
const steps=[
 ['listen','手机逐句精听界面','It’s a sunny<br>day.','今天阳光明媚。','试试精听','read'],
 ['write','手机逐句听写界面','It’s a ____<br>day.','听一遍，补全这句话。','开始听写','write'],
 ['translate','手机中译英界面','今天阳光<br>明媚。','试着用英文说出来。','试试互译','translate'],
 ['words','手机单词练习界面','apple, bread,<br>rabbit','复习本课单词和释义。','试试单词','words']
]
const items=all('.steps button')
function updateScreen() {
 const index=items.findIndex(item=>item.getAttribute('aria-pressed')==='true')
 const [name,alt]=steps[Math.max(index,0)]
 const suffix=document.documentElement.dataset.look==='A' ? '-night' : ''
 const path='site/assets/'+name+suffix+'.jpg'
 const image=document.getElementById('offline:'+path)
 $('#screen').src=image?'data:image/jpeg;base64,'+image.textContent:path
 $('#screen').alt=alt
}
document.addEventListener('tingye-theme',updateScreen)
updateScreen()
items.forEach((el,i)=>el.onclick=()=>{
 items.forEach(b=>b.setAttribute('aria-pressed',b===el))
 const [,,sample,hint,label,mode]=steps[i]
 const action=$('#stepAction')
 updateScreen()
 $('#sample').innerHTML=sample
 $('#hint').textContent=hint
 action.firstChild.textContent=label+' '
 action.dataset.mode=mode
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('.mobilePreview').animate([{opacity:.65,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:300})
})
const peaks=[31, 85, 56, 77, 51, 45, 44, 46, 48, 51, 79, 56, 47, 41, 67, 78, 65, 81, 70, 63, 53, 65, 68, 50, 40, 45, 59, 74, 61, 55, 67, 65, 67, 71, 61, 53, 46, 58, 97, 68, 46, 59, 65, 32, 29, 42, 63, 57, 33, 30, 54, 56, 44, 24, 17]
const trace=peaks.map(height=>{
 const line=document.createElement('i')
 line.style.height=height+'%'
 $('#wave').append(line);return line
})
const utterances=all('.conversation p')
// file: URLs may open a local Markdown document in-place instead of downloading.
const note=$('#noteText').content.textContent
$('#downloadNote').href='data:text/markdown;charset=utf-8,'+encodeURIComponent(note)
const speech=window.speechSynthesis
const voices=()=>speech?.getVoices().filter(v=>v.localService&&/^en(?:-|_|$)/i.test(v.lang))||[]
voices()
let sample=null
function highlight(index=-1){
 $('#elapsed').textContent=index<0?'共 3 句':(index+1)+' / 3'
 trace.forEach((line,i)=>line.classList.toggle('on',i/trace.length<(index+1)/utterances.length))
 utterances.forEach((p,i)=>p.classList.toggle('active',i===index))
 $('#hear use').setAttribute('href',index<0?'#play':'#pause')
 $('#hear').setAttribute('aria-label',index<0?'播放口语示例':'停止口语示例')
}
function stopSample(){
 if(!sample)return
 sample=null
 speech.cancel()
 highlight()
}
function speak(index){
 const options=voices()
 if(!options.length){show('未找到本机英文语音，请先安装英文语音包。');return}
 const line=utterances[index].innerText.replace(/\n/g,' ')
 const phrase=new SpeechSynthesisUtterance(line)
 phrase.voice=options[index===1&&options.length>1?1:0]
 phrase.lang=phrase.voice.lang
 phrase.rate=.92
 phrase.onend=()=>{
  if(sample!==phrase)return
  sample=null
  if(index+1<utterances.length)speak(index+1)
  else highlight()
 }
 phrase.onerror=()=>{
  if(sample!==phrase)return
  sample=null;highlight();show('朗读未能启动，请检查本机英文语音。')
 }
 sample=phrase
 highlight(index)
 speech.speak(phrase)
}
$('#hear').onclick=()=>{
 if(sample){stopSample();return}
 tell('pause');speak(0)
}
window.addEventListener('pagehide',()=>{stopSample();tell('pause')})
let timeout
function show(msg){
 clearTimeout(timeout)
 $('#toast').textContent=msg
 $('#toast').classList.add('show')
 timeout=setTimeout(()=>$('#toast').classList.remove('show'),2300)
}
all('[data-copy]').forEach(btn=>btn.onclick=async()=>{
 const value=document.getElementById(btn.dataset.copy).textContent
 try{await navigator.clipboard.writeText(value);show('指令已复制，可粘贴到 AI 助手')}
 catch{const box=$('#copyBox');box.showModal();$('textarea').value=value;$('textarea').select()}
})
})()
