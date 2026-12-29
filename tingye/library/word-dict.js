/* 本机词库：供学习页「单词」标签匹配释义。 */
/* Four illustrated word packs. Each picture is drawn locally, including its shading. */
(function (root) {
  'use strict';
  function pack(id, title, rows) {
    const words = rows.trim().split('\n').map(row => {
      const [en, zh, phonetic, example, translation] = row.split('|');
      return { en, zh, ipa: '/' + phonetic + '/', example, translation };
    });
    return { id, title, words };
  }
  const packs = [
    pack('food', '美味食物', `
apple|苹果|ˈæpəl|I eat an apple after lunch.|我午饭后吃一个苹果。
banana|香蕉|bəˈnænə|I slice a banana into my cereal.|我把一根香蕉切成片，放进麦片里。
watermelon|西瓜|ˈwɔtɚˌmɛlən|We shared a slice of watermelon.|我们分着吃了一片西瓜。
strawberry|草莓|ˈstrɔˌbɛri|There is a strawberry on my cake.|我的蛋糕上有一颗草莓。
grape|葡萄|ɡreɪp|Can I have one more grape?|我能再吃一颗葡萄吗？
pineapple|菠萝|ˈpaɪnˌæpəl|This pineapple is sweet and juicy.|这个菠萝又甜又多汁。
carrot|胡萝卜|ˈkærət|The rabbit is eating a carrot.|兔子正在吃一根胡萝卜。
egg|鸡蛋|ɛɡ|I boiled an egg for breakfast.|我煮了一个鸡蛋当早餐。
bread|面包|brɛd|Would you like a slice of bread?|你想吃一片面包吗？
pizza|披萨|ˈpitsə|We made a pizza with mushrooms.|我们做了一张蘑菇披萨。
hamburger|汉堡包|ˈhæmˌbɝɡɚ|I ordered a hamburger and fries.|我点了一个汉堡包和一份薯条。
cake|蛋糕|keɪk|Dad baked a cake for my birthday.|爸爸给我烤了一个生日蛋糕。`),
    pack('animals', '动物朋友', `
cat|猫|kæt|Our cat sleeps on the sofa.|我家的猫睡在沙发上。
dog|狗|dɔɡ|My dog loves to chase a ball.|我的狗喜欢追着球跑。
rabbit|兔子|ˈræbɪt|A rabbit hopped across the path.|一只兔子蹦蹦跳跳地穿过小路。
panda|熊猫|ˈpændə|The panda is chewing bamboo.|熊猫正在嚼竹子。
fox|狐狸|fɑks|A red fox ran into the woods.|一只红狐狸跑进了树林。
owl|猫头鹰|aʊl|I heard an owl last night.|昨晚我听到了猫头鹰的叫声。
pig|猪|pɪɡ|The pig rolled in the mud.|那头猪在泥里打了个滚。
lion|狮子|ˈlaɪən|The lion has a thick mane.|这头狮子的鬃毛很浓密。
elephant|大象|ˈɛləfənt|The elephant sprays water with its trunk.|大象用鼻子喷水。
duck|鸭子|dʌk|A duck is swimming in the pond.|一只鸭子正在池塘里游泳。
frog|青蛙|frɑɡ|The frog jumped into the water.|青蛙跳进了水里。
mouse|老鼠|maʊs|A tiny mouse hid behind the box.|一只小老鼠躲在盒子后面。`),
    pack('travel', '交通工具', `
car|小汽车|kɑr|We went to the beach by car.|我们坐小汽车去了海边。
bus|公共汽车|bʌs|I take the bus to school.|我坐公共汽车上学。
truck|卡车|trʌk|The truck is full of oranges.|卡车上装满了橙子。
train|火车|treɪn|Our train leaves at nine.|我们的火车九点出发。
airplane|飞机|ˈɛrˌpleɪn|The airplane flew above the clouds.|飞机飞到了云层上方。
ship|轮船|ʃɪp|The ship sailed out of the harbor.|轮船驶出了港口。
bicycle|自行车|ˈbaɪsɪkəl|I ride my bicycle to the park.|我骑自行车去公园。
rocket|火箭|ˈrɑkɪt|The rocket rose into the sky.|火箭升上了天空。
helicopter|直升机|ˈhɛlɪˌkɑptɚ|A helicopter landed on the roof.|一架直升机降落在屋顶上。
scooter|滑板车|ˈskutɚ|I ride my scooter on the sidewalk.|我在人行道上骑滑板车。
tractor|拖拉机|ˈtræktɚ|The farmer drives a tractor across the field.|农民开着拖拉机穿过田地。
hot air balloon|热气球|ˌhɑt ɛr bəˈlun|We saw a hot air balloon over the lake.|我们看到湖面上空有一个热气球。`),
    pack('daily', '日常用品', `
book|书|bʊk|I read a book every night.|我每天晚上都看书。
key|钥匙|ki|I keep my key in my pocket.|我把钥匙放在口袋里。
clock|时钟|klɑk|The clock on the wall is slow.|墙上的钟走慢了。
pencil|铅笔|ˈpɛnsəl|I drew a house with a pencil.|我用铅笔画了一座房子。
backpack|双肩包|ˈbækˌpæk|My backpack has two pockets.|我的双肩包有两个口袋。
umbrella|雨伞|ʌmˈbrɛlə|We shared an umbrella in the rain.|雨中我们合撑了一把伞。
scissors|剪刀|ˈsɪzɚz|Use these scissors to cut the paper.|用这把剪刀剪纸。
camera|照相机|ˈkæmərə|Please look at the camera.|请看镜头。
lamp|台灯|læmp|I turned on the lamp to read.|我打开台灯看书。
toothbrush|牙刷|ˈtuθˌbrʌʃ|I need a new toothbrush.|我需要一把新牙刷。
shoe|鞋子|ʃu|There is a stone in my shoe.|我的鞋里有一颗小石子。
hat|帽子|hæt|The wind blew my hat away.|风吹走了我的帽子。`)
  ];

  // A small vocabulary of shapes keeps the artwork legible on a moving track.
  const ink = '#24365b', white = '#fff', cream = '#ffefd0', brown = '#963f22';
  const edge = (s, w) => s ? ` stroke="${s}" stroke-width="${w}"` : '';
  const p = (d, f, s, w = 3) => `<path d="${d}" fill="${f}"${edge(s,w)}/>`;
  const l = (d, s, w = 3) => p(d, 'none', s, w);
  const e = (x,y,rx,ry,f,s,w = 3) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"${edge(s,w)}/>`;
  const c = (x,y,r,f,s,w) => e(x,y,r,r,f,s,w);
  const r = (x,y,b,h,t,f,s,w = 3) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${t}" fill="${f}"${edge(s,w)}/>`;
  const group = (transform, items) => `<g transform="${transform}">${items}</g>`;
  const rotate = (angle, items, x=50, y=50) => group(`rotate(${angle} ${x} ${y})`,items);
  const pair = items => items + group('translate(100 0) scale(-1 1)', items);
  const many = (points, draw) => points.map(x => draw(...x)).join('');
  const glint = (d,w = 4) => l(d, '#ffffffb8', w);
  const eye = (x,y,size=4.8) => e(x,y,size,size*1.15,ink) + c(x-1,y-size*.4,size*.35,white);
  const cheeks = (x=27,y=64) => pair(e(x,y,5.4,3.3,'#ff828a'));
  const smile = (y=64) => l(`M42 ${y+3}q4 5 8 0q4 5 8 0M50 ${y+3}v-4`,ink,2.5) +
    p(`M46 ${y-2}q4 -2 8 0q1 2-4 5q-5 -3 -4 -5Z`, ink);
  const tire = (x,y,t=9) => c(x,y,t,ink) + c(x,y,t*.56,'#b2d3ec') + c(x,y,t*.26,'#637da4');
  const glass = (x,y,w,h,t=3) => r(x,y,w,h,t,'#2b5379',ink,2) +
    p(`M${x+2} ${y+h-3}v-${h-6}q0 -2 2 -2h${w-6}Z`,'#60d9f3');
  const sparkle = (x,y,z) => group(`translate(${x} ${y}) scale(${z})`,p('M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9Z','#ffbc27'));
  const stem = l('M50 37Q50 22 42 14','#793e28',6) +
    p('M50 28Q50 8 76 9Q74 30 50 28Z','#64cc40','#278451') + l('M53 26L64 18','#34944b',2.2);

  let serial = 0;
  function art(en) {
    // Inline SVG instances may share the same HTML page. Use fresh paint IDs.
    const prefix = 'kw' + (++serial) + '-';
    let defs = '';
    function paint(id, top, bottom) {
      defs += `<linearGradient id="${prefix+id}" x1="35%" x2="62%" y1="0" y2="100%"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`;
      return 'url(#' + prefix + id + ')';
    }
    const key = String(en).toLowerCase().trim();
    if (!Object.prototype.hasOwnProperty.call(pictures, key)) return '';
    const shapes = pictures[key](paint);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><defs>${defs}</defs>${e(50,89,31,4,'#245a8b24')}${shapes}</svg>`;
  }

  const pictures = {
    apple: g => stem +
      p('M50 35C22 18 7 42 17 68Q28 97 50 86C74 98 88 67 86 48Q81 20 50 35Z',g(0,'#ff6754','#e41142'),'#a92638') +
      p('M23 72Q40 86 50 80Q69 86 84 56Q79 91 56 87L50 84Q34 91 23 72Z','#bd163335') +
      glint('M25 51Q26 40 37 39',5) + c(25,60,2.7,'#ffffff9f') + l('M41 36Q51 42 59 36','#c62a36',3),
    banana: g => rotate(-9,
      p('M70 15L81 18L79 29C101 88 33 102 10 67L15 61C45 70 69 53 69 30Z',g(0,'#fff253','#ffb30c'),'#b46919') +
      p('M17 66Q69 78 76 34Q78 83 29 77Q20 72 17 66Z','#ffdb1d') +
      l('M22 66Q62 74 73 39','#fff8a7',4) + l('M33 79Q78 83 78 38','#d68710',2.2) +
      p('M69 15L70 9L83 11L81 19Z','#87513a') + p('M9 63L15 60L18 69L12 71Z','#774128')),
    watermelon: g => rotate(-11,
      p('M50 12L95 65Q53 111 5 65Z',g(0,'#7be569','#079265'),'#09715a') +
      p('M50 12L90 59Q51 100 10 59Z','#edffc1') +
      p('M50 12L86 54Q50 91 14 54Z',g(1,'#ff876a','#fe3153'),'#db3347',2) +
      many([[50,33,0],[36,48,25],[63,48,-25],[49,58,0],[26,57,43],[72,57,-43]],(x,y,a)=>rotate(a,e(x,y,2.2,3.7,'#663243'),x,y)) +
      glint('M28 45L41 30',3)),
    strawberry: g => rotate(11,
      p('M50 26C4 12 12 61 33 80Q50 100 67 80C89 60 96 14 50 26Z',g(0,'#ff7b5c','#ec1243'),'#b52945') +
      many([[29,44],[43,46],[57,46],[71,44],[36,58],[50,60],[64,58],[44,72],[56,72]],(x,y)=>e(x,y,2,3.1,'#ffef9e')) +
      glint('M24 45Q24 39 29 35') + l('M50 26Q47 14 57 9','#148047',6) +
      p('M50 23Q33 11 25 17L39 27Q23 28 22 36Q37 37 46 30L51 41L57 30Q66 36 78 34L62 25L73 15Q60 15 50 23Z',g(1,'#9edb3e','#27ac51'),'#158550',2.6)),
    grape: g => {
      const skin = g(0,'#c684ff','#7037be');
      return rotate(18,stem) + many([[48,79],[61,64],[36,65],[72,47],[51,46],[25,47],[39,36],[61,34],[48,55]],
        (x,y) => c(x,y,12,skin,'#50229a',2.4)+e(x-4,y-5,3.5,2.5,'#f5dfffce'));
    },
    pineapple: g =>
      p('M38 42Q33 26 21 16Q38 16 44 29Q40 16 51 5Q61 19 56 30Q66 15 80 16Q67 26 62 42Z',g(0,'#83dd3b','#1d9f5b'),'#11784c') +
      p('M45 45Q38 34 22 33Q36 26 50 39Q66 25 79 33Q64 32 55 45Z','#42bd56','#1c8a49',2.5) +
      r(24,37,52,53,23,g(1,'#ffed52','#ff9b05'),'#bb7015') +
      l('M34 44L70 78M27 54L59 86M28 70L45 88M49 39L74 62M66 44L30 78M73 54L41 86M72 70L55 88M51 39L26 62','#e39419',2.3) +
      glint('M32 55L37 48',3.5),
    carrot: g => rotate(36,
      p('M48 45C43 34 17 20 31 15Q40 11 46 28C39 2 59 2 54 27C61 8 81 15 65 29L54 43Z',g(0,'#92de41','#1ca248'),'#158451') +
      p('M46 91Q22 48 30 39Q39 28 61 33Q84 38 53 91Q49 97 46 91Z',g(1,'#ffb932','#fc5a1b'),'#be4c20') +
      l('M31 50H42M55 59H66M39 71H46M50 80H55','#da561f',3) + glint('M36 43Q39 39 47 39')),
    egg: g => rotate(18,
      p('M50 10C34 10 19 45 19 59C19 100 81 100 81 59C81 44 66 10 50 10Z',g(0,'#fffaf0','#e9b380'),'#ae6b43') +
      p('M24 65Q43 91 78 58Q73 85 51 86Q31 86 24 65Z','#be6e492e') + glint('M32 45Q35 33 42 27',6) +
      c(63,66,2,'#c49572') + c(55,73,1.5,'#c49572') + c(65,57,1.5,'#c49572')),
    bread: g => rotate(-14,
      p('M29 33C21 14 41 7 61 12Q94 18 86 41L80 49V73Q80 81 72 81L40 81Z',g(0,'#ffc167','#be5c24'),brown) +
      p('M18 50C-2 26 27 14 44 20C66 21 81 35 65 51V78Q65 85 58 85H26Q18 85 18 78Z','#ec8f31',brown) +
      p('M24 47C8 28 29 23 43 26Q72 31 59 48V77H24Z',g(1,'#fff8ca','#ffdc8e')) +
      many([[24,36,3],[33,56,3],[47,40,4],[49,65,2.5],[30,70,2]],(x,y,t)=>c(x,y,t,'#f0bd6d')) + glint('M32 30H39')),
    pizza: g => rotate(18,
      p('M13 31Q50 12 87 31L54 88Q50 94 46 88Z',g(0,'#ffde45','#ff9823'),'#bd5025') +
      p('M16 34Q50 19 83 34L79 42Q50 31 20 42Z','#ef4e32') +
      p('M17 37Q4 34 12 23Q47 1 87 23Q97 31 85 38Q47 22 17 37Z',g(1,'#ffbf5c','#de7421'),brown) +
      glint('M20 26Q37 18 51 19') + many([[37,46],[62,45],[51,67]],(x,y)=>c(x,y,8,'#f44235','#c22e23',2)+c(x-2,y-3,2,'#ff8660')) +
      l('M49 51L54 55M39 36L45 34M60 60L65 56','#38a542',4)),
    hamburger: g =>
      r(14,59,72,25,12,g(0,'#ffbf46','#f78220'),brown) +
      r(10,49,80,21,10,'#975039','#703125') + l('M18 62L23 57M34 64L39 59M73 62L78 57','#c86b43',3) +
      p('M10 48L65 64L90 47Z','#ffdf22','#d78a00',2) + r(13,40,74,13,6,'#ff493a','#ba3724') +
      p('M13 36Q1 48 15 46Q24 40 30 48Q38 53 45 46Q52 41 61 47Q68 52 76 46Q91 51 91 42L84 35Z','#7cd53d','#26833c') +
      p('M11 39Q14 14 50 14Q86 14 89 39Z',g(1,'#ffd660','#ff9620'),brown) +
      l('M26 29L30 27M41 23L45 22M50 32L54 30M62 23L66 24M74 31L77 32',cream,3),
    cake: g =>
      p('M13 47L87 38V78Q53 89 13 78Z',g(0,'#ffd488','#f9a54d'),brown) +
      p('M14 57Q50 68 86 57V67Q50 79 14 67Z','#fff4d5') + l('M15 64Q50 75 85 64','#ff6584',4) +
      p('M12 43Q18 26 45 28L88 40V53Q81 59 77 52Q71 48 68 59Q64 69 58 59Q57 51 48 54Q40 60 33 52Q28 48 24 55Q17 62 12 53Z',g(1,'#fff7f3','#ffb0c9'),'#bc445a') +
      l('M15 42Q50 53 84 41','#ee6786',2.4) +
      c(40,27,12,'#fa3651','#b8343a') + glint('M34 26L37 23',3) + l('M42 18Q44 10 54 9','#33843d',3.6),

    cat: g =>
      p('M13 48Q7 14 15 14Q18 13 34 28Q50 24 66 28Q85 10 87 15Q92 18 87 48C99 98 1 98 13 48Z',g(0,'#ffcd57','#f7892a'),'#944821') +
      pair(p('M18 40L17 24L29 33Z','#fa8368')) +
      p('M17 64Q36 69 50 55Q61 68 83 64Q78 82 50 83Q22 82 17 64Z','#fff3d9') +
      l('M39 30L42 37M50 29V39M61 30L58 37','#d76b25',4) +
      pair(eye(34,54) + l('M20 63L5 59M21 69L7 72',ink,2.5)) + smile(64),
    dog: g =>
      p('M17 56Q18 19 50 19Q81 19 83 56Q85 86 50 86Q15 86 17 56Z',g(0,'#fffbed','#ffdd9c'),'#914425') +
      pair(p('M32 22C18 17 5 43 7 58Q10 69 19 63Q28 54 32 22Z',g(1,'#bc6d38','#7c3a2b'),'#733727')) +
      e(36,49,12,14,'#df964b') + pair(eye(36,51)) + e(50,67,16,11,'#fffbed') +
      p('M44 69Q50 65 56 69V77C56 86 44 86 44 77Z','#ff7082','#a93250',2) +
      l('M41 69Q45 73 50 68Q55 73 59 69M50 68V63',ink,2.5) + e(50,62,7,5,ink) + e(48,60,2,1,white),
    rabbit: g => {
      const fur = g(0,'#fff','#e0e8ff');
      return pair(rotate(-13,e(33,33,11,26,fur,'#6676a0') + e(33,33,5,19,'#ff95af'),33,33)) +
        e(50,62,34,26,fur,'#6676a0') + pair(eye(36,60,4)) + cheeks(28,70) + smile(69);
    },
    panda: g =>
      pair(c(23,26,15,ink) + c(24,27,8,'#435978')) +
      e(50,54,40,33,g(0,'#fff','#d8e6fd'),ink) +
      pair(rotate(28,e(33,52,11,14,ink) + c(33,51,5.5,white) + eye(34,51,4),33,52)) +
      cheeks(26,68) + smile(66),
    fox: g =>
      pair(p('M15 49Q9 14 14 10Q20 8 39 29Z','#f07025','#963c15') +
        p('M20 42L17 19L34 32Z','#612e34')) +
      p('M6 58Q13 53 15 46Q29 14 50 24Q72 16 85 46Q87 53 94 58Q87 76 50 89Q13 76 6 58Z',
        g(0,'#ffac43','#ed5514'),'#963c15') +
      p('M10 58Q35 54 50 73Q65 54 90 58Q72 79 50 86Q30 79 10 58Z','#fff6df') +
      p('M42 30Q50 37 58 30L50 49Z','#ffdc94') +
      pair(eye(34,52,4.4)) + e(50,73,7.4,5.3,ink) + e(48,71,2.5,1.3,white),
    owl: g =>
      pair(e(37,85,8,5,'#ffb332','#af5a26',2.5)) +
      p('M17 38Q6 20 15 12L37 22Q50 17 63 22L85 12Q94 20 83 38Q99 85 50 85Q1 85 17 38Z',
        g(0,'#bf855f','#804733'),'#673629') +
      e(50,65,23,19,'#ffdea1') + l('M39 66l3 3 3 -3M54 66l3 3 3 -3M46 74l4 3 4 -3','#d6965e',3) +
      pair(c(33,44,18,'#fff2cc','#955833')+c(33,44,12,'#ffbf24') + eye(34,44,8)) +
      p('M43 52L50 47L57 52L50 62Z','#f89517','#a4491f',2),
    pig: g =>
      pair(p('M17 48Q3 29 11 20Q23 11 39 27Z','#ff8fa3','#b54266') + p('M17 38L14 25L29 28Z','#ed5579')) +
      e(50,55,38,32,g(0,'#ffc4ce','#ff91a9'),'#bb4162') + pair(eye(34,49,4)) +
      cheeks(23,61) + r(32,56,36,21,11,'#ff708f','#bb4162',2.5) +
      pair(e(43,66,3.2,5,'#9c3856')) + glint('M40 60H49',2.5),
    lion: g =>
      p('M38 14Q50 1 62 14Q80 10 83 27Q99 35 90 52Q98 68 81 73Q77 89 61 86Q50 97 39 86Q22 90 18 73Q2 68 10 52Q1 35 17 27Q19 10 38 14Z',
        g(0,'#ff9627','#c54719'),'#8a391b') +
      pair(c(29,32,10,'#ffcb4e','#af5422',2.5) + c(29,33,6,'#ce6521')) +
      e(50,52,28,25,g(1,'#ffe57b','#ffb52a'),'#b55520',2.5) +
      pair(eye(38,49,3.7) + e(44,64,8,8,'#fff2cf')) + smile(59),
    elephant: g => {
      const blue = g(0,'#a8dcff','#7695db');
      return pair(e(22,48,17,26,blue,'#445c9d') + e(23,48,11,18,'#efaacd')) +
        e(50,46,27,29,blue,'#445c9d') + pair(eye(37,47,4) +
          p('M33 57Q31 70 27 71Q34 75 42 62Z','#fffbeb','#53669e',2)) +
        p('M42 57V76C42 96 73 96 73 76Q69 72 65 76C65 83 58 83 58 75V57',g(1,'#8db4ed','#7399d8'),'#445c9d') +
        l('M44 64H51M44 70H51M46 76H51','#5a7cbc',2.5) + glint('M37 29Q42 24 48 24');
    },
    duck: g =>
      p('M23 46C6 24 34 4 51 19Q65 30 54 47Q70 55 86 39Q97 81 57 83C7 87 7 62 23 46Z',
        g(0,'#fff35e','#ffbe1d'),'#c87921') +
      p('M35 63Q40 49 56 56Q65 60 75 54Q66 79 45 73Q39 71 35 63Z','#ffdc37','#e79b13',2.5) +
      p('M25 38Q20 33 10 36Q1 37 9 45Q19 50 27 44Z','#ff8226','#c45714',2.5) +
      eye(32,32,4.3) + e(40,42,5,3,'#ff9b51') + glint('M27 23L32 21',3.5) +
      l('M10 85Q21 88 33 85Q44 82 56 85T84 85','#43bff2',4),
    frog: g =>
      p('M18 44C3 20 39 6 46 32H54C61 6 97 20 82 44Q95 52 88 67C78 91 22 91 12 67Q5 52 18 44Z',
        g(0,'#abed48','#28bb64'),'#168352') +
      pair(c(31,35,11,'#fffde9')+eye(32,35,6)) + cheeks(23,57) +
      p('M17 68Q48 55 83 68Q53 95 17 68Z','#ecffb4') +
      l('M34 56Q50 69 66 56',ink,3) + pair(c(46,48,1.7,'#188349')),
    mouse: g => {
      const fur = g(0,'#d0d8ec','#8c9ac7');
      return pair(c(24,33,18,fur,'#505c8d') + c(24,33,12,'#ffa7bd')) +
        p('M21 60Q21 28 50 28Q79 28 79 60Q74 75 50 85Q26 75 21 60Z',fur,'#505c8d') +
        pair(eye(38,52,4.4)+l('M31 65L13 60M32 70L14 74','#4d4d79',2.4)) +
        r(44,69,12,11,2,white,'#5a6592',2) + l('M50 72V79','#848eac',1.5) +
        e(50,67,8,5.5,'#f88fa9','#974b75',2.5) + glint('M47 66H48',2.8);
    },

    car: g =>
      p('M14 47L25 31Q28 26 37 26H55Q65 26 75 45L85 48Q92 50 92 66Q92 71 84 71H13Q7 71 7 66V54Q7 48 14 47Z',g(0,'#ff805f','#f12d45'),'#983541') +
      p('M22 47L31 33H43V47ZM49 33H57Q62 33 68 47H49Z','#69dffc','#334a72',2.5) +
      l('M34 54H41M60 54H67','#a92f41',2.5) + r(8,51,7,8,2,'#ffbc1b') +
      r(80,52,10,7,3,'#fff8b6') + tire(27,70,11) + tire(73,70,11),
    bus: g =>
      r(8,21,84,51,6,g(0,'#fff257','#ffaf16'),'#a35c21') +
      r(9,53,82,5,2,'#eb6f36') + r(9,60,82,4,2,'#ffdb82') +
      glass(14,30,15,17)+glass(33,30,15,17)+glass(52,30,15,17)+glass(72,30,18,34) +
      l('M81 32V61',ink,2) + glint('M15 25H36',2.6) + tire(25,71,10) + tire(60,71,10),
    truck: g =>
      r(7,19,52,47,6,g(0,'#63e9fc','#178fe4'),'#1d508b') +
      l('M19 28V56M32 28V56M45 28V56','#e7fcff6b',5) +
      p('M59 36H76Q82 36 92 56V70H59Z',g(1,'#ff9558','#f5363c'),'#a93036') +
      p('M66 43H78L85 56H66Z','#92efff',ink,2) +
      r(7,65,85,7,3,'#536883',ink,2) + r(87,60,6,5,1,'#ffefae') +
      tire(22,71,10)+tire(43,71,10)+tire(75,71,10),
    train: g => l('M27 67L11 92M73 67L89 92M26 78H74M17 86H83',ink,5) +
      r(24,59,52,16,5,ink) + r(17,12,66,58,13,g(0,'#73ecf8','#0f86de'),'#1f487b') +
      r(18,49,64,10,2,'#fff') + r(19,58,62,5,2,'#ff9456') + r(36,16,28,6,3,ink) +
      pair(glass(24,26,23,19,4)+c(31,54,4,'#ffde49','#a45e29',2)) +
      r(38,65,24,6,3,'#7086ac',ink,2),
    airplane: g => rotate(-31,
      p('M40 45L23 13H35L63 46Z',g(0,'#8bddfc','#0787df'),'#21538d') +
      p('M18 58L9 33H20L31 44H71Q88 44 96 55Q99 63 83 63H27Q20 63 18 58Z',g(1,'#fff','#bad7ed'),'#2d5279') +
      p('M12 35H20L29 45L16 48Z','#ff5958') + p('M81 46L91 52H77V46Z','#376094') +
      l('M26 60H88','#1496e2',3.5) + many([[37],[46],[55],[64]],x=>c(x,52,2.5,'#376094')) +
      p('M45 57L22 85H39L65 57',g(2,'#78d8fd','#0b88d8'),'#2861a2') +
      p('M32 75L45 77L39 84H25Z','#ff5d49')),
    ship: g =>
      r(41,14,18,32,3,'#f54c39','#a8392f') + r(41,14,18,8,2,ink) +
      r(26,29,48,21,4,'#fffcde','#506c96') + r(17,42,66,16,4,'#edfcff','#506c96') +
      many([[33],[43],[53],[63]],x=>r(x,33,6,6,2,'#4d9aca')) +
      p('M7 55H93L78 81H23Z',g(0,'#367eeb','#16357c'),'#1e3f73') +
      p('M17 70H83L78 79H22Z','#ff563e') + many([[30],[43],[56],[69]],x=>c(x,63,3.5,'#cffaff')) +
      l('M7 80Q14 73 21 80T35 80T49 80T63 80T77 80T91 80','#26c7ed',6),
    bicycle: g =>
      pair(c(23,65,17,'#a3c0e53a',ink,5)+l('M11 53L35 77M11 77L35 53','#a6bac9',1.8)) +
      l('M23 65L37 43H65L47 65H23M47 65L32 30M77 65L60 24H71',ink,6) +
      l('M23 65L37 43H65L47 65H23M47 65L32 30M77 65L60 24H71','#ff652b',3.6) +
      l('M24 29H39M68 24H76',ink,6) + c(47,65,6,'#3974a1',ink,2.5) +
      l('M47 65L54 74H60',ink,3.4),
    rocket: g => rotate(38,
      p('M41 69Q35 80 50 99Q65 79 58 69Z',g(0,'#ffbe13','#ff6233'),'#d05027',2.3) +
      p('M45 72Q41 78 50 90Q58 77 55 72Z','#fff4a9') + r(38,61,24,12,4,'#7283b1',ink) +
      pair(p('M35 42Q18 52 20 75L39 62Z','#fc4d3f','#ae3641')) +
      p('M50 3Q18 29 38 65H62Q82 29 50 3Z',g(1,'#fff','#bddef8'),'#2b4e7c') +
      p('M50 4Q40 12 37 22H63Q60 12 50 4Z','#fc4d3f','#ae3641',2) +
      c(50,39,10,'#4acbff','#285182',4) + glint('M46 38Q46 35 49 35',2.6)),
    helicopter: g =>
      l('M50 77L54 66M73 77L69 66M40 78H81L87 74M60 23V40',ink,4) +
      p('M44 46L15 43L12 32H6L8 50L44 59Z','#ffb42c','#b15d1e') + c(13,47,7.5,'#defbfe',ink,3.5) +
      l('M10 38L16 56M4 50L22 44',ink,3.5) +
      p('M35 47C39 23 84 27 92 54Q96 68 77 68H52Q30 66 35 47Z',g(0,'#fff046','#f59216'),'#a3541a') +
      p('M65 33Q84 35 91 54H65Z','#6fdffe','#30486c',2.4) + glass(44,38,15,16) +
      glint('M70 39L75 41',3) + l('M22 22H94',ink,4) + r(52,17,16,8,4,'#f45935','#a63c23',2),
    scooter: g => tire(21,76,10)+tire(78,76,10) +
      l('M14 69Q21 63 30 74H58L70 51L78 76M70 52L59 17',ink,7.5) +
      l('M14 69Q21 63 30 74H58L70 51L78 76M70 52L59 17','#1ed5b6',4.3) +
      l('M51 17H68',ink,7)+l('M49 17H57','#ff4b3b',8)+l('M13 67Q22 63 29 70','#fb553e',6),
    tractor: g =>
      r(19,25,33,38,3,'#68dcfc','#2a5566',4) + l('M39 26V51','#2a5566',3.5) +
      r(13,21,43,7,3,'#76d34f','#246641',2.5) + l('M72 49V33L77 30',ink,5) +
      p('M13 67V50H81Q87 50 87 58V68Z',g(0,'#a4e936','#36a851'),'#266d44') +
      l('M61 55V61M67 55V61M73 55V61','#135e47') +
      tire(27,67,19)+c(27,67,9,'#ffb426')+c(27,67,4,ink) +
      tire(75,73,12)+c(75,73,6,'#ffc32b')+c(75,73,2.5,ink) +
      l('M8 55Q15 40 32 44Q42 44 48 56','#297540',4.5),
    'hot air balloon': g =>
      l('M36 61L44 82M64 61L56 82',ink,3) + r(40,78,20,12,3,'#ef9738','#99501c') + l('M39 80H61','#a44e25',3) +
      p('M39 68C-35 -9 135 -9 61 68Z',g(0,'#ff8454','#df2649'),'#ac3149') +
      p('M43 68C-6 -12 106 -12 57 68Z','#ffdf3c') + p('M48 68C25 -12 75 -12 52 68Z','#13bed1') +
      glint('M26 31Q28 24 35 19') + r(38,65,24,6,3,'#794335'),

    book: g => rotate(-13,
      p('M16 21Q16 13 26 13H82V83H24Q16 83 16 75Z','#1273a9',ink) +
      r(17,66,63,16,7,'#fff8db',ink,2.5) + l('M25 74H77','#dfc893',2.4) +
      p('M55 73V90L62 85L69 90V73Z','#fa4a40','#b13542',2) +
      p('M16 73Q16 66 25 66H82V11H26Q16 11 16 22Z',g(0,'#49d8f2','#1594e4'),ink) +
      l('M28 14V64','#0c7bc0',3.5) + r(39,24,31,19,3,'#fff5cf','#316b8b',2) +
      l('M46 31H63M46 37H56','#6db9d0',2.4) + glint('M22 30V21',3.5)),
    key: g => rotate(43,
      p('M42 34H58V68H69V77H58V84H68V94H42Z',g(0,'#ffeb59','#ffa619'),'#a8641c') +
      c(50,28,22,g(1,'#fff055','#ffb819'),'#a8641c') +
      c(50,24,8,'#e8f7ff','#bf7313') + glint('M34 29Q34 19 41 15') + l('M48 54V87','#ffec79',4)) +
      sparkle(77,62,1) + sparkle(86,48,.56),
    clock: g =>
      c(50,48,39,g(0,'#ff876a','#df2542'),'#a32542') +
      c(50,48,31,g(1,'#fff','#ffefd1'),'#a32542',2.5) +
      Array.from({length:12},(_,n)=>rotate(n*30,l('M50 21V24',ink,n%3===0?3.4:1.8),50,48)).join('') +
      l('M50 31V48L64 54',ink,4.5) + l('M50 48L37 61','#ff6349',2) + c(50,48,4,'#fa5b49') +
      glint('M21 29Q26 20 36 16',3.2),
    pencil: g => rotate(43,
      r(38,3,24,21,6,g(0,'#ff95a1','#ff626f'),'#aa3843') +
      p('M38 22H62V74L50 97L38 74Z',g(1,'#ffe055','#ffb417'),'#ab5627') +
      p('M54 22H61V74H54Z','#fc8a1c') + p('M39 74L45 70L50 74L56 70L61 74L50 95Z','#ffdfb1') +
      p('M45 87H55L50 97Z',ink,ink,2) + glint('M44 27V64') +
      r(37,14,26,10,2,'#a4d9f7','#42627d',2.5) + glint('M42 18H46',2)),
    backpack: g =>
      r(38,7,24,20,8,'none','#224a85',5.5) + pair(r(9,52,14,27,5,'#ffac16','#a84a22')) +
      r(16,17,68,71,16,g(0,'#58dbf5','#1d75d2'),'#1f4582') +
      p('M23 45V38Q23 24 38 24H62Q77 24 77 38V45', 'none','#1c568e') +
      l('M30 27V39','#ffe85e',4.5) + r(24,53,52,28,8,g(1,'#ffda3c','#ffa114'),'#9a4529') +
      l('M29 62H70','#c75820',3) + l('M62 62V70',white,3) +
      rotate(45,r(44,32,12,12,2,'#fff3b6','#bb6c2e',2),50,38) + glint('M32 57H48',2),
    umbrella: g => rotate(15,
      l('M50 11V77Q50 91 39 91Q28 91 28 80',ink,6) + l('M50 11V77Q50 91 39 91Q28 91 28 80','#ff9e20',3) +
      p('M6 52C7 3 93 3 94 52Q84 42 74 52Q63 42 50 52Q37 42 26 52Q16 42 6 52Z',g(0,'#ff7771','#fa3059'),'#ab2846') +
      p('M48 17Q31 21 27 50Q38 41 50 51Q61 42 73 50Q69 20 48 17Z',g(1,'#ffe274','#ffac17'),'#ab2846',2) +
      l('M50 18V50','#ec8730',2) + glint('M17 36Q20 31 26 27',3) +
      l('M15 61V67M73 65V71M82 55V60','#41c6fd',4)),
    scissors: g => rotate(22,
      pair(p('M33 66L62 18Q67 8 74 8Q79 16 71 30L42 72Z',g(0,'#d2f0ff','#84a6cc'),'#3d5977')) +
      pair(e(30,74,13,14,'#fc6345','#9b323b') + e(30,74,6.8,7.8,'#e8f7ff','#9b323b',2)) +
      c(50,49,6,'#ffce40','#53627a',2.5) + c(50,49,2,ink)),
    camera: g =>
      r(15,22,16,9,3,'#fc505b',ink) +
      p('M10 36Q10 28 19 28H33L39 18H61L67 28H82Q91 28 91 36V72Q91 80 82 80H18Q9 80 9 72Z',g(0,'#add7ec','#5f79a8'),ink) +
      r(10,39,80,32,2,g(1,'#435b87','#273154'),ink,2) +
      r(68,31,14,6,2,'#fff7c7') + c(19,49,3,'#fc645d') +
      c(50,54,23,'#cce8f6',ink) + c(50,54,18,g(2,'#4ddaef','#2051a3'),ink) +
      c(50,54,9,ink) + c(44,47,5,white) + c(58,60,3,'#68caff'),
    lamp: g =>
      l('M50 40V82','#276790',9) + r(25,78,50,9,4,'#27b3e0','#24568b') +
      l('M68 47V66',ink,2) + c(68,66,3.7,'#ef5140','#9a352c',2) +
      c(50,46,13,'#ffe344','#bf742a') +
      p('M18 48L29 17Q50 11 71 17L82 48Q50 55 18 48Z',g(0,'#ffd345','#ff8c20'),'#b65c24') +
      l('M21 42Q50 48 79 42','#e75e1c',3) + glint('M36 21L30 37',4) +
      l('M13 56L8 61M91 61L86 56M29 60L26 68','#ffb41c',4),
    toothbrush: g => rotate(39,
      r(44,10,13,85,6,'#ecfbff','#1d639a') +
      r(41,39,19,55,9,g(0,'#35ddc6','#0faadf'),'#1b6397') +
      r(46,46,9,24,4,'#d3fff1') + l('M47 53H54M47 58H54M47 63H54','#58dabc',2) +
      p('M57 13L70 11V37L57 34Z','#b5edff','#1d639a',2) + l('M60 17H69M60 23H69M60 29H69','#62b3d2',2) +
      p('M71 37Q84 39 81 25T82 8Q70 8 71 20Z','#54d988','#208960',2)) +
      c(32,22,6,'#b9efff','#65b4e8',2) + c(22,34,3,'#b9efff','#65b4e8',2) + sparkle(28,52,.94),
    shoe: g => rotate(-14,
      p('M9 50Q7 28 15 28Q21 28 28 37Q35 40 42 28Q46 23 51 27L68 47Q90 49 91 64L90 69H9Z',
        g(0,'#ff705d','#db2241'),'#992b38') +
      p('M9 57H37Q55 58 66 50L70 54Q54 68 39 67H9Z','#fffaf1') +
      r(8,65,84,10,4,'#fff8e7','#36466b') + l('M15 70H45','#c3cedc',2.7) +
      l('M43 39L55 34M49 45L60 40M54 51L66 46','#fffcdf',4) +
      c(23,49,5,'#ffaf20','#992b38',2.5)),
    hat: g => rotate(-11,
      e(50,64,45,17,g(0,'#ffd554','#f08a20'),'#a45621') +
      p('M21 59L24 36Q28 16 50 18Q72 16 76 36L79 59Q50 74 21 59Z',g(1,'#ffea79','#ffae22'),'#a45621') +
      p('M22 47Q50 60 78 47L79 59Q50 73 21 59Z','#ef3950','#a9323d',2.5) +
      glint('M32 38Q33 30 40 27',4) + l('M17 66Q31 74 50 74','#ffdf68',3.3))
  };
  root.KartWords = { packs, art };
})(typeof window !== 'undefined' ? window : globalThis);

/* 进阶词采用双向释义题。每组按动词、形容词、名词排列。 */
(function (root) {
  'use strict';
  function pack(id, title, rows) {
    const words = rows.trim().split('\n').map(row => {
      const [en, zh, phonetic, example, translation] = row.split('|');
      return { en, zh, ipa: '/' + phonetic + '/', example, translation };
    });
    return { id, title, words };
  }
  root.KartWords.packs.push(
    pack('campus', '校园进阶', `
borrow|借入|ˈbɑroʊ|May I borrow your ruler?|我能借用一下你的尺子吗？
explain|解释|ɪkˈspleɪn|Can you explain this rule to me?|你能给我解释一下这条规则吗？
compare|比较|kəmˈpɛr|Compare the two maps and find three differences.|比较这两幅地图，找出三处不同。
improve|提高|ɪmˈpruv|I read aloud to improve my pronunciation.|我通过朗读来提高发音水平。
describe|描述|dɪˈskraɪb|Describe your favorite place in three sentences.|用三句话描述你最喜欢的地方。
review|复习|rɪˈvju|Let's review the words we learned yesterday.|我们来复习一下昨天学的单词吧。
explore|探索|ɪkˈsplɔr|Our class will explore a cave on Friday.|我们班周五要去探索一个洞穴。
prepare|准备|prɪˈpɛr|We have a week to prepare for the debate.|我们有一周时间准备这场辩论。
curious|好奇的|ˈkjʊriəs|I'm curious about how birds find their way home.|我很好奇鸟儿是怎么找到回家的路的。
patient|有耐心的|ˈpeɪʃənt|Our coach is patient with beginners.|我们的教练对初学者很有耐心。
confident|自信的|ˈkɑnfədənt|I feel more confident after each practice session.|每次练习后，我都更自信了。
nervous|紧张的|ˈnɝvəs|I get nervous before a piano recital.|钢琴独奏会前我会紧张。
creative|有创意的|kriˈeɪtɪv|Mia found a creative way to reuse old boxes.|米娅想出了一个再利用旧纸箱的妙招。
familiar|熟悉的|fəˈmɪljɚ|This song sounds familiar.|这首歌听起来很熟悉。
absent|缺席的|ˈæbsənt|Three students were absent from class today.|今天有三名学生没来上课。
independent|独立的|ˌɪndɪˈpɛndənt|Living on campus made me more independent.|住校让我变得更加独立。
progress|进步|ˈprɑɡrɛs|You've made great progress in math.|你的数学进步很大。
knowledge|知识|ˈnɑlɪdʒ|The quiz tests our knowledge of history.|这次小测验考查我们的历史知识。
effort|努力|ˈɛfɚt|Learning a language takes time and effort.|学习一门语言需要时间和努力。
behavior|行为|bɪˈheɪvjɚ|We studied the behavior of ants in science class.|我们在科学课上研究了蚂蚁的行为。
scholarship|奖学金|ˈskɑlɚˌʃɪp|She won a scholarship to study music.|她获得了学习音乐的奖学金。
assignment|作业|əˈsaɪnmənt|Our first writing assignment is due on Monday.|我们的第一份写作作业要在周一交。
opportunity|机会|ˌɑpɚˈtunəti|The club gave me an opportunity to act on stage.|社团给了我上台表演的机会。
evidence|证据|ˈɛvədəns|What evidence supports your answer?|有什么证据能支持你的答案？`),
    pack('workplace', '职场进阶', `
allocate|分配|ˈæləˌkeɪt|We need to allocate more time to testing.|我们需要给测试分配更多时间。
negotiate|谈判|nɪˈɡoʊʃiˌeɪt|We'll negotiate with the supplier on Monday.|我们将在周一与供应商谈判。
approve|批准|əˈpruv|Only the director can approve this request.|只有主管能批准这项申请。
evaluate|评估|ɪˈvæljuˌeɪt|How do you evaluate the results of a campaign?|你们如何评估一次推广活动的效果？
postpone|推迟|poʊstˈpoʊn|Let's postpone the meeting until Thursday.|我们把会议推迟到周四吧。
recruit|招聘|rɪˈkrut|The company plans to recruit ten engineers.|公司计划招聘十名工程师。
streamline|简化流程|ˈstrimˌlaɪn|We want to streamline the hiring process.|我们想简化招聘流程。
collaborate|协作|kəˈlæbəˌreɪt|Designers and engineers collaborate on each project.|设计师和工程师在每个项目中都相互协作。
efficient|效率高的|ɪˈfɪʃənt|Is there a more efficient way to sort these files?|有没有效率更高的文件分类方法？
reliable|可靠的|rɪˈlaɪəbəl|We need a reliable delivery service.|我们需要可靠的配送服务。
urgent|紧急的|ˈɝdʒənt|I have an urgent message for your manager.|我有一条紧急消息要转达给你们经理。
flexible|灵活的|ˈflɛksəbəl|Our team has flexible working hours.|我们团队的工作时间很灵活。
confidential|机密的|ˌkɑnfəˈdɛnʃəl|Please keep the client list confidential.|请对客户名单保密。
feasible|可行的|ˈfizəbəl|Is it feasible to finish the project by June?|在六月前完成这个项目可行吗？
accurate|准确的|ˈækjərət|Please check that the figures are accurate.|请核实这些数字是否准确。
responsible|负有责任的|rɪˈspɑnsəbəl|Who is responsible for staff training?|谁负责员工培训？
deadline|截止日期|ˈdɛdˌlaɪn|The deadline for applications is May 10.|申请截止日期为五月十日。
budget|预算|ˈbʌdʒɪt|We finished the project under budget.|我们完成了项目，花费低于预算。
priority|优先事项|praɪˈɔrəti|Safety is our top priority.|安全是我们的首要任务。
revenue|营收|ˈrɛvəˌnu|Online sales account for half of our revenue.|线上销售占我们营收的一半。
feedback|反馈意见|ˈfidˌbæk|We use customer feedback to improve the app.|我们利用客户反馈来改进这款应用。
strategy|策略|ˈstrætədʒi|The team developed a new pricing strategy.|团队制定了新的定价策略。
performance|工作表现|pɚˈfɔrməns|My manager and I discussed my performance.|经理和我讨论了我的工作表现。
initiative|主动性|ɪˈnɪʃətɪv|She showed initiative by organizing a workshop.|她主动组织了一场研讨会。`)
  );
})(globalThis);

/* 圣诞词书。 */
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
