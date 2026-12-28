/* 电脑端首页沿用当前赛道配乐，比赛和弹窗期间让出声音。 */
(function () {
  'use strict';
  const audio=window.KartAudio,desktop=matchMedia('(pointer: fine)');
  const button=document.getElementById('musicToggle'),label=button.querySelector('span');
  const home=document.getElementById('home'),panel=document.getElementById('panel');
  let activated=false;
  function sync() {
    button.hidden=!desktop.matches;
    const ready=activated && !button.hidden && !home.hidden && !panel.open && !document.hidden;
    const playing=audio.lobby(ready ? document.documentElement.dataset.season==='christmas' : null);
    label.textContent=playing ? '暂停配乐' : '播放配乐';
    button.setAttribute('aria-pressed',String(playing));
    button.title=playing ? '暂停首页和比赛配乐' : '开启声音并播放配乐';
  }
  function activate(event) {
    if (activated || !desktop.matches || button.contains(event.target) || event.target.closest?.('#leave')) return;
    activated=true;
    sync();
  }
  button.addEventListener('click',()=>{
    activated=true;
    const play=button.getAttribute('aria-pressed')!=='true';
    document.dispatchEvent(new CustomEvent('kart-music-choice',{detail:play}));
    if (play) audio.unlock();
    sync();
  });
  // KartAudio unlocks during capture. Wait until the game handles the gesture
  // so a first click on “开始比赛” starts only the race loop.
  document.addEventListener('click',activate);
  document.addEventListener('keydown',activate);
  document.addEventListener('kart-settings',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('kart-lobby-audio',sync);
  desktop.addEventListener('change',sync);
  const observer=new MutationObserver(sync);
  observer.observe(home,{attributeFilter:['hidden']});
  observer.observe(panel,{attributeFilter:['open']});
  sync();
})();
