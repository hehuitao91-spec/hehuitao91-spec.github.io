/* 圣诞奇遇 · 独立词书。插画和例句均随游戏离线提供。 */
(function (W) {
  'use strict';
  const words = [
    ['Christmas tree', '圣诞树', 'ˈkrɪsməs tri', 'We put a star on top of the Christmas tree.', '我们在圣诞树顶放了一颗星星。'],
    ['gift', '礼物', 'ɡɪft', 'This gift is for my little sister.', '这份礼物是送给我妹妹的。'],
    ['snowflake', '雪花', 'ˈsnoʊˌfleɪk', 'A snowflake landed on my nose.', '一片雪花落在了我的鼻子上。'],
    ['reindeer', '驯鹿', 'ˈreɪnˌdɪr', 'A reindeer left tracks in the snow.', '一头驯鹿在雪地里留下了脚印。'],
    ['snowman', '雪人', 'ˈsnoʊˌmæn', 'We gave our snowman a carrot nose.', '我们给雪人装上了胡萝卜鼻子。'],
    ['bell', '铃铛', 'bɛl', 'The little bell rings when I open the door.', '我一开门，小铃铛就响了。'],
    ['stocking', '长筒袜', 'ˈstɑkɪŋ', 'I hung my stocking by the fireplace.', '我把长筒袜挂在壁炉旁。'],
    ['candy cane', '拐杖糖', 'ˈkændi ˌkeɪn', 'My candy cane has red and white stripes.', '我的拐杖糖上有红白相间的条纹。'],
    ['mitten', '连指手套', 'ˈmɪtən', 'I found my other mitten under the bench.', '我在长椅下面找到了另一只连指手套。'],
    ['sled', '雪橇', 'slɛd', 'We rode a sled down the hill.', '我们坐着雪橇滑下了山坡。'],
    ['gingerbread man', '姜饼人', 'ˈdʒɪndʒɚˌbrɛd mæn', 'I drew a smile on the gingerbread man with icing.', '我用糖霜给姜饼人画了个笑脸。'],
    ['wreath', '花环', 'riθ', 'We made a wreath from pine branches.', '我们用松枝做了一个花环。']
  ].map(([en, zh, ipa, example, translation]) => ({ en, zh, ipa: '/' + ipa + '/', example, translation }));

  const ink = '#28305a', white = '#fff', gold = '#ffc030', red = '#ed3252', pine = '#086755';
  const edge = (s, w) => s ? ` stroke="${s}" stroke-width="${w}"` : '';
  const path = (d,f,s,w=3) => `<path d="${d}" fill="${f}"${edge(s,w)}/>`;
  const line = (d,s,w=3) => path(d,'none',s,w);
  const dot = (x,y,r,f,s,w=2.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${edge(s,w)}/>`;
  const box = (x,y,w,h,r,f,s) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"${edge(s,3)}/>`;
  const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
  const pair = a => a + group('translate(100 0) scale(-1 1)', a);
  const rotate = (a, content) => group(`rotate(${a} 50 50)`, content);
  const shine = d => line(d, '#ffffffbc', 4);
  const eye = (x,y) => dot(x,y,3.6,ink) + dot(x-1,y-1,1.2,white);
  const bow = (y,f,s) => group(`translate(0 ${y})`,
    pair(path('M49 0C29-24 20-4 29 5Q36 10 49 0Z',f,s,2.6)+line('M37-3L46 0',s,2.3)) +
    dot(50,0,6.3,f,s) + dot(48,-2,2,'#ffffffab'));
  const flake = (s,w) => Array.from({length:6},(_,i) =>
    rotate(i*60,line('M50 50V12M39 20L50 31L61 20M50 35L63 42.5',s,w))).join('');

  const pictures = {
    'christmas tree': g => {
      const leaves=g('#38ca86','#008364');
      return box(42,68,16,21,3,'#b46335','#813d24') +
        path('M50 17L13 76Q50 87 87 76Z',leaves,pine) +
        path('M50 16L20 57Q50 66 80 57Z',leaves,pine) +
        path('M50 12L27 39Q50 48 73 39Z',leaves,pine) +
        line('M31 48Q48 59 68 45M26 65Q52 79 76 65','#ffdf83',3.7) +
        dot(39,39,4.2,red,'#fff3ce',1.8) + dot(58,54,4,'#8c6ffb',white,1.7) +
        dot(35,69,4.3,'#fc545d',white,1.7) + dot(64,71,4.3,gold,white,1.7) +
        path('M50 5L54 13L64 15L57 22L58 31L50 27L42 31L43 22L36 15L46 13Z',g('#fff276','#ffae00'),'#d08215',2.5);
    },
    gift: g => {
      const ribbon=g('#fff07c','#ffbb17');
      return rotate(-8,box(19,40,62,44,5,g('#ff7281','#e12149'),'#9f244e') +
        box(19,43,62,12,2,'#ae204645') +
        pair(dot(29,62,3,'#ff99a9')+dot(35,76,3,'#ff99a9')) +
        box(14,31,72,18,4,'#ff536a','#a62a47') +
        box(42,31,16,53,1,ribbon,'#b95a19') + shine('M21 38H31') +
        bow(28,ribbon,'#ba6118'));
    },
    snowflake: () => rotate(9,flake('#3283c3',9)+flake('#abf7ff',4.1)+
      dot(50,50,13,'#abf7ff')+dot(50,50,9,white,'#5dc5ef') + dot(50,50,4,'#8be7ff')),
    reindeer: g =>
      pair(line('M38 38L20 20V10M29 29L30 13M21 22L10 20','#713823',7) +
        line('M38 38L20 20V10M29 29L30 13M21 22L10 20','#bd713e',3.1)) +
      pair(path('M32 41Q27 28 7 33Q7 55 29 55Z','#d88449','#823726') +
        path('M26 48Q21 39 13 39Q17 49 26 48Z','#ffb398')) +
      path('M50 27Q77 27 82 58Q86 86 50 88Q14 86 18 58Q23 27 50 27Z',g('#ffcb7e','#b96232'),'#783527') +
      path('M28 72C28 50 72 50 72 72C72 90 28 90 28 72Z','#ffebca') +
      pair(eye(34,53) + line('M24 64H28','#fb9185',4)) + line('M44 76Q50 82 56 76',ink,2.3) +
      dot(50,65,9,red,'#aa2940') + dot(47,62,2.7,white),
    snowman: g => {
      const ice=g(white,'#c8e8ff');
      return pair(line('M33 66L10 49M17 54L17 44','#87422c',4.8)) +
        dot(50,64,25,ice,'#5e81bc') + dot(50,67,3,ink) + dot(50,78,3,ink) +
        path('M56 52Q60 67 82 68L84 58L66 49Z',red,'#a31d4a') +
        box(28,46,45,12,6,red,'#a31d4a') + dot(50,33,20,ice,'#5e81bc') +
        pair(eye(42,33)) + path('M50 35L65 40L50 41Z','#ff982b','#c45f14',1.8) +
        rotate(-9,box(38,7,25,16,3,'#6753be',ink) + box(30,18,41,6,3,'#8f7afd',ink));
    },
    bell: g => rotate(16,
      dot(50,77,10,gold,'#a35513') +
      path('M17 73Q18 67 23 63C30 56 20 26 50 26C80 26 70 56 77 63Q82 67 83 73Z',g('#fff069','#ffad0d'),'#ab561e') +
      shine('M34 51Q34 41 40 38') + box(14,67,72,10,5,'#ffcf36','#ac5f0d') +
      bow(25,red,'#992344')),
    stocking: g => rotate(10,
      line('M67 28C79-3 89 16 71 22',pine,5) +
      path('M39 30H74V65Q75 80 61 84L33 90C9 94 5 65 27 61L39 58Z',g('#ff7276','#da1540'),'#a42347') +
      path('M74 59Q54 60 57 84Q77 81 74 59ZM27 62Q40 72 33 89C10 94 6 66 27 62Z','#ffe9ba','#a42347',2.6) +
      line('M40 46L49 51L57 45L65 51L73 46','#ffe7ad',4) +
      box(32,18,48,19,7,g(white,'#d6ebff'),'#546f9b') + shine('M39 25H53')),
    'candy cane': g => {
      const hook='M34 81V32C34 9 68 9 68 32V36';
      return group('translate(-3 5) rotate(28 50 50)',line(hook,'#a22443',22) + line(hook,g('#fff','#ffe6e9'),16.5) +
        path('M26 83V73L42 65V75ZM26 62V52L42 44V54ZM26 41V31L46 21L42 33ZM41 10Q46 8 54 9L54 25Q49 24 45 27ZM66 13Q72 17 74 22L59 29L56 25ZM60 37L76 29V37L64 43Z',red) +
        line('M30 75V30Q31 20 40 16','#ffffff8c',2.8));
    },
    mitten: g => rotate(-18,
      path('M31 70C28 60 5 50 13 39Q19 33 29 43V31C29 3 73 3 73 31Q77 56 67 72Z',g('#ad92ff','#6745db'),'#452b93') +
      shine('M36 33Q35 22 44 19') +
      group('translate(34 28) scale(.34)',flake(white,7.5)) +
      box(26,65,46,19,5,'#ffd557','#ad6519') +
      line('M36 70V79M45 70V79M54 70V79M63 70V79','#ed9229',3.4)),
    sled: g => rotate(-9,
      line('M28 68H76Q87 68 86 55M34 52V67M69 52V67','#6f3663',6) +
      path('M8 57L24 30H83L69 57Z',g('#ffe087','#e5782c'),'#894129') +
      line('M21 37H78M15 48H73','#ac4f29',2.7) +
      line('M21 58V76M57 58V76M10 78H68Q84 78 81 64','#93264a',8) +
      line('M21 58V76M57 58V76M10 78H68Q84 78 81 64','#f04a60',3.6) +
      line('M81 64L86 55','#ae3455',5) + line('M86 53Q86 20 68 29','#87452b',3.3)),
    'gingerbread man': g => rotate(10,
      path('M37 41C9-1 91-1 63 41L80 38C94 39 93 57 81 58L66 57L76 75C81 89 64 95 58 84L50 72L42 84C35 96 18 87 24 75L34 57L19 58C6 56 7 38 20 38Z',g('#ffc26e','#c16827'),'#903b1c') +
      pair(eye(42,27)+line('M23 41Q19 45 25 48Q21 52 25 56M29 70L33 75L39 74L43 79',white,3.2)) +
      line('M43 35Q50 42 57 35',white,3.3) + dot(50,50,4,red,white,1.5)+dot(50,61,4,pine,white,1.5)),
    wreath: g => {
      const green=g('#31cd8b','#068562');
      const sprigs = Array.from({length:12},(_,i) => rotate(i*30,
        path('M50 29L38 18L44 17L43 9Q59 10 64 22Q57 19 50 29Z',green,pine,2.2))).join('');
      return dot(50,50,29,'none',pine,21) + sprigs +
        [0,60,120,240,300].map((a,i)=>rotate(a,dot(50,20,5,i%2?gold:red,'#fff0d2',1.4)+dot(49,18,1.4,white))).join('') +
        pair(path('M44 74L32 90L42 87L46 94L51 75Z',red,'#9e2743',2.3)) +
        bow(73,red,'#9e2743');
    }
  };

  const previousArt = W.art;
  let serial = 0;
  W.art = function (en) {
    const key = String(en).trim().toLowerCase();
    if (!Object.hasOwn(pictures,key)) return previousArt(en);
    let defs = '';
    function gradient(top,bottom) {
      const id = 'snowword-' + (++serial);
      defs += `<linearGradient id="${id}" x1="30%" x2="65%" y1="0%" y2="100%"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
      return 'url(#' + id + ')';
    }
    const art = pictures[key](gradient);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>${defs}</defs><ellipse cx="50" cy="89" rx="31" ry="4" fill="#245a8b24"/>${art}</svg>`;
  };
  W.packs.push({ id:'christmas', title:'圣诞奇遇', words });
})(globalThis.KartWords);
