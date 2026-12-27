(() => {
  let BATCH = 40;
  let running = false;

  const T = {
    fa: { w1:'لایک', w2:'روب', maxHint:'حداکثر ۱۰۰', title:'لایک‌روب', sub:'پاک‌سازی لایک‌ها', batches:'تعداد دسته', allHint:'۰ یعنی همه', size:'پست در هر دسته', tick:'فاصله تیک زدن', rest:'استراحت بین دسته‌ها', to:'تا', ms:'میلی‌ثانیه', s:'ثانیه', m:'دقیقه', start:'شروع', stop:'توقف', note:'آهسته‌تر، امن‌تر', ready:'آماده',
      stopped:'متوقف شد', stopping:'در حال توقف…', nf:'پیدا نشد', blocked:'اینستا محدودیت داده. حداقل یکی دو روز اجرا نکن.', picking:(a,b)=>`انتخاب ${a} از ${b}`, resting:(t,m,s)=>`${t} تا برداشته شد. استراحت ${m} دقیقه و ${s} ثانیه`, done:t=>`تمام شد: ${t} تا`, removed:t=>`برداشته‌شده: ${t}` },
 en: { w1:'Like', w2:'Sweep', maxHint:'max 100', title:'LikeSweep', sub:'Like cleanup', batches:'Batches', allHint:'0 means all', size:'Posts per batch', tick:'Delay between picks', rest:'Rest between batches', to:'to', ms:'ms', s:'sec', m:'min', start:'Start', stop:'Stop', note:'Slower is safer', ready:'Ready',
   stopped:'Stopped', stopping:'Stopping…', nf:'Not found', blocked:'Instagram has restricted this action. Wait a day or two.', picking:(a,b)=>`Selected ${a} of ${b}`, resting:(t,m,s)=>`${t} removed. Resting ${m}m ${s}s`, done:t=>`Done: ${t}`, removed:t=>`removed: ${t}` }
  };
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem('ls-cfg')) || {}; } catch {}
  let lang = cfg.lang === 'en' ? 'en' : 'fa';
  const tr = (k, ...a) => typeof T[lang][k] === 'function' ? T[lang][k](...a) : T[lang][k];

  for (const [name, file] of [['IUfa', 'fonts/mikhak-fd.woff2'], ['IUen', 'fonts/mikhak.woff2']])
    fetch(chrome.runtime.getURL(file)).then(r => r.arrayBuffer())
    .then(b => new FontFace(name, b, { weight: '100 900' }).load())
    .then(f => document.fonts.add(f)).catch(() => {});

  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;top:0;left:0;z-index:999999';
  const ui = panel.attachShadow({ mode: 'open' });
  const num = (id, v, min = 0) => `<input id="${id}" type="number" min="${min}" value="${v}">`;
  ui.innerHTML = `<style>
  * { box-sizing:border-box; margin:0; font-family:inherit }
  .card { width:290px; overflow:hidden; background:#12102b; color:#f4f2ff; border:1px solid #736bbd; border-radius:22px; padding:14px; font:14px IUfa,Tahoma,sans-serif; box-shadow:0 16px 40px #0008 }
  .card[dir=ltr] { font-family:IUen,system-ui,sans-serif }
  header { display:flex; align-items:center; gap:10px }
  .dot { width:36px; height:36px; border-radius:12px; background:linear-gradient(120deg,#1c39bb,#6a2fd0 55%,#c13584); color:#fff; display:grid; place-items:center; font-size:20px }
  h1 { font-size:19px; font-weight:800; line-height:1.1 }
  small, .note { color:#aaa5d6; font-size:12px }
  .ghost { background:none; border:1px solid #736bbd; color:#f4f2ff; border-radius:99px; padding:3px 9px; cursor:pointer }
  #lang { margin-inline-start:auto }
  .body { display:grid; gap:9px }
  .two { display:grid; grid-template-columns:1fr 1fr; gap:9px }
  .box { background:#1d1a42; border-radius:14px; padding:9px 11px; display:grid; gap:6px }
  input, select { width:100%; min-width:0; background:#0c0a20; color:#f4f2ff; border:1px solid #736bbd; border-radius:9px; padding:5px; text-align:center; font-size:14px }
  .two input { font-size:24px; font-weight:800; color:#ffc247 }
  .range { display:flex; align-items:center; gap:6px }
  select { width:105px; flex:none }
  button:focus-visible, input:focus-visible, select:focus-visible { outline:2px solid #ffc247 }
  .act { display:grid; grid-template-columns:2fr 1fr; gap:9px }
  .act button { border-radius:14px; padding:10px; font-size:16px; font-weight:800; cursor:pointer; border:2px solid #7b4ae2 }
  #start { background:linear-gradient(120deg,#1c39bb,#6a2fd0 55%,#c13584); color:#fff }
  #start:disabled { opacity:.45; cursor:default }
  #stop { background:none; color:#cbb8ff }
  .bar { height:6px; background:#0c0a20; border-radius:9px; overflow:hidden }
  #fill { height:100%; width:0; background:linear-gradient(90deg,#2bb7c9,#7b4ae2,#c13584); transition:width .3s }
  #log { text-align:center; min-height:20px; font-size:13px }
  .note { text-align:center }
  .card { position:fixed; display:flex; flex-direction:column; visibility:hidden; transition:clip-path .45s cubic-bezier(.3,1.25,.5,1), opacity .25s, visibility 0s .45s; opacity:0; cursor:grab; touch-action:none }
  .card.open { visibility:visible; opacity:1; transition:clip-path .55s cubic-bezier(.3,1.2,.4,1), opacity .2s }
  .card.up { flex-direction:column-reverse }
  .band { height:80px; flex:none }
  .body { min-height:0; overflow:auto; margin:8px 0; cursor:auto; touch-action:auto }
  .foot { display:flex; gap:6px; align-items:center; justify-content:space-between }
  .pill { position:fixed; width:80px; height:80px; display:flex; flex-direction:column; align-items:center; justify-content:center; line-height:1.15; border:0; border-radius:22px; background:linear-gradient(115deg,#1c39bb,#6a2fd0 55%,#c13584); color:#fff; font:800 20px IUfa,Tahoma,sans-serif; cursor:grab; touch-action:none; user-select:none; box-shadow:0 8px 24px #0007; transition:box-shadow .3s, scale .2s }
  .pill[dir=ltr] { font-family:IUen,system-ui,sans-serif }
  .pill:hover { scale:1.05; box-shadow:0 8px 28px #8a4dffaa }
  .pill.open:hover { scale:1 }
  @media (prefers-reduced-motion:reduce) { .card, .card.open, .pill { transition:none } }
  [hidden] { display:none }
  </style>
  <div class="card">
  <div class="band"></div>
  <div class="body">
  <div class="two">
  <label class="box"><span data-t="batches"></span>${num('ls-n', 2)}<small data-t="allHint"></small></label>
  <label class="box"><span data-t="size"></span>${num('ls-size', 40, 1)}<small data-t="maxHint"></small></label>
  </div>
  <div class="box"><span data-t="tick"></span><div class="range">${num('ls-pmin', 400)}<small data-t="to"></small>${num('ls-pmax', 1300)}
  <select id="ls-punit"><option value="1" data-t="ms"></option><option value="1000" data-t="s"></option></select></div></div>
  <div class="box"><span data-t="rest"></span><div class="range">${num('ls-min', 2)}<small data-t="to"></small>${num('ls-max', 5)}
  <select id="ls-unit"><option value="60000" data-t="m"></option><option value="1000" data-t="s"></option></select></div></div>
  <div class="act"><button id="start" data-t="start"></button><button id="stop" data-t="stop"></button></div>
  <div class="bar"><div id="fill"></div></div>
  <div id="log" role="status"></div>
  <div class="note" data-t="note"></div>
  </div>
  <div class="foot"><button class="ghost" id="lang"></button><small data-t="sub"></small><button class="ghost" id="fold">−</button></div>
  </div>
  <button class="pill" aria-expanded="false"><span data-t="w1"></span><span data-t="w2"></span></button>`;
  document.body.appendChild(panel);

  const $ = id => ui.getElementById(id);
  const fields = [...ui.querySelectorAll('input, select')];
  const save = () => {
    fields.forEach(f => cfg[f.id] = f.value);
    cfg.lang = lang;
    try { localStorage.setItem('ls-cfg', JSON.stringify(cfg)); } catch {}
  };
  fields.forEach(f => { if (cfg[f.id] !== undefined) f.value = cfg[f.id]; f.onchange = save; });
  panel.addEventListener('keydown', e => e.stopPropagation());

  let last = ['ready'];
  const log = (...m) => { last = m; $('log').textContent = m[0] === 'raw' ? m[1]() : tr(...m); };
  function render() {
    const card = ui.querySelector('.card');
    card.dir = ui.querySelector('.pill').dir = lang === 'fa' ? 'rtl' : 'ltr';
    ui.querySelectorAll('[data-t]').forEach(e => e.textContent = tr(e.dataset.t));
    $('lang').textContent = lang === 'fa' ? 'EN' : 'فا';
    log(...last);
  }
  render();
  $('lang').onclick = () => { lang = lang === 'fa' ? 'en' : 'fa'; save(); render(); };
  const card = ui.querySelector('.card'), pill = ui.querySelector('.pill');
  const W = 290, PW = 80, PH = 80;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
  let pos = cfg.pos || { x: 16, y: innerHeight - 96 }, open = false;

  function place() {
    const x = clamp(pos.x, 8, innerWidth - PW - 8), y = clamp(pos.y, 8, innerHeight - PH - 8);
    pill.style.left = x + 'px'; pill.style.top = y + 'px';
    const up = y > innerHeight / 2;
    const left = clamp(x + PW / 2 - W / 2, 8, innerWidth - W - 8);
    card.classList.toggle('up', up);
    card.style.left = left + 'px';
    card.style.top = up ? 'auto' : y - 8 + 'px';
    card.style.bottom = up ? innerHeight - y - PH - 8 + 'px' : 'auto';
    card.style.maxHeight = (up ? y + PH : innerHeight - y + 8) - 8 + 'px';
    const l = x - left, t = up ? 'calc(100% - 88px)' : '8px', bt = up ? '8px' : 'calc(100% - 88px)';
    card.style.clipPath = open ? 'inset(0px 0px 0px 0px round 22px)'
    : `inset(${t} ${W - l - PW}px ${bt} ${l}px round 22px)`;
  }
  function toggle(v) {
    open = v;
    card.classList.toggle('open', v);
    pill.classList.toggle('open', v);
    pill.setAttribute('aria-expanded', v);
    place();
  }

  let drag = null, dragged = false;
  function down(e) {
    if (e.button || (e.currentTarget === card && e.target.closest('input, select, button, label, .body'))) return;
    const r = pill.getBoundingClientRect();
    drag = { sx: e.clientX, sy: e.clientY, x: r.left, y: r.top };
    dragged = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    pos = { x: clamp(drag.x + dx, 8, innerWidth - PW - 8), y: clamp(drag.y + dy, 8, innerHeight - PH - 8) };
    card.style.transition = 'none';
    place();
  }
  function up() {
    if (!drag) return;
    drag = null;
    card.style.transition = '';
    if (dragged) { cfg.pos = pos; save(); }
  }
  for (const el of [pill, card]) {
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  pill.onclick = () => { if (!dragged) toggle(!open); dragged = false; };
  $('fold').onclick = () => toggle(false);
  $('lang').addEventListener('click', () => requestAnimationFrame(place));
  addEventListener('resize', place);

  const onLikes = () => location.pathname.startsWith('/your_activity/interactions/likes');
  setInterval(() => { const d = onLikes() ? 'block' : 'none'; if (panel.style.display !== d) { panel.style.display = d; place(); } }, 1000);
  place();

  const rand = (a, b) => a + Math.random() * (b - a);

  async function sleep(ms) {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (!running || !onLikes()) throw new Error('stopped');
      await new Promise(r => setTimeout(r, 300));
    }
  }

  function click(el) {
    el.scrollIntoView({ block: 'center' });
    const o = { bubbles: true, cancelable: true, view: window };
    el.dispatchEvent(new PointerEvent('pointerdown', o));
    el.dispatchEvent(new MouseEvent('mousedown', o));
    el.dispatchEvent(new PointerEvent('pointerup', o));
    el.dispatchEvent(new MouseEvent('mouseup', o));
    el.click();
  }

  const byText = (words, root = document) =>
  [...root.querySelectorAll('span, button, div[role="button"]')]
  .filter(e => !panel.contains(e) && e.getClientRects().length > 0 && words.includes(e.textContent.trim()));

  async function waitFor(fn, what) {
    for (let i = 0; i < 40; i++) {
      const r = fn();
      if (r) return r;
      await sleep(500);
    }
    throw Object.assign(new Error('nf'), { what });
  }

  function checkBlocked() {
    const d = [...document.querySelectorAll('[role="dialog"]')].map(e => e.textContent).join(' ');
    if (/Try Again Later|Action Blocked|restrict certain activity|بعداً دوباره/i.test(d))
      throw new Error('blocked');
  }

  async function runBatch() {
    checkBlocked();
    $('fill').style.width = '0';
    for (let i = 0; i < 2 && !byText(['Select', 'انتخاب']).length; i++) {
      const cancel = byText(['Cancel', 'لغو']).at(-1);
      if (!cancel) break;
      click(cancel);
      await sleep(rand(1200, 2000));
    }
    const select = await waitFor(() => byText(['Select', 'انتخاب'])[0], 'Select');
    click(select);
    await sleep(rand(1500, 3000));

    const boxes = () => [...document.querySelectorAll('[aria-label="Toggle checkbox"]')];
    await waitFor(() => boxes().length, 'checkbox');

    let count = 0;
    while (count < BATCH) {
      const list = boxes();
      if (count >= list.length) {
        list.at(-1).scrollIntoView();
        await sleep(rand(2500, 4000));
        if (boxes().length <= count) break;
        continue;
      }
      click(list[count]);
      count++;
      log('picking', count, BATCH);
      $('fill').style.width = `${count / BATCH * 100}%`;
      const num = id => Math.max(0, parseFloat(ui.querySelector(id).value) || 0);
      const lo = num('#ls-pmin');
      await sleep(rand(lo, Math.max(lo, num('#ls-pmax'))) * +ui.querySelector('#ls-punit').value);
    }

    await sleep(rand(1500, 3500));
    const words = ['Unlike', 'نپسندیدن'];
    const first = await waitFor(() => byText(words).at(-1), 'Unlike');
    click(first);
    await sleep(rand(1500, 3000));
    const confirm = await waitFor(() => {
      const all = [...document.body.querySelectorAll('*')]
      .filter(e => !panel.contains(e) && e.getClientRects().length);
      const title = all.find(e => /^(Unlike posts\?|Are you sure you want to unlike)/i.test(e.textContent.trim()) && !e.children.length);
      for (let box = title?.parentElement; box && box !== document.body; box = box.parentElement) {
        const hit = [...box.querySelectorAll('*')].find(e => !e.children.length && words.includes(e.textContent.trim()));
        if (hit) return hit;
      }
    }, 'confirm Unlike');
    await sleep(rand(700, 1600));
    click(confirm);
    await sleep(rand(6000, 10000));
    checkBlocked();
    return count;
  }

  $('stop').onclick = () => { if (running) { running = false; log('stopping'); } };
  $('start').onclick = async () => {
    if (running) return;
    running = true;
    $('start').disabled = true;
    save();
    BATCH = Math.min(100, Math.max(1, parseInt(ui.querySelector('#ls-size').value, 10) || 40));
    const v = parseInt(ui.querySelector('#ls-n').value, 10);
    const n = v === 0 ? Infinity : v > 0 ? v : 1;
    let total = 0;
    try {
      for (let i = 0; i < n; i++) {
        total += await runBatch();
        if (i < n - 1) {
          const num = id => Math.max(0, parseFloat(ui.querySelector(id).value) || 0);
          const lo = num('#ls-min');
          const wait = rand(lo, Math.max(lo, num('#ls-max'))) * +ui.querySelector('#ls-unit').value;
          const secs = Math.round(wait / 1000);
          log('resting', total, Math.floor(secs / 60), secs % 60);
          await sleep(wait);
        }
      }
      log('done', total);
    } catch (e) {
      log('raw', () => `${T[lang][e.message] || e.message}${e.what ? ': ' + e.what : ''} (${tr('removed', total)})`);
    }
    running = false;
    $('start').disabled = false;
  };
})();
