/* 两首原创赛道配乐。每行一小节，旋律按「十六分音符位置、音高」成对记录。 */
(function (root) {
  'use strict';
  const coast = {
    bpm: 132,
    // 低音和键盘和弦，每八小节循环。
    chords: [
      [38,57,61,64,66], [40,56,59,61,66], [37,56,59,64], [42,57,61,64],
      [35,57,61,62,66], [40,56,62,66], [44,57,61,64], [37,57,59,64]
    ],
    tune: [
      [0,76,3,73,6,78,10,76,12,69], [2,71,6,80,9,78,12,76],
      [0,73,4,71,7,68,10,76,14,73], [0,69,3,71,6,73,11,68],
      [0,66,3,69,6,76,10,74,12,73], [2,71,6,74,9,76,12,80],
      [0,81,6,76,8,73,11,71], [2,69,5,71,8,73,14,76],
      [0,78,3,76,6,81,10,78,13,73], [2,76,6,83,9,80,12,78],
      [0,76,4,71,7,73,10,80,14,76], [0,73,3,76,6,78,11,73,14,69],
      [0,74,3,73,6,69,10,66,12,71], [2,68,6,71,9,74,12,78],
      [0,76,4,73,6,69,10,80,12,76], [2,73,6,71,8,69,13,73]
    ]
  };
  const snow = {
    bpm: 144,
    chords: [
      [34,57,62,65], [43,58,62,65], [39,58,62,67], [41,57,60,67],
      [38,57,60,65], [43,58,62,65], [36,58,62,63,67], [41,57,60,63]
    ],
    tune: [
      [0,74,2,77,6,72,8,70,12,77], [0,79,4,77,6,74,10,70],
      [0,67,2,70,6,74,8,75,14,79], [0,77,4,72,8,69,12,72,14,74],
      [0,77,2,81,6,76,8,74,12,72], [0,70,4,74,6,79,10,77],
      [0,75,2,79,6,74,8,72,12,67], [2,69,4,72,8,75,14,72],
      [0,74,2,77,6,82,8,81,12,77], [0,74,4,70,6,74,10,79,14,77],
      [0,75,2,74,6,70,8,67,12,74], [0,72,4,77,8,79,12,81,14,77],
      [0,81,2,77,6,74,8,72,12,69], [0,70,4,74,6,77,10,79,14,82],
      [0,79,2,75,6,74,8,72,12,70], [0,69,4,75,6,72,10,65,14,70]
    ]
  };

  function create(ctx, winter) {
    const {bpm, chords, tune} = winter ? snow : coast;
    const rate = 22050, step = rate * 15 / bpm;
    const buffer = ctx.createBuffer(1, Math.round(tune.length * 16 * step), rate);
    const out = buffer.getChannelData(0);
    const tau = Math.PI * 2;
    // 每个音色、音高只合成一次。混音完成后即可回收这些短采样。
    function instrument(seconds, attack, decay, sample) {
      const cache = new Map();
      return (beat, pitch, level) => {
        if (!cache.has(pitch)) {
          const data = new Float32Array(Math.ceil(seconds * rate));
          const omega = tau * 440 * 2 ** ((pitch - 69) / 12);
          const fall = Math.exp(-decay / data.length);
          let amp = 1;
          for (let i = 0; i < data.length; i++) {
            const t = i / rate;
            const envelope = Math.min(1, t / attack, (seconds - t) / .024);
            data[i] = sample(t, omega * t) * envelope * amp;
            amp *= fall;
          }
          cache.set(pitch, data);
        }
        const data = cache.get(pitch);
        // 把末小节的音尾叠回开头，跨越循环点时不截断余音。
        let pos = Math.round(beat * step) % out.length;
        for (let i = 0; i < data.length; i++) {
          out[pos++] += level * data[i];
          if (pos === out.length) pos = 0;
        }
      };
    }
    const {sin} = Math;
    const bass = instrument(.23,.004,1.6, (_,p) => sin(p) + .39*sin(2*p) + .18*sin(3*p));
    const keys = instrument(winter?.25:.38,.012,3.4, (_,p) => sin(p) + .36*sin(2.004*p) + .1*sin(3*p));
    const lead = winter
      ? instrument(.84,.004,5.5, (t,p) => sin(p) + .41*sin(2.01*p) + .25*sin(3.94*p)*Math.exp(-19*t))
      : instrument(.44,.006,4.7, (t,p) => sin(p + .46*sin(2*p)*Math.exp(-16*t)) + .25*sin(2.005*p));
    const kick = instrument(.19,.001,4.8, t => sin(tau*61*t + 21*(1-Math.exp(-55*t))));
    let seed = 1225, last = 0;
    function noise() {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      const value = seed / 2147483648 - 1;
      const bright = value - last;
      last = value;
      return bright;
    }
    const snare = instrument(.145,.002,5, t => .48*sin(tau*187*t) + .57*noise());
    const hat = instrument(winter?.115:.065,.003,4.6, t =>
      noise() + (winter ? .48*sin(tau*4271*t) + .27*sin(tau*5677*t) : 0));
    tune.forEach((line, bar) => {
      const [low, ...voicing] = chords[bar % chords.length];
      // 雪湾用轻微摇摆节奏和铃音，海岸用切分的电琴和弹拨声。
      const at = i => bar*16 + i + (winter && i%4===2 ? .45 : 0);
      for (const i of winter ? [0,8,10] : [0,4,8,12]) kick(at(i),0,.72);
      for (const i of [4,12]) snare(at(i),0,.32);
      for (let i = 0; i < 16; i += 2) hat(at(i),0,i%4 ? .105 : .055);
      if (bar%4===3) snare(at(15),0,.17);
      for (const i of winter ? [0,6,8,14] : [0,3,6,8,11,14]) {
        const pitch = low + (i===6 || i===11 ? 12 : i===14 ? 7 : 0);
        bass(at(i),pitch,i%8 ? .29 : .39);
      }
      for (const i of winter ? [4,12] : [2,6,10,14]) {
        voicing.forEach((pitch,j) => keys(at(i)+j*.038,pitch,winter?.14:.102));
      }
      for (let i = 0; i < line.length; i += 2) {
        const tick = at(line[i]), pitch = line[i+1];
        lead(tick,pitch,i===0 ? .34 : .29);
        lead(tick+3,pitch,.061);
      }
    });
    let peak = 0;
    for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
    const volume = .78 / peak;
    for (let i = 0; i < out.length; i++) out[i] *= volume;
    return buffer;
  }
  root.KartMusic = {create};
})(window);
