// Shared by the welcome page, player, exercise tabs and check-in card.
(() => {
 const drawing = `<svg viewBox="0 0 160 104" aria-hidden="true">
        <path class="sparkle" fill="#ffae32" d="M15 23l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM140 53l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
        <g class="bear-head"><g transform="rotate(9 80 60)">
          <path d="M33 55C31 -11 132 -11 130 55" fill="none" stroke="#5951b7" stroke-width="9"/>
          <g fill="white"><circle cx="53" cy="27" r="14"/><circle cx="111" cy="27" r="14"/>
          <path d="M28 118Q32 85 42 76C8 -6 151 -13 122 73Q135 85 141 118"/></g>
          <path d="M32 47v18m97-18v18" stroke="#7065db" stroke-width="17" stroke-linecap="round"/>
          <path d="M27 48v12m107-12v12" stroke="#b4aaff" stroke-width="6" stroke-linecap="round"/>
          <g class="bear-face"><g fill="#272251"><ellipse class="bear-eye left" cx="56" cy="52" rx="3" ry="5"/><ellipse cx="78" cy="54" rx="9" ry="6"/><path d="M72 64h19Q83 82 72 64"/></g>
          <ellipse class="bear-eye right" fill="#272251" cx="102" cy="52" rx="3" ry="5"/>
          <path class="wink" d="M105 48l-7 5 8 1" stroke="#272251" stroke-width="4" fill="none" stroke-linecap="round"/>
          <path d="M49 61h5m50 0h5" stroke="#ffb1b4" stroke-width="4" stroke-linecap="round"/>
        </g></g></g>
        <path fill="#6656bc" d="M18 74Q51 70 75 87Q98 71 131 75L127 110H23Z"/>
        <path fill="#9586ee" d="M21 71Q53 69 75 85V109H26Z"/>
        <ellipse class="bear-paw" fill="white" cx="25" cy="92" rx="11" ry="10"/><ellipse fill="white" cx="127" cy="92" rx="11" ry="10"/>
        <g class="music-note"><path d="M144 17v16" stroke="#7862da" stroke-width="3"/><path d="M143 15l11-3v6l-11 3" fill="#7862da"/><ellipse cx="140" cy="33" rx="5" ry="4" fill="#7862da"/></g>
        <path class="little-heart" fill="#ff739d" d="M119 9C102 -3 116 -9 119 -3C125 -10 135 0 119 9"/>
</svg>`
 const reduced = matchMedia('(prefers-reduced-motion: reduce)')
 const bears = [...document.querySelectorAll('.ty-bear')]
 function reset(bear) {
   bear.style.removeProperty('--look-x')
   bear.style.removeProperty('--look-y')
 }
 function resetAll() { bears.forEach(reset) }
 for (const bear of bears) {
   bear.innerHTML = drawing
   let greeting
   bear.addEventListener('click', () => {
     clearTimeout(greeting)
     reset(bear)
     bear.classList.remove('greet')
     void bear.offsetWidth
     bear.classList.add('greet')
     greeting = setTimeout(() => bear.classList.remove('greet'), 1150)
   })
 }
 let frame = 0
 document.addEventListener('pointermove', event => {
   if (reduced.matches || event.pointerType === 'touch') return
   cancelAnimationFrame(frame)
   frame = requestAnimationFrame(() => {
     const modal = document.querySelector('dialog[open]')
     for (const bear of bears) {
       if ((modal && !modal.contains(bear)) || bear.closest('.stage.active')) continue
       const rect = bear.getBoundingClientRect()
       if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) continue
       const dx = event.clientX - (rect.left + rect.width / 2)
       const dy = event.clientY - (rect.top + rect.height * .55)
       const dist = Math.max(75, Math.hypot(dx, dy))
       bear.style.setProperty('--look-x', 2.2 * dx / dist + 'px')
       bear.style.setProperty('--look-y', 1.4 * dy / dist + 'px')
     }
   })
 })
 document.documentElement.addEventListener('pointerleave',resetAll)
 window.addEventListener('blur',resetAll)
 reduced.addEventListener('change',resetAll)
})()
