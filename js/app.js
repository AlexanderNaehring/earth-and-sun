// Interface: state, controls, panel, quiz.
{
  const A = Astro, { mod } = A;
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

  const DAY_SECONDS = 26, YEAR_SECONDS = 40;
  const WHO = { day: ['lena', 'yuki', 'luiza'], seasons: ['lena', 'thabo'] };
  const STATIONS = [[78, 2], [171, 5], [264, 8], [354, 11]];   // day of year, month name

  const state = {
    lang: store.get('lang') || ((navigator.language || 'de').startsWith('de') ? 'de' : 'en'),
    tab: 'day', mode: 'day', utc: 15, day: 171, tilt: A.TILT, lean: true,
    friend: 'lena', playing: !calm, clock: 0,
  };
  const quiz = { i: 0, stars: [], missed: false, solved: false, tried: [], held: 0 };
  // Answer index, or a check on the state; `set` puts the stage into a helpful position first.
  const QUIZ = [
    { mode: 'day', right: 1, set: { utc: 15 } },
    { mode: 'day', who: 'lena', set: { utc: 11 }, check: () => { const h = localHour('lena'); return h >= 19 || h < 5; } },   // on the dark side
    { mode: 'day', who: 'yuki', set: { utc: 14 }, check: () => Math.abs(localHour('yuki') - 12) < 1 },
    { mode: 'seasons', right: 0, set: { day: 171 } },
    { mode: 'seasons', set: { day: 171 }, check: () => A.season(state.day, -1) === 'summer' },
    { mode: 'seasons', right: 1, set: { day: 10 }, secret: true },
  ];

  let t = TEXTS[state.lang] || TEXTS.de;
  const localHour = id => mod(state.utc + FRIENDS[id].zone, 24);
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const clockText = h => { const r = Math.round(h) % 24; return fill(t.clock, { h: r, h12: `${r % 12 || 12} ${r < 12 ? 'am' : 'pm'}` }); };
  const dec = () => A.declination(state.day, state.tilt);
  const seasonOf = id => (state.lean ? A.season(state.day, FRIENDS[id].lat) : 'none');

  let stage = null;
  try { stage = createStage($('space')); } catch (e) { console.warn('3D stage unavailable:', e); }

  // ---------- small drawings ----------
  function drawFace(cv, id, sleep) {
    const key = id + sleep; if (cv.dataset.key === key) return; cv.dataset.key = key;
    cv.width = cv.height = 112; Pictures.face(cv.getContext('2d'), 56, 60, 36, FRIENDS[id], { sleep });
  }
  const faceTag = id => `<canvas data-face="${id}"></canvas>`;
  const CLOCK = `<svg class="clock" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="46" fill="#fff" stroke="#0a2a3c" stroke-width="7"/>${
    Array.from({ length: 12 }, (_, i) => `<path d="M0-38V${i % 3 ? -34 : -29}" stroke="#0a2a3c" stroke-width="4" transform="rotate(${i * 30})"/>`).join('')
  }<path id="hh" d="M0 4V-20" stroke="#0a2a3c" stroke-width="7" stroke-linecap="round"/><path id="mh" d="M0 4V-31" stroke="#ff6b4a" stroke-width="5" stroke-linecap="round"/></svg>`;
  const STAR = '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 17.9l-6.3 3.5L7 14.3 1.8 9.3l7.1-.9z"/>';

  // ---------- reading aloud ----------
  const synth = window.speechSynthesis;
  const voice = () => synth?.getVoices().find(v => v.lang.toLowerCase().startsWith(state.lang));
  function hush() { synth?.cancel(); }
  function speak() {
    if (synth.speaking) return hush();
    const text = state.tab === 'quiz' ? $('panel').querySelector('[data-speak]')?.dataset.speak : $('say').textContent;
    const u = new SpeechSynthesisUtterance(text); u.voice = voice(); u.lang = u.voice?.lang || state.lang; u.rate = .85;
    synth.speak(u);
  }
  const readButton = () => `<button class="read" id="read" ${voice() ? '' : 'hidden'}>${t.readAloud}</button>`;
  synth?.addEventListener?.('voiceschanged', () => { if ($('read')) $('read').hidden = !voice(); });

  // ---------- panel ----------
  function buildPanel() {
    const p = $('panel');
    if (state.tab === 'quiz') return buildQuiz();
    if (state.mode === 'day') {
      p.innerHTML = `
        <div class="head"><h2><span id="phase"></span><br><span id="time"></span></h2>${CLOCK}</div>
        <figure><figcaption id="cap"></figcaption><canvas class="sky" id="sky" style="height:210px"></canvas></figure>
        <p class="say" id="say"></p>${readButton()}
        <p><b>${t.choose}</b></p>
        <div class="friends">${WHO.day.map(id => `<button data-friend="${id}">${faceTag(id)}${FRIENDS[id].name}<small>${t.countries[id]}</small></button>`).join('')}</div>
        <p class="fact">${t.dayFact}</p><p class="scale">${t.scale}</p>`;
    } else {
      p.innerHTML = `
        <h2 id="month"></h2>
        <div class="pair">${WHO.seasons.map(id => `<figure><figcaption>${FRIENDS[id].name}, ${t.countries[id]}<h3 id="season-${id}"></h3></figcaption>
          <canvas class="sky" id="sky-${id}" style="height:190px"></canvas><div class="light"><i></i></div><small id="light-${id}"></small></figure>`).join('')}</div>
        <p class="say" id="say"></p>${readButton()}
        <div class="tilt"><p>${t.tiltAsk}</p><div class="seg"><button data-lean="1">${t.tiltOn}</button><button data-lean="0">${t.tiltOff}</button></div></div>
        <p class="fact">${t.seasonFact}</p><p class="scale">${t.scaleSeasons}</p>`;
    }
    p.scrollTop = 0; $('panel').querySelectorAll('[data-face]').forEach(cv => drawFace(cv, cv.dataset.face, false));
  }

  const set = (id, text) => { const e = $(id); if (e && e.textContent !== text) e.textContent = text; };
  function updatePanel() {
    if (state.tab === 'quiz') return;
    if (state.mode === 'day') {
      const id = state.friend, f = FRIENDS[id], h = localHour(id), ph = A.phase(h);
      set('phase', t.phases[ph]); set('time', clockText(h));
      set('cap', fill(t.whoseSky, { name: f.name })); set('say', fill(t.dayText[ph], { name: f.name }));
      $('hh').setAttribute('transform', `rotate(${h * 30})`); $('mh').setAttribute('transform', `rotate(${h % 1 * 360})`);
      Pictures.sky($('sky'), { friend: f, dec: 0, hour: A.hourAngle(h, 0), season: 'none', house: true });
      $('panel').querySelectorAll('[data-friend]').forEach(b => b.setAttribute('aria-pressed', b.dataset.friend === id));
      $('panel').querySelectorAll('[data-face]').forEach(cv => drawFace(cv, cv.dataset.face, A.phase(localHour(cv.dataset.face)) === 'night'));
    } else {
      set('month', t.months[A.month(state.day)]); set('say', t.seasonText[seasonOf('lena')]);
      for (const id of WHO.seasons) {
        const f = FRIENDS[id], n = A.daylightHours(f.lat, dec());
        set('season-' + id, t.seasons[seasonOf(id)]); set('light-' + id, fill(t.daylight, { n: Math.round(n) }));
        $('light-' + id).previousElementSibling.firstChild.style.width = n / 24 * 100 + '%';
        Pictures.sky($('sky-' + id), { friend: f, dec: dec(), hour: 0, season: seasonOf(id), path: true });
      }
      $('panel').querySelectorAll('[data-lean]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.lean === '1') === state.lean));
    }
  }

  // ---------- quiz ----------
  function startQuestion() {
    const q = QUIZ[quiz.i];
    Object.assign(quiz, { missed: false, solved: false, tried: [], held: 0 });
    Object.assign(state, q.set, { mode: q.mode, playing: false, lean: true, tilt: A.TILT, friend: q.who || 'lena' });
  }
  function buildQuiz() {
    const n = QUIZ.length, p = $('panel'), starRow = `<div class="stars" aria-hidden="true">${QUIZ.map((_, i) => `<svg viewBox="0 0 24 24" class="${quiz.stars[i] ? 'got' : ''}">${STAR}</svg>`).join('')}</div>`;
    const sum = quiz.stars.filter(Boolean).length;
    if (quiz.i >= n) {
      p.innerHTML = `${starRow}<h2>${t.done}</h2><p class="say">${fill(t.stars, { s: sum, n })}</p><button class="main" id="again">${t.again}</button>`;
      return;
    }
    const q = QUIZ[quiz.i], x = t.quiz[quiz.i];
    const reply = quiz.solved ? `<b>${t.right}</b>${x.why}` : quiz.tried.length ? `<b>${t.wrong}</b>${x.hint}` : '';
    p.innerHTML = `${starRow}<p><b>${fill(t.check, { i: quiz.i + 1, n })}</b></p><h2 class="ask">${x.q}</h2>
      ${x.a ? `<div class="answers">${x.a.map((a, i) => { const no = quiz.tried.includes(i), yes = quiz.solved && i === q.right;
        return `<button data-answer="${i}" class="${no ? 'no' : yes ? 'yes' : ''}" ${no || quiz.solved ? 'disabled' : ''}>${a}</button>`; }).join('')}</div>`
        : quiz.solved ? '' : `<p class="say">${t.doIt}</p>`}
      <div role="status">${reply ? `<p class="reply">${reply}</p>` : ''}</div>
      ${quiz.solved ? `<button class="main" id="next">${t.next}</button>` : ''}${readButton()}`;
    p.querySelector('.ask').dataset.speak = reply ? p.querySelector('.reply').innerText.replace('\n', ' ') : [x.q, ...(x.a || [t.doIt])].join(' ');
  }
  function solve() { hush(); quiz.solved = true; quiz.stars[quiz.i] = !quiz.missed; state.playing = false; buildQuiz(); $('next')?.focus({ preventScroll: true }); $('next')?.scrollIntoView({ block: 'nearest' }); refresh(); }
  function answer(i) {
    if (i === QUIZ[quiz.i].right) return solve();
    hush(); quiz.missed = true; quiz.tried.push(i); buildQuiz();
  }
  // "Move the Earth" tasks count once the Earth has rested in the right place for a moment
  function watchTask(dt) {
    const q = QUIZ[quiz.i];
    if (state.tab !== 'quiz' || !q?.check || quiz.solved) return;
    quiz.held = q.check() && !dragging ? quiz.held + dt : 0;
    if (quiz.held > .7) solve();
  }

  // ---------- pins and season labels on the stage ----------
  let pins = {}, stations = [];
  function buildPins() {
    const box = $('pins'); box.innerHTML = '';
    pins = {}; stations = [];
    if (!stage) return;
    if (state.mode === 'seasons') for (const [day, m] of STATIONS) {
      const b = document.createElement('button'); b.className = 'station'; b.textContent = t.months[m];
      b.onclick = () => { state.day = day; state.playing = false; refresh(); }; box.append(b); stations.push({ b, day });
    }
    for (const id of WHO[state.mode]) {
      const d = document.createElement('div'); d.className = id === 'thabo' ? 'pin down' : 'pin'; d.innerHTML = `<i><canvas></canvas></i><b></b>`;
      box.append(d); pins[id] = d;
    }
  }
  function updatePins() {
    if (!stage) return;
    const w = $('space').clientWidth, h = $('space').clientHeight;
    for (const id in pins) {
      const f = FRIENDS[id], d = pins[id], { x, y, seen } = stage.locate(f.lat, f.lon), day = state.mode === 'day';
      d.style.transform = `translate(${x}px,${y}px)`;
      d.classList.toggle('gone', !seen); d.classList.toggle('on', day && id === state.friend);
      d.classList.toggle('left', x > w - 130);
      drawFace(d.querySelector('canvas'), id, day && A.phase(localHour(id)) === 'night');
      const secret = state.tab === 'quiz' && QUIZ[quiz.i]?.secret && !quiz.solved && id === 'thabo';
      const label = day ? clockText(localHour(id)) : secret ? '?' : t.seasons[seasonOf(id)];
      const b = d.lastChild; if (b.textContent !== label) b.textContent = label;
    }
    $('pins').classList.toggle('small', w < 620 || h < 420);
    const r = stage.earthPixels(), narrow = w < 860 && r < 60;   // no room for labels inside the orbit
    for (const { b, day } of stations) {
      const { x, y } = stage.station(day), bw = b.offsetWidth, front = day === 264, back = day === 78;
      const side = front || back || narrow ? 0 : x < w / 2 ? 1 : -1;       // solstice labels sit inside the orbit
      const X = x + side * (r + bw / 2 + 6), Y = back ? y - r - 26 : front ? Math.min(y + r + 20, h - 84) : narrow ? y + 26 : y;
      b.style.visibility = Math.abs(mod(state.day - day + 182, 365) - 182) < 32 ? 'hidden' : '';   // the Earth is there now
      b.style.transform = `translate(${A.clamp(X - bw / 2, 4, w - bw - 4)}px,${Math.max(Y - 22, 30)}px)`;
    }
  }

  // ---------- controls ----------
  function buildControls() {
    const s = $('slider'), day = state.mode === 'day';
    s.max = day ? 24 : 365; s.step = day ? .05 : 1;
    s.setAttribute('aria-label', day ? t.timeSlider : t.yearSlider);
    s.style.setProperty('--track', day
      ? 'linear-gradient(90deg,#12315f 22%,#ff9a56 26%,#6fd0f5 34%,#6fd0f5 66%,#ff9a56 74%,#12315f 79%)'
      : 'linear-gradient(90deg,#dff3fb 14%,#9bd45a 20%,#9bd45a 38%,#3f9e46 45%,#3f9e46 63%,#ef8a2c 70%,#ef8a2c 88%,#dff3fb 95%)');
    $('ticks').innerHTML = day
      ? [0, 6, 12, 18, 24].map(h => `<span style="left:${h / 24 * 100}%">${state.lang === 'de' ? h : ['12 am', '6 am', '12 pm', '6 pm', '12 am'][h / 6]}</span>`).join('')
      : [0, 3, 6, 9].map(m => `<span style="left:${(m + .5) / 12 * 100}%">${t.months[m].slice(0, 3)}</span>`).join('');
    set('hint', day ? t.dragDay : t.dragSeasons);
  }
  function updateControls() {
    const s = $('slider'), day = state.mode === 'day', v = day ? localHour(state.friend) : state.day;
    if (document.activeElement !== s || state.playing || Math.abs(s.value - v) > .06 && !(day && +s.value === 24)) s.value = v;
    s.setAttribute('aria-valuetext', day ? clockText(v) : `${t.months[A.month(state.day)]}`);
    set('play', state.playing ? t.pause : t.play);
  }

  $('slider').addEventListener('input', e => {
    state.playing = false;
    if (state.mode === 'day') state.utc = mod(+e.target.value - FRIENDS[state.friend].zone, 24); else state.day = mod(+e.target.value, 365);
    refresh();
  });
  $('play').onclick = () => { state.playing = !state.playing; refresh(); };

  let dragging = null;
  const spot = e => { const r = $('space').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  $('space').addEventListener('pointerdown', e => {
    if (!stage || dragging) return;
    $('space').setPointerCapture(e.pointerId); const [x, y] = spot(e);
    dragging = { id: e.pointerId, x, from: [x, y], a: stage.angleAt(x, y) }; state.playing = false;
    $('hint').style.visibility = 'hidden'; refresh();
  });
  $('space').addEventListener('pointermove', e => {
    if (dragging?.id !== e.pointerId) return;
    const [x, y] = spot(e);
    if (state.mode === 'day') state.utc = mod(state.utc + (x - dragging.x) / stage.earthPixels() * 57.3 / 15, 24);
    else {
      const a = stage.angleAt(x, y);
      if (a !== null && dragging.a !== null) state.day = mod(state.day + (mod(a - dragging.a + Math.PI, 2 * Math.PI) - Math.PI) / (2 * Math.PI) * 365, 365);
      dragging.a = a;
    }
    dragging.x = x; refresh();
  });
  for (const n of ['pointerup', 'pointercancel']) $('space').addEventListener(n, e => {
    if (dragging?.id !== e.pointerId) return;
    const [x, y] = spot(e), [x0, y0] = dragging.from; dragging = null;
    // A tap on a friend's face visits that friend. The faces let drags through, so the Earth can be grabbed anywhere.
    if (n === 'pointerup' && state.tab === 'day' && Math.hypot(x - x0, y - y0) < 8) for (const id in pins) {
      const f = FRIENDS[id], p = stage.locate(f.lat, f.lon);
      if (p.seen && Math.hypot(x - p.x, y - p.y + 34) < 32) { hush(); state.friend = id; refresh(); }
    }
  });

  $('panel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'read') return speak();
    if (b.dataset.friend) { hush(); state.friend = b.dataset.friend; refresh(); }
    if (b.dataset.lean) { hush(); state.lean = b.dataset.lean === '1'; refresh(); }
    if (b.dataset.answer) answer(+b.dataset.answer);
    if (b.id === 'next') { hush(); quiz.i++; if (quiz.i < QUIZ.length) startQuestion(); rebuild(); }
    if (b.id === 'again') { quiz.i = 0; quiz.stars = []; startQuestion(); rebuild(); }
  });
  $('lang').addEventListener('click', e => {
    const l = e.target.dataset.lang; if (!l) return;
    hush(); state.lang = l; store.set('lang', l); rebuild();
  });

  // ---------- putting it together ----------
  function rebuild() {
    t = TEXTS[state.lang] || TEXTS.de;
    document.documentElement.lang = state.lang; document.title = t.title;
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
    document.querySelectorAll('nav a').forEach(a => { if (a.hash === '#' + state.tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === state.lang));
    $('space').setAttribute('aria-label', t.stage);
    buildControls(); buildPins(); buildPanel(); refresh();
    if (!stage) set('hint', t.noWebgl);
  }
  let dirty = true;
  function refresh() { dirty = true; }

  function route() {
    const tab = ['day', 'seasons', 'quiz'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'day';
    hush(); state.tab = tab; dragging = null; $('hint').style.visibility = '';
    if (tab === 'quiz') { if (quiz.i >= QUIZ.length) { quiz.i = 0; quiz.stars = []; } startQuestion(); }
    else { state.mode = tab; state.playing = !calm; state.friend = 'lena'; }
    rebuild();
  }
  addEventListener('hashchange', route);
  new ResizeObserver(() => { stage?.resize($('space').clientWidth, $('space').clientHeight); refresh(); }).observe($('stage'));
  document.fonts?.ready.then(refresh);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .1); last = now;
    if (state.playing) {
      if (state.mode === 'day') state.utc = mod(state.utc + dt * 24 / DAY_SECONDS, 24); else state.day = mod(state.day + dt * 365 / YEAR_SECONDS, 365);
      dirty = true;
    }
    const goal = state.lean ? A.TILT : 0;
    if (state.tilt !== goal) { const d = goal - state.tilt, s = dt * 30; state.tilt = calm || Math.abs(d) <= s ? goal : state.tilt + Math.sign(d) * s; dirty = true; }
    if (!calm) state.clock += dt;
    watchTask(dt);
    // The sunbeams in the day view keep moving; everything else is only drawn when it changed
    if (stage && (dirty || state.mode === 'day' && !calm)) { stage.draw(state); updatePins(); }
    if (dirty) { dirty = false; updatePanel(); updateControls(); }
    if ($('read') && synth) set('read', synth.speaking ? t.stopReading : t.readAloud);
    requestAnimationFrame(frame);
  }
  route();
  requestAnimationFrame(frame);
}
