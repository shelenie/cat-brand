(() => {
  // Після перезавантаження лишаємось там, де були; новий візит починається згори
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const navType = (performance.getEntriesByType('navigation')[0] || {}).type;
  let savedY = null;
  try { savedY = navType === 'reload' ? Number(sessionStorage.getItem('scrollY')) : null; } catch (e) {}
  const restoreY = () => { if (savedY) scrollTo({ top: savedY, behavior: 'instant' }); };
  restoreY();
  addEventListener('load', restoreY, { once: true });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('scrollY', String(scrollY)); } catch (e) {} });

  const $ = (id) => document.getElementById(id);
  const svg = $('cat'), panel = $('panel'), spin = $('spin'), arrow = $('spinArrow'), spinText = $('spinText');
  const bubble = $('bubble'), title = $('title'), lead = $('lead');
  const pupils = [$('pupilL'), $('pupilR')];
  const meter = $('meter'), meterTitle = $('meterTitle'), meterSub = $('meterSub'), meterFill = $('meterFill');
  const MAX = 10; // по дві поділки на кожну фразу
  const METER = [
    ['Терпець урвався', 'кнопка зліва. Він почекає'],
    ['Терпець кота', 'останнє попередження'],
    ['Терпець кота', 'вносить вас у CRM'],
    ['Терпець кота', 'дивиться косо'],
    ['Терпець кота', 'уже щось помітив'],
    ['Терпець кота', 'ще є. Можете перевірити'],
  ];
  function showMeter([t, s], left, level, hit) {
    if (meterTitle.textContent !== t || meterSub.textContent !== s) {
      meter.classList.add('swap');
      setTimeout(() => { meterTitle.textContent = t; meterSub.textContent = s; meter.classList.remove('swap'); }, calm ? 0 : 200);
    }
    meterFill.style.setProperty('--left', left);
    meter.dataset.level = level;
    if (hit && !calm) { meter.classList.remove('hit'); void meter.offsetWidth; meter.classList.add('hit'); }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const COPY = {
    play: ['Кота<br>не<br>чіпати.', 'Він керівник відділу автоматизації і зараз дуже зайнятий. Будь ласка, просто пройдіть повз.', 'Гаразд, до діла'],
    ready: ['Ну все.<br>Досить.', 'Кіт витратив на вас увесь робочий день. Перейдемо до діла?', 'Гаразд, до діла'],
    work: ['Спочатку <br class="wide">задача.<br>Потім <br class="wide">рішення.', 'Допомагаю бізнесу налагоджувати процеси за допомогою автоматизації, інтеграцій, AI та веброзробки. Підбираю інструменти під конкретну потребу.', 'Дивитися роботи'],
  };
  const LINES = {
    head: ['Я бачив.', 'Це було гладження без погодження.', 'Оформіть заявку.', 'Ще раз, і я внесу це в CRM.', 'Погладили. Виставляю рахунок.', 'Моя голова не в скоупі.', 'Доступ до голови тільки через адміна.', 'Це порушення SLA.', 'Фіксую інцидент.', 'Руки. Геть.'],
    nose: ['Це ніс. Не кнопка.', 'Кнопка зліва.', 'Ніс не інтегрується.', 'Ніс не приймає POST-запити.', 'Натискання на ніс не тестувалось.', 'Ніс у продакшені. Не чіпати.', 'Це не тачпад.'],
    ear: ['Вухо на техобслуговуванні.', 'Вуха приймають лише webhooks.', 'Чую все. Реагувати не буду.', 'Вухо працює в режимі read-only.', 'Вуха не синхронізуються.', 'Це антена. Вона зайнята.'],
    sweater: ['Не чіпайте светр. Він корпоративний.', 'Светр не входить у вартість проєкту.', 'Це мерч. Він не продається.', 'Светр на гарантії.', "Ручне в'язання. Руки прибрали.", 'Светр оновлень не потребує.'],
    empty: ['Промазали. Кіт тут.', 'Тут порожньо. Як у вашому беклозі.', 'Клік записано. Навіщо, невідомо.', 'Це фон. Він теж на роботі.', 'Кіт усе бачить.', 'Тут міг бути ваш бриф.', 'Наступного разу цільтесь.', 'Порожнє місце теж має KPI.', 'Там нічого не інтегровано.', 'Ще один клік у нікуди. Записую.', 'Цей піксель нічого вам не винен.'],
    ready: ['Кнопка зліва. Я почекаю.', 'Я сказав: досить.', 'У мене дедлайн.', 'Терпець у відпустці.', 'Обговорення закрито.', 'Наступне вікно через квартал.', 'Кнопка досі зліва.'],
    work: ['Слухаю. Яка задача?', 'Робочі години. Гладження за графіком.', 'Заявку прийнято. Ні.', 'Це не та задача.', 'Спершу бриф, потім кіт.', 'Я на дзвінку.', 'Поставте задачу в таск-трекер.', 'Кіт зайнятий логікою.'],
    idle: ['Ви ще тут?', 'Я все бачу.', 'Можна й погортати сайт.', 'Тиша підозріла.', 'Скрол не кусається.', 'Кіт ще не пішов.', 'Чекаю на дії. Без поспіху.', 'Ви думаєте? Кіт теж.'],
  };
  // Кожна репліка звучить один раз, поки не закінчаться всі в її групі
  const said = new Set();
  const pick = (k) => {
    let left = LINES[k].filter((l) => !said.has(l));
    if (!left.length) { LINES[k].forEach((l) => said.delete(l)); left = LINES[k]; }
    const line = left[Math.floor(Math.random() * left.length)];
    said.add(line);
    return line;
  };

  let state = 'play', patience = MAX, lastTouch = performance.now();

  /* ---------- Репліки й реакції ---------- */
  let bubbleTimer;
  // Планшет і телефон: кіт щоразу говорить з іншого боку голови
  // Гострий куточок (tip) завжди дивиться на кота
  const SIDE = 'max(16px, calc(50% - 340px))';
  const BUBBLE_SPOTS = [[SIDE, 'auto', '85px', 'br'], ['auto', SIDE, '84px', 'bl'], [SIDE, 'auto', '270px', 'tr']];
  let lastSpot = 0;
  // Ширина плашки дорівнює найдовшому рядку тексту
  function fitBubble() {
    bubble.style.width = '';
    if (!matchMedia('(max-width: 900px)').matches) return;
    bubble.style.transition = 'none'; bubble.style.transform = 'none';
    const range = document.createRange();
    range.selectNodeContents(bubble);
    // Довгу репліку розширюємо, доки вона не вміститься у два рядки
    const limit = innerWidth - 32;
    bubble.style.maxWidth = 'none';
    for (let w = 200; ; w += 20) {
      bubble.style.width = Math.min(w, limit) + 'px';
      if (w >= limit || new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size <= 2) break;
    }
    const line = Math.max(...[...range.getClientRects()].map((r) => r.width));
    const cs = getComputedStyle(bubble);
    bubble.style.width = Math.ceil(line + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) + 1 + 'px';
    bubble.style.transform = '';
    bubble.offsetWidth;
    bubble.style.transition = '';
  }
  function scatterBubble() {
    if (!matchMedia('(max-width: 900px)').matches) return;
    lastSpot = (lastSpot + 1 + Math.floor(Math.random() * (BUBBLE_SPOTS.length - 1))) % BUBBLE_SPOTS.length;
    const [l, r, t, tip] = BUBBLE_SPOTS[lastSpot];
    bubble.style.setProperty('--bx', l); bubble.style.setProperty('--brx', r); bubble.style.setProperty('--by', t);
    bubble.dataset.tip = tip;
  }

  function say(text, ms = 2600) {
    scatterBubble();
    bubble.textContent = text;
    fitBubble();
    bubble.classList.add('on');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => bubble.classList.remove('on'), ms);
  }
  function setCopy(next) {
    const [h, l, btn] = COPY[next];
    title.classList.add('swap'); lead.classList.add('swap');
    setTimeout(() => {
      document.body.dataset.state = next;
      title.innerHTML = h; lead.textContent = l; $('toWorkLabel').textContent = btn;
      title.classList.remove('swap'); lead.classList.remove('swap');
      placeSpin();
    }, calm ? 0 : 220);
    state = next;
    if (next === 'work') refill();
  }
  function refill() {
    patience = MAX;
    showMeter(['Терпець відновлено', 'кіт на робочому місці'], 1, 'ok', false);
  }
  function touchCat(zone) {
    lastTouch = performance.now();
    if (patience > 0) {
      patience -= 1;
      showMeter(METER[Math.ceil(patience / 2)], patience / MAX, patience <= 2 ? 'low' : 'ok', true);
    }
    if (patience === 0 && state === 'play') {
      setCopy('ready');
      return say('Усе. Терпець закінчився.', 3600);
    }
    if (state === 'ready') return say(pick('ready'));
    if (state === 'work') return say(patience === 0 ? 'Усе. Терпець закінчився.' : pick('work'));
    say(pick(zone));
  }
  function goToWork(scroll = true) {
    if (state === 'work') {
      if (patience < MAX) refill();
      if (scroll) $('work').scrollIntoView();
      return;
    }
    setCopy('work');
    say('Так. Слухаю.', 2200);
    if (scroll) setTimeout(() => $('directions').scrollIntoView(), calm ? 0 : 1000);
  }
  $('toWork').addEventListener('click', () => goToWork());
  $('spin').addEventListener('click', () => goToWork());

  document.querySelectorAll('#zones > *').forEach((z) => z.addEventListener('click', () => touchCat(z.dataset.zone)));
  // Клік повз кота теж не лишається без відповіді
  svg.addEventListener('click', (e) => { if (!e.target.closest('#zones > *')) touchCat('empty'); });
  document.querySelector('[data-zone="head"]').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); touchCat('head'); }
  });


  /* ---------- Координати ---------- */
  const toSvg = (cx, cy) => {
    const p = new DOMPoint(cx, cy).matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: p.y };
  };
  const toScreen = (x, y) => new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());

  function placeBubble() {
    if (innerWidth <= 900) { bubble.style.left = bubble.style.top = ''; return; }
    const p = toScreen(905, 165), r = panel.getBoundingClientRect();
    bubble.style.left = Math.min(p.x - r.left, r.width - 290) + 'px';
    bubble.style.top = Math.max(p.y - r.top - 24, 84) + 'px';
  }

  /* ---------- Куди дивиться кіт ---------- */
  const pointer = { x: innerWidth * 0.3, y: innerHeight * 0.4, seen: false };
  let turn = 0, eyeX = 0, eyeDrawn = '', turnDrawn = '', petting = false, lastPet = 0;

  /* ---------- Кіт стежить за курсором головою (кадри з 4 відео) ---------- */
  // Фон і тіло — один повний кадр (base.avif) у SVG. Голова — окреме полотно (WebGL) поверх нього.
  // 20 кадрів на кожен бік: 00 — кіт дивиться прямо, 19 — повний поворот.
  // Між сусідніми кадрами деталі зсуваються на 10–20 px, тому просте накладання двоїть очі й шерсть.
  // flow.bin — карти зсувів між кадрами: обидва кадри підтягуються в одну точку й лише тоді змішуються.
  const LOOK_N = 20;
  const HX = 415.67, HW = 573.33, HH = 774; // смуга з головою в координатах SVG (кадри 800 px з x=580 у відео 1920 px)
  const FW = 800, FH = 1080, GW = 100, GH = 135; // розмір кадру й сітки зсувів
  const catImg = $('catImg'), headCv = $('catHeadCv');
  let lookReady = false, lookAxis = 'h', lookAmt = 0, lookDrawn = '', lookT = 0, gl = null, glMix = null, glLayers = null;
  const LOOK_DIRS = ['right', 'left', 'up', 'down'];
  const lookSrc = (dir, i) => 'assets/cat-look/' + (i === 0 ? 'right' : dir) + '-' + String(i).padStart(2, '0') + '.avif';
  function placeHead() {
    const a = toScreen(HX, 0), b = toScreen(HX + HW, HH), r = panel.getBoundingClientRect();
    Object.assign(headCv.style, { left: (a.x - r.left) + 'px', top: (a.y - r.top) + 'px', width: (b.x - a.x) + 'px', height: (b.y - a.y) + 'px' });
  }
  if (!calm && matchMedia('(min-width: 901px) and (hover: hover)').matches) {
    loadLook().catch(() => {}); // без WebGL2 чи AVIF лишається звичайний кіт
  }
  async function loadLook() {
    headCv.width = FW; headCv.height = FH;
    gl = headCv.getContext('webgl2', { antialias: false, depth: false, stencil: false });
    if (!gl) return;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp sampler2DArray;
      uniform sampler2DArray frames, flow; uniform vec3 layers; uniform float t;
      in vec2 uv; out vec4 color;
      void main() {
        vec2 f = texture(flow, vec3(uv, layers.z)).rg * 63.5 / vec2(${FW}., ${FH}.);
        vec3 c = mix(texture(frames, vec3(uv - f * t, layers.x)).rgb, texture(frames, vec3(uv + f * (1. - t), layers.y)).rgb, t);
        float a = clamp(min(uv.x, 1. - uv.x) / .05, 0., 1.); // краї смуги м'яко зникають, щоб не було шва з фоном
        color = vec4(c * a, a);
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.uniform1i(gl.getUniformLocation(prog, 'flow'), 1);
    glMix = gl.getUniformLocation(prog, 't'); glLayers = gl.getUniformLocation(prog, 'layers');
    const texArray = (unit, format, w, h, n) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture());
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, w, h, n);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, p, gl.CLAMP_TO_EDGE);
    };

    // Карти зсувів: gzip, крок 0,5 px, кожне число — різниця із сусідом зліва, спершу всі x, потім усі y
    const maps = LOOK_DIRS.length * (LOOK_N - 1), cells = GW * GH;
    const res = await fetch('assets/cat-look/flow.bin');
    if (!res.ok) return;
    const raw = new Int8Array(await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const vec = new Int8Array(raw.length);
    for (let m = 0, k = 0; m < maps; m++) for (let c = 0; c < 2; c++) for (let y = 0; y < GH; y++) {
      for (let x = 0, v = 0; x < GW; x++) { v += raw[k++]; vec[(m * cells + y * GW + x) * 2 + c] = v; }
    }
    texArray(1, gl.RG8_SNORM, GW, GH, maps);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, GW, GH, maps, gl.RG, gl.BYTE, vec);

    // Усі кадри одразу лежать у відеопам'яті: під час руху нічого не розкодовується й не копіюється
    texArray(0, gl.RGBA8, FW, FH, 1 + maps);
    const jobs = [[lookSrc('right', 0), 0]];
    LOOK_DIRS.forEach((d, n) => { for (let i = 1; i < LOOK_N; i++) jobs.push([lookSrc(d, i), n * (LOOK_N - 1) + i]); });
    const worker = async () => {
      for (let job; (job = jobs.shift());) {
        const bmp = await createImageBitmap(await (await fetch(job[0])).blob());
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, job[1], FW, FH, 1, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
        bmp.close();
      }
    };
    const base = new Image();
    base.src = 'assets/cat-look/base.avif';
    await Promise.all([base.decode(), worker(), worker(), worker(), worker()]);

    catImg.setAttribute('href', base.getAttribute('src'));
    catImg.setAttribute('height', String(HH));
    placeHead();
    new ResizeObserver(placeHead).observe(svg);
    drawHead(0, 0, 0);
    headCv.classList.add('on');
    svg.classList.add('turning');
    lookReady = true;
    headCv.addEventListener('webglcontextlost', () => { lookReady = false; headCv.classList.remove('on'); svg.classList.remove('turning'); });
  }
  function drawLook(x, y, now) {
    // Рух рахуємо за часом, а не за кадрами: на 60 і на 144 Гц кіт крутиться однаково
    const dt = Math.min(50, lookT ? now - lookT : 16.7) / 16.7;
    lookT = now;
    // Куди тягне курсор: вбік (h) чи вгору-вниз (v). Голова 695 × 330 у координатах SVG.
    // Вісь обираємо до обрізання до ±1, інакше в кутах обидві «по максимуму» і кіт застрягає
    const nx = (x - 695) / 420, ny = (y - 330) / 260;
    // Ціль округлюємо до справжнього кадру: коли голова зупинилась, картинка завжди чітка
    const aim = (v) => Math.round(Math.max(-1, Math.min(1, v)) * (LOOK_N - 1)) / (LOOK_N - 1);
    const dx = aim(nx), dy = aim(ny);
    // Вбік — головний рух: вгору-вниз лише коли курсор майже над/під котом. У кутах кіт дивиться вбік.
    const ax = Math.abs(nx), ay = Math.abs(ny);
    const want = lookAxis === 'h' ? (ay > ax * 1.5 ? 'v' : 'h') : (ay < ax * 1.3 ? 'h' : 'v');
    const MAXV = 0.06 * dt; // найбільша швидкість голови — однакова і в русі, і через центр
    if (want === lookAxis) {
      // Плавний старт і плавна зупинка: крок пропорційний відстані, але не швидше за MAXV
      const k = 1 - Math.pow(1 - 0.14, dt);
      lookAmt += Math.max(-MAXV, Math.min(MAXV, ((lookAxis === 'h' ? dx : dy) - lookAmt) * k));
    } else if (Math.abs(lookAmt) > MAXV) {
      lookAmt -= Math.sign(lookAmt) * MAXV; // до центру з тією ж швидкістю, без гальмування
    } else {
      const t = want === 'h' ? dx : dy;
      const rest = MAXV - Math.abs(lookAmt);
      lookAxis = want;
      lookAmt = Math.sign(t) * Math.min(Math.abs(t), rest);
    }
    const dir = lookAxis === 'h' ? (lookAmt >= 0 ? 0 : 1) : (lookAmt >= 0 ? 3 : 2); // номер у LOOK_DIRS
    const pos = Math.min(1, Math.abs(lookAmt)) * (LOOK_N - 1);
    const i = Math.min(LOOK_N - 2, Math.floor(pos));
    const mix = Math.round((pos - i) * 100) / 100;
    const key = dir + ':' + i + ':' + mix;
    if (key === lookDrawn) return;
    lookDrawn = key;
    drawHead(dir, i, mix);
  }
  function drawHead(dir, i, mix) {
    const m = dir * (LOOK_N - 1) + i; // карта зсувів між кадрами i та i + 1; кадр 00 спільний для всіх боків
    gl.uniform3f(glLayers, i ? m : 0, m + 1, m);
    gl.uniform1f(glMix, mix);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---------- Головний цикл ---------- */
  function frame(now) {
    // Голова нерухома. Зіниці ходять лише вліво-вправо; на телефоні кіт сам повільно озирається.
    const sp = pointer.seen ? toSvg(pointer.x, pointer.y) : null;
    const x = sp ? sp.x : 695 + Math.sin(now / 1700) * 500;
    if (lookReady) drawLook(x, sp ? sp.y : 330, now);
    const dx = x - 695;
    eyeX += (Math.sign(dx) * 5.5 * Math.min(1, Math.abs(dx) / 340) - eyeX) * 0.12;
    const eyeNow = eyeX.toFixed(1);
    if (eyeNow !== eyeDrawn) {
      eyeDrawn = eyeNow;
      pupils.forEach((el) => el.setAttribute('transform', 'translate(' + eyeNow + ' 0)'));
    }

    // Стрілка в колі дивиться на курсор
    if (pointer.seen) {
      const r = spin.getBoundingClientRect();
      if (r.width) {
        const want = Math.atan2(pointer.y - r.top - r.height / 2, pointer.x - r.left - r.width / 2) * 180 / Math.PI;
        turn += (((want - turn + 540) % 360) - 180) * 0.14;
        const turnNow = turn.toFixed(1);
        if (turnNow !== turnDrawn) { turnDrawn = turnNow; arrow.style.setProperty('--turn', turnNow + 'deg'); }
      }
    }

    // Курсор на коті теж вважається гладженням
    if (!petting) lastPet = now;
    else if (patience > 0 && now - lastPet > 4000) { lastPet = now; touchCat('head'); }

    if (state !== 'work' && now - lastTouch > 11000 && scrollY < 200) { lastTouch = now; say(pick('idle')); }
    requestAnimationFrame(frame);
  }

  /* ---------- Вказівник і кільце ---------- */
  const cursor = document.querySelector('.cursor');
  const dot = document.querySelector('.cursor__dot'), ring = document.querySelector('.cursor__ring');
  const ringPos = { x: pointer.x, y: pointer.y };
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.seen = true;
    petting = e.pointerType === 'mouse' && !!e.target.closest?.('#zones > *');
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    cursor.classList.toggle('big', !!e.target.closest?.('a, button, #zones > *'));
    cursor.classList.toggle('on-cat', petting);
  }, { passive: true });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.documentElement.style.cursor = 'none';
    const style = document.createElement('style');
    style.textContent = '*{cursor:none !important}';
    document.head.append(style);
    (function follow() {
      ringPos.x += (pointer.x - ringPos.x) * 0.16;
      ringPos.y += (pointer.y - ringPos.y) * 0.16;
      ring.style.translate = `${ringPos.x.toFixed(1)}px ${ringPos.y.toFixed(1)}px`;
      requestAnimationFrame(follow);
    })();
  }

  // Кнопки мають мінімальний розмір, а коло стискається з вікном: не даємо їм зійтись
  function placeSpin() {
    spin.style.setProperty('--push', '0px');
    const r = spin.getBoundingClientRect();
    if (!r.width) return;
    const push = Math.max(0, document.querySelector('.btn--ghost').getBoundingClientRect().right + 12 - r.left);
    spin.style.setProperty('--push', push.toFixed(1) + 'px');
  }
  /* ---------- Кіт коментує напрями ---------- */
  const catNote = $('catNote'), noteDefault = catNote.textContent;
  let noteTimer;
  function setNote(text) {
    if (catNote.textContent === text) return;
    catNote.classList.add('swap');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { catNote.textContent = text; catNote.classList.remove('swap'); }, calm ? 0 : 160);
  }
  document.querySelectorAll('.dir').forEach((card) => {
    card.addEventListener('mouseenter', () => setNote(card.dataset.cat));
    card.addEventListener('mouseleave', () => setNote(noteDefault));
  });

  /* ---------- Поява карток при скролі ---------- */
  const bento = document.querySelector('.bento');
  if (!calm && 'IntersectionObserver' in window) {
    bento.classList.add('anim');
    const showDir = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        showDir.unobserve(e.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    bento.querySelectorAll('.dir').forEach((card, i) => {
      card.style.setProperty('--n', i % 3);
      card.style.setProperty('--r', (i % 2 ? 3 : -3) + 'deg');
      card.querySelectorAll('.tools li').forEach((li, t) => li.style.setProperty('--t', t));
      showDir.observe(card);
    });
  }

  /* ---------- Кнопка «вгору»: з'являється, коли хіро лишилось позаду ---------- */
  const toTop = $('toTop');
  const toggleTop = () => toTop.classList.toggle('is-shown', scrollY > innerHeight * 0.9);
  addEventListener('scroll', toggleTop, { passive: true });
  toggleTop();
  toTop.addEventListener('click', () => {
    history.replaceState(null, '', location.pathname + location.search);
    scrollTo({ top: 0 });
  });

  /* ---------- Роботи: заголовок по літерах, поява, нахил ---------- */
  const work = $('work'), workGrid = $('workGrid'), workTitle = $('workTitle');
  const cases = [...workGrid.querySelectorAll('.case')];
  // Паралакс фону: поки секція їде повз екран, хутро проходить свою висоту від верху до низу
  const workBg = $('workBg');
  let parallaxQueued = false;
  function parallax() {
    parallaxQueued = false;
    if (innerWidth <= 900) return;
    const r = work.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, -r.top / r.height));
    const furH = Math.max(innerWidth * 1.4, innerHeight);
    workBg.style.setProperty('--py', (-p * (furH - innerHeight)).toFixed(1) + 'px');
  }
  if (!calm) {
    addEventListener('scroll', () => { if (!parallaxQueued) { parallaxQueued = true; requestAnimationFrame(parallax); } }, { passive: true });
    addEventListener('resize', parallax);
    parallax();
  }

  let c = 0;
  const label = workTitle.textContent;
  workTitle.setAttribute('aria-label', label);
  workTitle.innerHTML = label.split(' ').map((w) => '<span class="w" aria-hidden="true">' + [...w.replace(/,$/, '')].map((l) => '<span class="c" style="--c:' + (c++) + '">' + l + '</span>').join('') + '</span>' + (w.endsWith(',') ? '<span aria-hidden="true">,</span>' : '')).join(' ');
  if ('IntersectionObserver' in window) {
    if (!calm) { workGrid.classList.add('anim'); workTitle.classList.add('is-split'); }
    const showOnce = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      showOnce.unobserve(e.target);
    }), { threshold: 0.15 });
    showOnce.observe(workTitle);
    cases.forEach((el, i) => { el.style.setProperty('--n', i); showOnce.observe(el); });
    const steps = document.querySelector('.steps');
    if (!calm) steps.classList.add('anim');
    const stepItems = [...steps.querySelectorAll('li')];
    stepItems.forEach((el, i) => el.style.setProperty('--n', i));
    // Запускаємо, коли картки вже на екрані, а не тільки-но з'явились знизу
    const stepsIn = new IntersectionObserver((entries, o) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      stepItems.forEach((el) => el.classList.add('in'));
      o.disconnect();
    }), { rootMargin: '0px 0px -35% 0px' });
    stepsIn.observe(steps);
    // Кіт коментує кроки
    const procNote = $('procNote'), procDefault = procNote.textContent;
    let procTimer;
    const setProc = (text) => {
      if (procNote.textContent === text) return;
      procNote.classList.add('swap');
      clearTimeout(procTimer);
      procTimer = setTimeout(() => { procNote.textContent = text; procNote.classList.remove('swap'); }, calm ? 0 : 160);
    };
    stepItems.forEach((el) => {
      el.addEventListener('mouseenter', () => setProc(el.dataset.cat));
      el.addEventListener('mouseleave', () => setProc(procDefault));
    });
    // Сцени рухаються, лише коли картку видно
    const liveArt = new IntersectionObserver((entries) => entries.forEach((e) => {
      e.target.classList.toggle('live', e.isIntersecting);
    }));
    cases.forEach((el) => liveArt.observe(el));
  } else cases.forEach((el) => el.classList.add('live'));

  // Петлі на картках робіт грають лише тоді, коли картку видно. При «менше руху» — тільки заставка.
  if (!calm && 'IntersectionObserver' in window) {
    const loopIo = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); }), { threshold: 0.2 });
    workGrid.querySelectorAll('.case__media video').forEach((v) => loopIo.observe(v));
  }

  // Роботи: проєкт відкривається на весь екран
  const caseView = $('caseView'), caseViewIn = $('caseViewIn'), caseClose = $('caseClose');
  let openCase = null;
  function fromCard(card) {
    const r = card.getBoundingClientRect();
    return 'translate(' + r.left + 'px, ' + r.top + 'px) scale(' + (r.width / innerWidth) + ', ' + (r.height / innerHeight) + ')';
  }
  // Плеєр у стилі сайту: жовта кнопка, жовта смуга прогресу, на весь екран
  function makePlayer(v) {
    const box = v.parentElement;
    const fmt = (t) => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
    box.insertAdjacentHTML('beforeend', '<div class="vp">' +
      '<button class="vp__play" type="button" aria-label="Відтворити або пауза"><svg class="i-pause" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3.6" height="12" rx="1.2"/><rect x="9.4" y="2" width="3.6" height="12" rx="1.2"/></svg><svg class="i-play" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.6v10.8c0 .8.9 1.3 1.6.9l8.4-5.4c.6-.4.6-1.4 0-1.8L6.1 1.7c-.7-.4-1.6.1-1.6.9z"/></svg></button>' +
      '<div class="vp__track" role="slider" tabindex="0" aria-label="Перемотування" aria-valuemin="0" aria-valuemax="100"><i class="vp__fill"></i></div>' +
      '<span class="vp__time">0:00 / 0:00</span>' +
      '<button class="vp__full" type="button" aria-label="На весь екран"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/></svg></button></div>');
    const play = box.querySelector('.vp__play'), track = box.querySelector('.vp__track'), fill = box.querySelector('.vp__fill'), time = box.querySelector('.vp__time');
    const toggle = () => (v.paused ? v.play().catch(() => {}) : v.pause());
    const sync = () => { box.classList.toggle('paused', v.paused); };
    const tick = () => {
      const p = v.duration ? v.currentTime / v.duration : 0;
      fill.style.width = (p * 100) + '%';
      track.setAttribute('aria-valuenow', Math.round(p * 100));
      time.textContent = fmt(v.currentTime) + ' / ' + fmt(v.duration);
    };
    v.addEventListener('play', sync); v.addEventListener('pause', sync); v.addEventListener('ended', sync);
    v.addEventListener('timeupdate', tick); v.addEventListener('loadedmetadata', tick);
    v.addEventListener('click', toggle);
    play.addEventListener('click', toggle);
    const seek = (e) => { const r = track.getBoundingClientRect(); if (v.duration) { v.currentTime = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * v.duration; tick(); } };
    track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); seek(e); });
    track.addEventListener('pointermove', (e) => { if (track.hasPointerCapture(e.pointerId)) seek(e); });
    track.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); v.currentTime += e.key === 'ArrowRight' ? 5 : -5; tick(); }
    });
    box.querySelector('.vp__full').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (box.requestFullscreen) box.requestFullscreen().catch(() => {});
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iPhone уміє на весь екран лише саме відео
    });
    sync(); tick();
  }
  // Серія епізодів (вертикальні рілси): відкриваються по одному поверх кейсу, зі звуком і своїм плеєром
  let epView = null, epVideo = null, epList = null, epNow = 0;
  function openEp(list, n) {
    if (!epView) {
      document.body.insertAdjacentHTML('beforeend', '<div class="ep-view" role="dialog" aria-modal="true" aria-label="Епізод" hidden>' +
        '<span class="ep-view__n"></span>' +
        '<button class="ep-view__close" type="button" aria-label="Закрити епізод"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>' +
        '<div class="ep-view__stage">' +
        '<button class="ep-view__nav" type="button" data-go="-1" aria-label="Попередній епізод"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg></button>' +
        '<div class="ep-view__box"><video playsinline preload="auto"></video></div>' +
        '<button class="ep-view__nav" type="button" data-go="1" aria-label="Наступний епізод"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4l6 6-6 6"/></svg></button>' +
        '</div></div>');
      epView = document.body.lastElementChild;
      epVideo = epView.querySelector('video');
      makePlayer(epVideo);
      epView.querySelector('.ep-view__close').addEventListener('click', closeEp);
      epView.querySelectorAll('.ep-view__nav').forEach((b) => b.addEventListener('click', () => showEp(epNow + Number(b.dataset.go))));
      epView.addEventListener('click', (e) => { if (e.target === epView || e.target.classList.contains('ep-view__stage')) closeEp(); });
      // Наприкінці епізоду — одразу наступний
      epVideo.addEventListener('ended', () => { if (epNow < epList.length) showEp(epNow + 1); });
    }
    epList = list;
    epView.hidden = false;
    showEp(n);
    epView.querySelector('.ep-view__close').focus();
  }
  function showEp(n) {
    if (n < 1 || n > epList.length) return;
    epNow = n;
    const b = epList[n - 1];
    epVideo.poster = b.querySelector('img').src;
    epVideo.src = b.closest('.case__eps').dataset.src + n + '.mp4';
    epVideo.play().catch(() => {});
    epView.querySelector('.ep-view__n').textContent = 'EP.0' + n + ' / 0' + epList.length;
    epView.querySelector('[data-go="-1"]').disabled = n === 1;
    epView.querySelector('[data-go="1"]').disabled = n === epList.length;
  }
  function closeEp() {
    if (!epView || epView.hidden) return;
    if (document.fullscreenElement) document.exitFullscreen();
    epVideo.pause(); epVideo.removeAttribute('src'); epVideo.load();
    epView.hidden = true;
    const b = epList && epList[epNow - 1];
    if (b && b.isConnected) b.focus({ preventScroll: true });
  }
  // Esc спершу закриває епізод, а вже наступний — сам кейс
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !epView || epView.hidden) return;
    e.stopImmediatePropagation(); closeEp();
  }, true);
  caseViewIn.addEventListener('click', (e) => {
    const b = e.target.closest('.ep');
    if (b) openEp([...b.parentElement.querySelectorAll('.ep')], Number(b.dataset.ep));
  });
  function showCase(card) {
    openCase = card;
    caseViewIn.innerHTML = card.innerHTML;
    caseViewIn.querySelectorAll('video').forEach((v) => { v.controls = true; });
    // Якщо в роботи є повний огляд — замість короткої петлі показуємо його, зі своїм плеєром
    caseViewIn.querySelectorAll('.case__media[data-full] video').forEach((v) => {
      v.controls = false; v.loop = false; v.preload = 'auto';
      v.src = v.parentElement.dataset.full;
      makePlayer(v);
      if (!calm) v.play().catch(() => {});
    });
    document.documentElement.style.overflow = 'hidden';
    caseView.hidden = false;
    caseView.scrollTop = 0;
    placeCase();
    caseClose.focus();
    if (!calm) caseView.animate([{ transform: fromCard(card), opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2, 1, .3, 1)' });
  }
  // Відео (чи сітка епізодів) — по центру екрана, але не вище за рядок із хрестиком і плашкою
  function placeCase() {
    if (!openCase) return;
    const vis = [...caseViewIn.querySelectorAll('.case__media--site, .case__eps')].find((el) => el.offsetParent);
    if (!vis) return caseView.style.removeProperty('--mt');
    caseView.style.setProperty('--mt', Math.max(110, Math.round((innerHeight - vis.offsetHeight) / 2)) + 'px');
  }
  addEventListener('resize', placeCase);
  function hideCase() {
    closeEp();
    if (!openCase) return;
    const card = openCase;
    openCase = null;
    const done = () => { caseView.hidden = true; caseViewIn.innerHTML = ''; document.documentElement.style.overflow = ''; card.focus({ preventScroll: true }); };
    if (calm) return done();
    caseView.animate([{ transform: 'none', opacity: 1 }, { transform: fromCard(card), opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' }).finished.then((a) => { done(); a.cancel(); });
  }
  cases.forEach((card) => {
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.addEventListener('click', (e) => { if (!e.target.closest('a')) showCase(card); }); // посилання на сайт клієнта відкриває сайт, а не кейс
    card.addEventListener('keydown', (e) => { if (e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showCase(card); } });
  });
  caseClose.addEventListener('click', hideCase);
  caseView.addEventListener('click', (e) => { if (e.target === caseView || e.target === caseViewIn) hideCase(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideCase(); });

  /* ---------- Примітки кота прилітають справа ---------- */
  if (!calm && 'IntersectionObserver' in window) {
    const noteHeads = [...document.querySelectorAll('.section__head')].filter((head) => head.querySelector('.note'));
    noteHeads.forEach((head) => head.querySelector('.note').classList.add('fly'));
    // Стежимо за заголовком: сама примітка стартує за межами екрана
    const notesIn = new IntersectionObserver((entries, o) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.querySelector('.note').classList.add('in');
      o.unobserve(e.target);
    }), { rootMargin: '0px 0px -20% 0px' });
    noteHeads.forEach((head) => notesIn.observe(head));
  }

  /* ---------- «Про мене» наїжджає на «Як я працюю» ---------- */
  const stack = $('stack');
  if (stack) {
    const proc = $('process'), about = $('about');
    const wide = matchMedia('(min-width: 901px)');
    let travel = 0;
    function fadeRule() {
      if (!stack.classList.contains('on')) return about.style.removeProperty('--rule');
      const left = about.getBoundingClientRect().top / travel;
      about.style.setProperty('--rule', Math.max(0, Math.min(1, left / .12)).toFixed(3));
    }
    function measureStack() {
      const on = wide.matches;
      if (on) {
        const top = Math.min(0, innerHeight - proc.offsetHeight);
        travel = innerHeight;
        stack.style.setProperty('--proc-top', top + 'px');
        stack.style.setProperty('--d', travel + 'px');
        about.style.setProperty('--d', travel + 'px');
      }
      stack.classList.toggle('on', on);
      fadeRule();
    }
    measureStack();
    new ResizeObserver(measureStack).observe(proc);
    addEventListener('resize', measureStack);
    wide.addEventListener('change', measureStack);
    addEventListener('scroll', () => requestAnimationFrame(fadeRule), { passive: true });
  }

  /* ---------- Кіт визирає з-за фото ---------- */
  const aboutCat = $('aboutCat');
  if (aboutCat && !calm) {
    aboutCat.classList.add('down');
    new IntersectionObserver((entries, o) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      aboutCat.classList.remove('down');
      o.disconnect();
    }), { threshold: .35 }).observe(aboutCat.parentElement);
  }

  /* ---------- Велике слово у футері на всю ширину ---------- */
  const footWord = $('footWord');
  function fitFootWord() {
    footWord.style.fontSize = '100px';
    footWord.style.fontSize = (100 * footWord.parentElement.clientWidth / footWord.getBoundingClientRect().width).toFixed(2) + 'px';
  }
  // Слово показуємо вже в потрібному шрифті й розмірі, висоту блоку задано в CSS
  footWord.style.visibility = 'hidden';
  fitFootWord();
  document.fonts.ready.then(() => {
    fitFootWord();
    footWord.style.visibility = '';
    // Шрифти змінили висоту секцій: повертаємось точно до якоря з адреси
    const anchor = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (anchor) scrollTo({ top: Math.round(anchor.getBoundingClientRect().top + scrollY), behavior: 'instant' });
  });
  addEventListener('resize', fitFootWord);
  // Кнопка «вгору» не заважає великому слову
  new IntersectionObserver(([e]) => toTop.classList.toggle('in-foot', e.isIntersecting)).observe(footWord);

  /* ---------- Меню на весь екран (планшет і телефон) ---------- */
  const menu = document.createElement('div');
  menu.className = 'menu';
  menu.innerHTML = '<button class="burger menu__close" type="button" aria-label="Закрити меню"><i></i><i></i><i></i></button><div class="menu__word" aria-hidden="true">OLENA SHEPEL<i>.</i></div><nav class="menu__nav"></nav>';
  const menuNav = menu.querySelector('.menu__nav');
  const menuArrow = document.querySelector('#toWork .btn__arrow');
  document.querySelectorAll('.top .pills a:not(.tg)').forEach((a) => {
    const link = a.cloneNode(true);
    link.append(menuArrow.cloneNode(true));
    menuNav.append(link);
  });
  menu.append(document.querySelector('#contact .btn--yellow').cloneNode(true));
  menu.insertAdjacentHTML('beforeend', '<div class="menu__peek" aria-hidden="true"><img src="assets/cat-head.webp?v=2" alt="" width="440" height="391"></div>');
  document.body.append(menu);
  function setMenu(open) {
    menu.classList.toggle('on', open);
    document.documentElement.classList.toggle('menu-open', open);
    document.querySelectorAll('.burger').forEach((b) => b.setAttribute('aria-expanded', String(open)));
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('.burger')) setMenu(!menu.classList.contains('on'));
    else if (e.target.closest?.('.menu a')) setMenu(false);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', () => setMenu(false));

  /* ---------- Меню при прокрутці вгору ---------- */
  const floatBar = document.createElement('div');
  floatBar.className = 'floatbar';
  floatBar.innerHTML = document.querySelector('.top').innerHTML;
  document.body.append(floatBar);
  let lastY = scrollY, navTimer = 0;
  // Після кліку по пункту меню воно ховається і не з'являється, доки триває переїзд
  const waitNav = () => { clearTimeout(navTimer); navTimer = setTimeout(() => { navTimer = 0; lastY = scrollY; }, 200); };
  floatBar.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#"]')) return;
    floatBar.classList.remove('show');
    waitNav();
  });
  addEventListener('scroll', () => {
    if (navTimer) { waitNav(); return; }
    const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) < 4) return;
    floatBar.classList.toggle('show', dy < 0 && y > innerHeight * .8);
    lastY = y;
  }, { passive: true });

  /* ---------- «Про мене»: точно на початок секції ---------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href="#about"]');
    if (!link) return;
    e.preventDefault();
    const about = $('about'), target = () => Math.round(about.getBoundingClientRect().top + scrollY);
    scrollTo({ top: target(), behavior: calm ? 'auto' : 'smooth' });
    // Висоти секцій могли змінитися дорогою: доводимо точно
    addEventListener('scrollend', () => {
      if (Math.abs(about.getBoundingClientRect().top) > 1) scrollTo({ top: target(), behavior: 'auto' });
    }, { once: true });
    history.replaceState(null, '', '#about');
  });

  addEventListener('resize', () => { placeBubble(); placeSpin(); });
  placeBubble();
  placeSpin();
  document.fonts.ready.then(placeSpin);
  setTimeout(() => say('Я працюю.', 3000), 1200);
  // Текст рівно на все коло, без розриву
  document.fonts.ready.then(() => {
    const n = spinText.firstElementChild.textContent.length;
    spinText.style.letterSpacing = '0px';
    spinText.style.letterSpacing = ((2 * Math.PI * 52 - spinText.getComputedTextLength()) / n).toFixed(3) + 'px';
  });
  requestAnimationFrame(frame);
})();
