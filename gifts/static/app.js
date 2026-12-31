{
  const $ = (q, el = document) => el.querySelector(q);
  const stage = $('#stage'), bar = $('#hostbar'), html = (v) => { stage.innerHTML = v; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* приватный режим */ } } };
  const params = new URLSearchParams(location.search);
  const code = params.get('g') || '', hostKey = params.get('host') || '';
  const slot = 'gifts-token-' + (hostKey ? 'host' : code || 'guest');
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let token = store.get(slot), watching = params.has('tv'), S = null, offset = 0, screen = '', lost = 0;

  // ---------- связь ----------
  const call = async (path, opt) => {
    const r = await fetch('api/' + path, { ...opt, signal: AbortSignal.timeout?.(8000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(typeof j.detail === 'string' ? j.detail : 'Что-то пошло не так'), { status: r.status });
    return j;
  };
  const post = (path, body) => call(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const api = window.GIFTS_DEMO || {
    state: () => call('state', { headers: { 'x-code': code, ...(token && { 'x-token': token }) }, cache: 'no-store' }),
    join: (name) => post('join', { name, code, host: hostKey }),
    act: (kind, value) => post('act', { token, kind, value: value ?? null }),
    invites: () => call('invites', { headers: { 'x-host': hostKey } }),
    base: location.origin + location.pathname, hostEntry: !!hostKey,
  };
  let seq = 0, applied = 0;
  const take = async (promise) => {
    const n = ++seq, s = await promise;
    if (n < applied) return; // ответ пришел позже более свежего
    applied = n; offset = s.now - Date.now() / 1000; lost = 0; S = s; render();
  };
  const act = (kind, value) => take(api.act(kind, value)).catch((e) => { toast(e.status ? e.message : 'Нет связи. Нажмите еще раз.'); });
  const poll = async () => {
    try { await take(api.state()); if ($('#toast').dataset.net) toast(''); } catch { if (++lost > 2) { toast('Связь пропала, подключаемся снова', 1); } }
    setTimeout(poll, S?.phase === 'box' ? 350 : 750);
  };
  let toastT;
  const toast = (t, net) => { const el = $('#toast'); el.textContent = t; net ? el.dataset.net = 1 : delete el.dataset.net; clearTimeout(toastT); if (t && !net) toastT = setTimeout(() => { el.textContent = ''; }, 3500); };
  const now = () => Date.now() / 1000 + offset;

  // ---------- звук ----------
  let ac, muted = store.get('gifts-mute') === '1';
  const tone = (f, d, { type = 'sine', g = .2, at = 0, to } = {}) => {
    if (!ac || muted) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + d);
  };
  const tick = () => tone(1500, .04, { type: 'square', g: .05 });
  const bong = (at = 0) => [1, 2.02, 2.76, 5.4].forEach((k, i) => tone(196 * k, 2.4 / (i + 1), { g: .22 / (i + 1), at }));
  const fanfare = () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .32, { type: 'triangle', g: .2, at: i * .13 }));
  const knock = () => tone(170, .12, { type: 'triangle', g: .3, to: 60 });
  const pling = () => tone(880, .3, { type: 'triangle', g: .14, to: 1320 });
  addEventListener('pointerdown', () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); }, true);
  const drawMute = () => { $('#mute').innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l6 5V4L7 9z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="${muted ? 'm16 9 6 6m0-6-6 6' : 'M16 8q4 4 0 8M19 5q6 7 0 14'}"/></svg>`; $('#mute').setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук'); };
  $('#mute').onclick = () => { muted = !muted; store.set('gifts-mute', muted ? '1' : '0'); drawMute(); }; drawMute();

  // ---------- снег и конфетти ----------
  const fx = $('#fx'), cx = fx.getContext('2d'); let W, H, bits = [];
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; fx.width = W * d; fx.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); };
  addEventListener('resize', size); size();
  const flakes = calm ? [] : Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: 1.5 + Math.random() * 2.5, v: .02 + Math.random() * .04 }));
  const burst = (n = 150) => {
    if (calm) return;
    for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 6 + Math.random() * 13; bits.push({ x: W / 2, y: H * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: ['#d6362a', '#ffa02b', '#fff', '#17805a', '#f5bccb'][i % 5], s: 5 + Math.random() * 7, a: Math.random() * 6, w: (Math.random() - .5) * .3, round: i % 4 === 0 }); }
  };

  // ---------- кадры ----------
  let lastMark = 0, lastSec = 0, lastT = 0, flushed = '';
  const frame = (t) => {
    const dt = Math.min(50, t - lastT) / 1000; lastT = t;
    cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff';
    const snowing = S && ['lobby', 'wheel', 'spin', 'box', 'final'].includes(S.phase);
    if (snowing) for (const f of flakes) { f.y = (f.y + f.v * dt) % 1; cx.globalAlpha = .75; cx.beginPath(); cx.arc((f.x + Math.sin(f.y * 9 + f.r) * .02) * W, f.y * H, f.r, 0, 7); cx.fill(); }
    cx.globalAlpha = 1;
    for (const b of bits) { b.x += b.vx * dt * 60; b.y += b.vy * dt * 60; b.vy += .32 * dt * 60; b.vx *= .985; b.a += b.w; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.fillStyle = b.c; if (b.round) { cx.beginPath(); cx.arc(0, 0, b.s / 2, 0, 7); cx.fill(); } else cx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); cx.restore(); }
    bits = bits.filter((b) => b.y < H + 20);
    if (S?.phase === 'spin') spinFrame(); else if (S?.phase === 'answer') timerFrame();
    requestAnimationFrame(frame);
  };
  const spinFrame = () => {
    const r = S.round, dur = S.spinSeconds - 1.8, k = Math.min(1, Math.max(0, (now() - r.t0) / dur)), a = r.from + (r.to - r.from) * (1 - (1 - k) ** 3.4);
    $('#hand')?.setAttribute('transform', `rotate(${a} 200 200)`);
    const mark = Math.floor(a / 30); if (mark !== lastMark) { lastMark = mark; tick(); }
    const title = $('#who');
    if (k === 1 && title && !title.dataset.hit) {
      title.dataset.hit = 1; const g = S.groups[Math.floor((r.to % 360) / (360 / S.groups.length))];
      title.textContent = g.name; $('#sub').textContent = 'Сейчас появится вопрос'; title.style.animation = 'pop .6s'; bong();
    }
  };
  const timerFrame = () => {
    const left = Math.max(0, S.round.deadline - now()), sec = Math.ceil(left), el = $('#sec'); if (!el) return;
    if (sec !== lastSec) { lastSec = sec; el.textContent = sec; if (sec <= 10 && sec > 0) tick(); if (sec === 0) bong(); }
    const p = Math.min(1, left / S.answerSeconds); $('#pie').setAttribute('stroke-dasharray', `${p * 251.300} 252`);
    stage.classList.toggle('late', left < 6 && left > 0);
    if (left <= 0 && flushed !== screen) { flushed = screen; saveDraft(); }
  };

  // ---------- экраны ----------
  const mine = () => S.me && S.round?.group === S.me.group;
  const group = (id) => S.groups.find((g) => g.id === id);
  const hosts = () => { const n = S.players.filter((p) => p.host).map((p) => p.name); return n.length ? n.join(' и ') : 'ведущие'; };
  const minus = (n) => (n < 0 ? '−' + -n : String(n));
  const ranked = () => S.players.filter((p) => !p.host).sort((a, b) => b.score - a.score);
  let flyAt = null, was = null;
  const showScore = () => {
    const el = $('#score'), on = S.me && !S.me.host && S.phase !== 'lobby', n = S.me?.score ?? 0;
    el.hidden = !on; if (!on) { was = null; return; }
    el.textContent = minus(n); el.setAttribute('aria-label', `Ваши очки: ${minus(n)}`);
    if (was !== null && n !== was) {
      const d = n - was, f = document.createElement('div'); f.className = 'fly ' + (d < 0 ? 'neg' : 'pos'); f.textContent = d < 0 ? minus(d) : '+' + d;
      const [x, y] = (d < 0 && flyAt) || [innerWidth / 2, innerHeight * .42]; f.style.left = x + 'px'; f.style.top = y + 'px'; document.body.append(f); setTimeout(() => f.remove(), 1700);
      d < 0 ? tone(330, .3, { type: 'triangle', g: .2, to: 150 }) : pling(); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    was = n; flyAt = null;
  };
  const people = (list) => list.map((p) => `<span class="chip ${p.online ? '' : 'off'}">${esc(p.name)}</span>`).join('');
  let draftT, dirty = false;
  const saveDraft = (done = false) => { clearTimeout(draftT); const t = $('#answer'); if (!t || (!dirty && !done)) return; dirty = false; return act('answer', { text: t.value, done }); };

  const V = {
    join: {
      html: () => `<div class="col" style="margin:auto"><h1>${S.invited ? esc(S.invited) : 'С наступающим'}</h1><p>Борис и Лиза приготовили вам подарки. Чей подарок открывать, решит стрелка часов. Пока коробка закрыта, у остальных есть 30 секунд, чтобы угадать, что в ней.</p>
        <form class="paper" id="join" style="display:grid;gap:12px"><label for="name" style="text-align:left;font-weight:700">Как вас зовут?</label><input id="name" maxlength="24" autocomplete="given-name" required><button class="btn">${api.hostEntry ? 'Войти ведущим' : 'Принять участие'}</button></form>
        <button class="plain" id="watch">Открыть на телевизоре без участия в игре</button></div>${LAND}`,
      mount() {
        $('#join').onsubmit = async (e) => { e.preventDefault(); try { token = (await api.join($('#name').value)).token; store.set(slot, token); await take(api.state()); } catch (x) { toast(x.status ? x.message : 'Нет связи. Нажмите еще раз.'); } };
        $('#watch').onclick = () => { watching = true; render(); };
      },
    },
    lobby: {
      html: () => `<div class="duo two"><div class="col center"><h1>Ждем остальных</h1><p id="wait"></p><div class="chips" id="ppl"></div></div><div>${dialSvg(S.groups, S.angle)}</div></div>${LAND}`,
      update() { $('#ppl').innerHTML = people(S.players); $('#wait').textContent = S.players.length ? 'Уже подключились:' : 'Пока никто не подключился. Откройте ссылку из приглашения.'; },
    },
    wheel: {
      html: () => { const w = S.spinner ? group(S.spinner).name : hosts(); const extra = S.bonus, last = !extra && S.groups.filter((g) => !g.done).length === 1; return `<div class="col center" style="margin:auto"><h1>${extra ? esc(extra.heading) : last ? 'Остался последний подарок' : S.spinner ? 'Выбираем следующий подарок' : 'Выбираем первый подарок'}</h1>${dialSvg(S.groups, S.angle)}<p>${S.canSpin ? 'Ваша очередь крутить стрелку' : `Стрелку ${/ и |ы$|ие$/.test(w) ? 'крутят' : 'крутит'} ${esc(w)}`}</p>${S.canSpin ? '<button class="btn" id="spin">Крутить стрелку</button>' : ''}${S.spinner && !extra ? `<div class="chips">${ranked().slice(0, 3).map((p) => `<span class="chip">${esc(p.name)} <b>${minus(p.score)}</b></span>`).join('')}</div>` : ''}</div>`; },
      mount() { if (S.canSpin) $('#spin').onclick = (e) => { e.target.disabled = true; act('spin').finally(() => { e.target.disabled = false; }); }; },
    },
    spin: { html: () => `<div class="col center" style="margin:auto"><h1 id="who">Стрелка выбирает</h1>${dialSvg(S.groups, S.round.from)}<p id="sub">Стрелку крутит ${esc(S.round.by)}</p></div>` },
    answer: {
      html: () => {
        const g = group(S.round.group), can = S.me?.plays;
        return `<div class="ask col"><div class="timer"><svg viewBox="0 0 100 100" role="timer"><circle cx="50" cy="50" r="48" fill="#fff"/><circle id="pie" cx="50" cy="50" r="40" fill="none" stroke="#d6362a" stroke-width="10" stroke-dasharray="252 252" transform="rotate(-90 50 50)"/><text id="sec" x="50" y="64"></text></svg><h2>Подарок ${esc(g.dative)}</h2></div><p class="q">${esc(S.round.question)}</p>
          ${can && !mine() ? '<div class="hints" id="hints"></div>' : ''}
          ${can ? `<form id="af" style="display:grid;gap:12px"><textarea id="answer" maxlength="140" aria-label="Ваш ответ" placeholder="${mine() ? 'Например, гантели' : 'Ваша версия'}">${esc(S.round.my?.text || '')}</textarea><button class="btn" id="ready">Готово</button></form>` : ''}<p id="cnt" style="font-size:16px"></p></div>`;
      },
      mount() {
        lastSec = -1; dirty = false; const f = $('#af'); if (!f) return;
        $('#answer').oninput = () => { dirty = true; $('#ready').disabled = false; $('#ready').textContent = 'Готово'; clearTimeout(draftT); draftT = setTimeout(saveDraft, 450); };
        f.onsubmit = (e) => { e.preventDefault(); if (!$('#answer').value.trim()) return toast('Сначала напишите ответ'); $('#answer').blur(); saveDraft(true)?.then(pling); };
        // Фокус остается в поле: иначе экран разожмется, кнопка уедет из-под пальца и нажатие пропадет
        const keep = (e) => { if (document.activeElement?.id === 'answer') e.preventDefault(); };
        $('#ready').onmousedown = keep;
        const h = $('#hints'); if (!h) return;
        h.onmousedown = keep;
        h.onclick = (e) => {
          const b = e.target.closest('button'); if (!b || b.classList.contains('open')) return;
          const n = +b.dataset.n, open = S.round.clues.length;
          if (n > open + 1) return toast(`Сначала откройте подсказку ${open + 1}`);
          const r = b.getBoundingClientRect(); flyAt = [r.left + r.width / 2, r.top]; toast(''); act('hint', n);
        };
      },
      update() {
        const r = S.round, box = $('#hints');
        if (box && box.dataset.n !== String(r.clues.length)) {
          const open = r.clues.length; box.dataset.n = open;
          box.innerHTML = Array.from({ length: r.clueTotal }, (_, i) => `<button type="button" data-n="${i + 1}" class="${i < open ? 'open' : i > open ? 'lock' : ''}">Подсказка ${i + 1}${i === open && !S.bonus ? `<i>${minus(S.points.hint)}</i>` : ''}</button>`).join('') + (open ? `<div class="clue">${r.clues.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : '');
        }
        const b = $('#ready'); if (b && r.my?.done && !dirty) { b.textContent = 'Ответ принят, его можно изменить'; b.disabled = true; }
        const on = S.players.filter((p) => p.plays && p.online); $('#cnt').textContent = `Ответили ${on.filter((p) => r.ready.includes(p.id)).length} из ${on.length}`;
      },
    },
    read: {
      html: () => { const n = S.round.answers.length; return `<div class="col center"><h1>${n ? 'Чей ответ самый смешной?' : 'Ответов нет'}</h1><p id="vt">${n ? (S.me ? 'Отдайте голос одному ответу' : 'Голосуйте на телефонах') : 'За 30 секунд никто ничего не написал'}</p></div><div class="answers ${n > 3 ? 'many' : ''}" id="list">${S.round.answers.map((a, i) => `<button class="ans paper in" style="animation-delay:${i * .5}s" data-id="${esc(a.id)}">${esc(a.text)}${S.me ? '<span class="vote">Голосовать</span>' : ''}</button>`).join('')}</div>`; },
      mount() { $('#list').onclick = (e) => { const b = e.target.closest('.ans'); if (!b || !S.me) return; if (b.dataset.mine) return toast('За свой ответ голосовать нельзя'); pling(); act('vote', b.dataset.id); }; },
      update() { if (S.me?.host && S.round.answers.length) $('#vt').textContent = `Прочитайте ответы вслух. Проголосовали ${S.round.voted} из ${S.players.filter((p) => p.online).length}`; for (const a of S.round.answers) { const b = $(`[data-id="${a.id}"]`); if (!b) continue; if (a.mine) b.dataset.mine = 1; const on = S.round.vote === a.id; b.classList.toggle('on', on); const v = $('.vote', b); if (v) { v.textContent = a.mine ? 'Это ваш ответ' : on ? 'Ваш голос ✓' : 'Голосовать'; v.classList.toggle('own', a.mine); } } },
    },
    box: {
      html: () => `<div class="col center" style="margin:auto"><h1>${!S.bonus || S.me?.star ? 'Стучите по коробке' : `Коробку открывает ${esc(S.bonus.name)}`}</h1>${S.round.funny.length ? `<p class="funny">Самый смешной ответ: ${S.round.funny.map((f) => `«${esc(f.text)}», ${esc(f.author)}`).join('; ')}${S.bonus ? '' : ` <b>+${S.round.funny[0].laughs * S.points.vote}</b>`}</p>` : `<p>Внутри подарок ${esc(group(S.round.group).dative)}</p>`}<button id="box" aria-label="Постучать по коробке">${BOX}</button><div class="bar"><i id="prog"></i></div></div>`,
      mount() {
        let pend = 0, timer, extra = 0; const b = $('#box');
        b.onpointerdown = () => {
          if (!S.me || (S.bonus && !S.me.star && S.players.some((p) => p.plays && p.host && p.online))) return; knock(); navigator.vibrate?.(15); pend++; extra++; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); V.box.lift(extra);
          timer ??= setTimeout(() => { const n = pend; pend = 0; timer = null; if (S.phase === 'box') act('tap', n).then(() => { extra = pend; }); }, 280);
        };
        b.onkeydown = (e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) b.onpointerdown(); };
      },
      lift(extra = 0) { const p = Math.min(1, (S.round.taps + extra) / S.round.need); $('#prog').style.width = p * 100 + '%'; $('#lid').setAttribute('transform', `translate(0 ${-p * 34}) rotate(${-p * 9} 30 130)`); $('#glow').setAttribute('opacity', p * .8); },
      update() { V.box.lift(); },
    },
    reveal: {
      html: () => { const g = group(S.round.group), f = S.round.gift; return `<div class="duo two"><div class="col center"><p style="font-size:1.15em">Подарок ${esc(g.dative)}</p><h1>${esc(f.title)}</h1>${sceneSvg(f.scene)}<p style="font-size:1.1em">${esc(f.note)}</p>${f.twist ? `<div class="twist paper">${ICONS[f.icon] || ICONS.home}<b>${esc(f.twist)}</b></div>` : ''}</div><div class="col"><h2 id="wh" style="text-align:left"></h2><div class="answers" id="list" style="text-align:left"></div></div></div>`; },
      mount() { burst(); fanfare(); setTimeout(() => S.phase === 'reveal' && burst(80), 1100); if (S.round.gift.twist) setTimeout(() => { if (S.phase === 'reveal' && $('.twist')) { burst(90); bong(); } }, 5100); $('#list').onclick = (e) => { const b = e.target.closest('.ans'); if (b && S.me?.host && !S.bonus) act('star', b.dataset.id); }; },
      update() {
        const a = [...S.round.answers].sort((x, y) => y.laughs - x.laughs), top = a[0]?.laughs || 0; $('#wh').textContent = a.length ? 'Ваши версии' : '';
        const h = a.map((x) => `<${S.me?.host ? 'button' : 'div'} class="ans paper ${top && x.laughs === top ? 'top' : ''}" data-id="${esc(x.id)}">${esc(x.text)}<small>${esc(x.author)}${x.recipient ? ' боится это получить' : ''}</small>${!S.bonus && (x.laughs || x.star) ? `<span class="pin">${[x.laughs && `+${x.laughs * S.points.vote} за смех`, x.star && `+${S.points.right} за правильный ответ`].filter(Boolean).join(', ')}</span>` : ''}</${S.me?.host ? 'button' : 'div'}>`).join('') + (S.me?.host && !S.bonus && a.length ? '<p style="font-size:16px">Нажмите на правильные ответы, авторы получат очки.</p>' : '');
        if ($('#list').dataset.h !== h) { $('#list').dataset.h = h; $('#list').innerHTML = h; }
      },
    },
    final: {
      html: () => {
        const w = S.winners, t = ranked(), top = Math.max(1, ...t.map((p) => p.score));
        return `<h1>${w.length ? esc(w.join(' и ')) : 'С Новым годом'}</h1>${w.length ? `${CUP}<p style="font-size:1.15em">${w.length > 1 ? 'Первое место на двоих' : 'Первое место'}. ${esc(S.prize)}</p>`.replace('на двоих', w.length > 2 ? 'поделили' : 'на двоих') : ''}
          <div class="table paper">${t.map((p) => `<div><span>${esc(p.name)}</span><i><u style="width:${Math.max(0, p.score) / top * 100}%"></u></i><b>${minus(p.score)}</b></div>`).join('')}</div>
          <h2 style="margin-top:12px">Подарки</h2><div class="fin still">${S.groups.map((g) => `<div class="paper"><svg viewBox="0 0 320 320">${BOX.replace(/^<svg[^>]*>|<\/svg>$|id="\w+"/g, '')}</svg><div style="text-align:left"><b>${esc(g.title)}</b>${esc(g.name)}</div></div>`).join('')}</div><p>С Новым годом! Обнимаем вас, ${esc(hosts())}</p>${LAND}`;
      },
      mount() { burst(220); fanfare(); bong(.8); bong(1.9); },
    },
  };

  // ---------- пульт ведущего ----------
  const BAR = {
    lobby: [['start', 'Начать игру'], ['invites', 'Приглашения', 1]], answer: [['read', 'Закончить раньше'], ['more', '+15 секунд', 1]],
    read: [['box', 'Голосование закончено']], box: [['open', 'Открыть сразу', 1]], reveal: [['next', 'Дальше']], final: [['reset', 'Сыграть заново', 1]],
  };
  const drawBar = () => {
    const list = !S.me?.host || S.me.star ? [] : S.canBonus ? [['bonus', 'Дальше']] : (BAR[S.phase] || []).filter(([k]) => k !== 'reset' || S.canReset !== false), h = list.map(([k, t, alt]) => `<button class="btn ${alt ? 'alt' : ''}" data-k="${k}">${t}</button>`).join('');
    if (bar.dataset.h !== h) { bar.dataset.h = h; bar.innerHTML = h; }
  };
  let sure = 0;
  bar.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
    if (k === 'invites') return showInvites();
    if (k === 'reset' && Date.now() - sure > 4000) { sure = Date.now(); return toast('Ответы и очки сотрутся. Нажмите еще раз, чтобы начать заново.'); }
    const all = S.players.filter((p) => p.online).length;
    if (k === 'box' && S.round.answers.length && S.round.voted < all && Date.now() - sure > 4000) { sure = Date.now(); return toast(`Проголосовали ${S.round.voted} из ${all}. Нажмите еще раз, если не ждем остальных.`); }
    act(k);
  };

  const render = () => {
    if (S.me === null && token && !window.GIFTS_DEMO) { token = null; store.set(slot, null); }
    const phase = S.me || watching ? S.phase : 'join';
    const key = [phase, S.game, S.groups.length, !!S.bonus, S.round?.t0, S.me?.id, phase === 'wheel' && S.canSpin, phase === 'join' && S.invited].join();
    if (key !== screen) { screen = key; stage.className = 'center'; html(V[phase].html()); V[phase].mount?.(); scrollTo(0, 0); }
    V[phase].update?.(); drawBar(); showScore();
  };

  // ---------- открытки с QR ----------
  const card = (g) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'), url = `${api.base}?g=${encodeURIComponent(g.code)}`; c.width = 900; c.height = 1200;
    const fill = (col, d) => { x.fillStyle = col; x.fill(new Path2D(d)); };
    x.fillStyle = '#2a6fc4'; x.fillRect(0, 0, 900, 1200);
    x.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { x.beginPath(); x.arc((i * 197) % 900, (i * 331) % 980, 3 + (i % 4) * 1.6, 0, 7); x.fill(); }
    fill('#dcebfb', 'M0 1010Q220 900 480 990T900 960V1200H0z');
    for (const [px, py, k] of [[90, 1040, 1.5], [800, 1050, 1.7], [700, 1030, 1]]) { x.save(); x.translate(px, py); x.scale(k, k); fill('#17805a', 'M0-100 30-58H16l26 28H-42l26-28h-14zM-50-10h100L22-38h-44z'); fill('#fff', 'M0-100 14-80Q5-74 0-80-6-73-14-80z'); x.restore(); }
    fill('#fff', 'M0 1080Q240 1010 470 1070T900 1050V1200H0z');
    x.fillStyle = '#fff'; x.textAlign = 'center'; const fit = (t, y, s) => { do x.font = `${s}px Yeseva, Georgia, serif`; while (x.measureText(t).width > 800 && (s -= 2) > 20); x.fillText(t, 450, y); };
    fit(g.name, 140, 92); fit('Подарок от Бориса и Лизы', 232, 60);
    x.fillStyle = '#d6362a'; x.beginPath(); x.roundRect(204, 300, 492, 580, 36); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(226, 322, 448, 448, 20); x.fill();
    const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), m = Math.floor(400 / n), o = 226 + (448 - m * n) / 2, p = 322 + (448 - m * n) / 2;
    x.fillStyle = '#12284d'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(o + k * m, p + r * m, m, m);
    x.fillStyle = '#fff'; x.font = '700 38px Golos, sans-serif'; x.fillText('Наведите камеру', 450, 838);
    x.fillStyle = '#12284d'; x.font = '34px Golos, sans-serif'; x.fillText('По этому коду откроется игра', 450, 1160);
    return { c, url };
  };
  const showInvites = async () => {
    const d = $('#invites');
    try {
      const list = await api.invites(); await Promise.all(['40px Yeseva', '40px Golos', '700 40px Golos'].map((f) => document.fonts.load(f, 'Жж')));
      d.innerHTML = `<h2>Приглашения</h2><p style="margin-top:8px">Вместе с картинкой отправляйте ссылку: QR-код на экране своего же телефона камерой не считать.${api.demo ? ' В демо QR ведет на пример адреса.' : ''}</p><div class="cards"></div><button class="btn" id="cl">Закрыть</button>`;
      for (const g of list) {
        const { c, url } = card(g), el = document.createElement('div'); el.append(c);
        const mk = (t, f) => { const b = document.createElement('button'); b.className = 'btn alt'; b.textContent = t; b.onclick = () => f(b); el.append(b); };
        if (!api.demo) mk('Скачать картинку', () => { const a = document.createElement('a'); a.download = `Приглашение ${g.name}.png`; a.href = c.toDataURL(); a.click(); });
        mk('Скопировать ссылку', async (b) => { try { await navigator.clipboard.writeText(url); b.textContent = 'Скопировано'; } catch { const i = document.createElement('input'); i.value = url; i.readOnly = true; b.replaceWith(i); i.select(); } });
        $('.cards', d).append(el);
      }
      $('#cl', d).onclick = () => d.close(); d.showModal();
    } catch (e) { toast(e.message); }
  };

  requestAnimationFrame(frame); poll();
}
