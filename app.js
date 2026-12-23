{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const canSpeak = 'speechSynthesis' in window;
const framed = window.self !== window.top;

const blankFeel = () => ({ signs: [], name: '', level: -1, about: '', needs: [], note: '' });
const fresh = () => ({
  v: 1, view: 'home', me: {}, feel: blankFeel(), log: [], favs: [], mine: [], text: '',
  place: 'a', moment: 'start', find: '', plans: [], plan: '', space: 0, timer: null,
  set: { rate: 0.9, voice: '', size: 1, speak: true }
});
let S = fresh();
let voices = [];
let toastTimer, saveTimer, undo = null;

/* ---------- Saving: IndexedDB on this device, localStorage if that is not available ---------- */
const openDb = () => new Promise((ok, no) => {
  const r = indexedDB.open('plain-words', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
let db = null;
async function load() {
  try {
    db = await openDb();
    return await new Promise((ok, no) => {
      const r = db.transaction('kv').objectStore('kv').get('state');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  } catch { db = null; try { return JSON.parse(localStorage.getItem('plain-words')); } catch { return null; } }
}
function failed() { toast('This could not be saved. The iPad may be out of space.'); }
function saveNow() {
  clearTimeout(saveTimer);
  try {
    if (db) {
      const t = db.transaction('kv', 'readwrite');
      t.objectStore('kv').put(JSON.parse(JSON.stringify(S)), 'state');
      t.onerror = t.onabort = failed;
    } else localStorage.setItem('plain-words', JSON.stringify(S));
  } catch { failed(); }
}
const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 150); };

// Accept only the shapes we expect, so an old or damaged backup cannot break the app.
function clean(d) {
  const f = fresh();
  if (!d || typeof d !== 'object') return f;
  const str = v => typeof v === 'string' ? v : '';
  const arr = v => Array.isArray(v) ? v : [];
  const num = (v, lo, hi, or) => typeof v === 'number' && v >= lo && v <= hi ? v : or;
  const obj = v => v && typeof v === 'object' ? v : {};
  const o = { ...f };
  o.view = VIEWS[d.view] ? d.view : 'home';
  ME.forEach(([k]) => o.me[k] = str(obj(d.me)[k]));
  const fe = obj(d.feel);
  o.feel = { signs: arr(fe.signs).filter(x => typeof x === 'string'), name: str(fe.name), level: num(fe.level, -1, 4, -1), about: str(fe.about), needs: arr(fe.needs).filter(x => NEEDS[x]), note: str(fe.note) };
  o.log = arr(d.log).filter(x => x && typeof x.at === 'number').map(x => ({ id: str(x.id) || uid(), at: x.at, name: str(x.name), level: num(x.level, -1, 4, -1), text: str(x.text), note: str(x.note) }));
  o.favs = arr(d.favs).filter(x => typeof x === 'string');
  o.mine = arr(d.mine).filter(x => x && typeof x.t === 'string').map(x => ({ t: x.t, place: str(x.place), moment: str(x.moment) }));
  o.text = str(d.text); o.find = str(d.find);
  o.place = PLACES.some(p => p[0] === d.place) ? d.place : 'a';
  o.moment = MOMENTS.some(p => p[0] === d.moment) ? d.moment : 'start';
  o.plans = arr(d.plans).filter(x => x && typeof x === 'object').map(p => ({
    id: str(p.id) || uid(), title: str(p.title), when: str(p.when), same: str(p.same), unsure: str(p.unsure), backup: str(p.backup),
    photo: /^data:image\/(jpeg|png|webp);base64,/.test(str(p.photo)) ? p.photo : '',
    steps: arr(p.steps).filter(s => s && typeof s === 'object').map(s => ({ id: str(s.id) || uid(), t: str(s.t), done: !!s.done }))
  }));
  o.plan = str(d.plan);
  o.space = num(d.space, 0, SPACE.length - 1, 0) | 0;
  const t = obj(d.timer);
  o.timer = typeof t.end === 'number' && t.mins > 0 ? { end: t.end, mins: +t.mins } : null;
  const st = obj(d.set);
  o.set = { rate: num(st.rate, 0.5, 1.5, 0.9), voice: str(st.voice), size: num(st.size, 1, 1.4, 1), speak: st.speak !== false };
  return o;
}

/* ---------- Speaking, showing, small messages ---------- */
function speak(t) {
  if (!canSpeak || !t.trim()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.rate = S.set.rate;
  const v = voices.find(v => v.voiceURI === S.set.voice);
  if (v) { u.voice = v; u.lang = v.lang; }
  speechSynthesis.speak(u);
}
function toast(msg, undoFn) {
  undo = undoFn || null;
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-a="undo">Undo</button>' : ''}`;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, undo ? 10000 : 5000);
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); toast('Copied. You can paste it into a message.'); }
  catch { toast('Copying is not allowed here. Use “Show” instead.'); }
}
function show(t, extra = '') {
  if (!t.trim()) return toast('There are no words to show yet.');
  const d = $('#show');
  d.classList.remove('flip');
  d.dataset.text = t;
  d.innerHTML = `<div class="said ${t.length > 110 ? 'long' : ''}"><p>${esc(t)}</p>${extra}</div>
    <div class="row">${speakBtn('show-say')}
    <button data-a="flip">${ic('rotate-cw')}Turn to face them</button>
    <button data-a="close">${ic('x')}Close</button></div>`;
  if (!d.open) d.showModal();
}
const speakBtn = (a, cls = '') => canSpeak && S.set.speak ? `<button class="${cls}" data-a="${a}">${ic('volume-2')}Say it aloud</button>` : '';

/* ---------- Views ---------- */
const NAV = [['home','Home','house'],['feel','Feelings','heart'],['words','Words','message-circle'],['plans','Plans','calendar-check'],['log','History','history'],['me','About me','user'],['set','Settings','settings']];
const chip = (a, v, label, on, icon = '') => `<button class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${!!on}">${icon ? ic(icon) : ''}${esc(label)}</button>`;
const feeling = () => FEELINGS.find(f => f[0] === S.feel.name);
const dayText = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
const timeText = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
const whenText = w => { const d = new Date(w); return w && !isNaN(d) ? `${dayText(d)}, ${timeText(d)}` : ''; };
const nextPlan = () => S.plans.filter(p => p.steps.some(s => !s.done) && (!p.when || new Date(p.when) > Date.now() - 864e5)).sort((a, b) => (a.when || '9').localeCompare(b.when || '9'))[0];

function feelText() {
  const f = feeling(); if (!f) return '';
  const a = S.feel.about.trim(), out = [f[2] + '.'];
  if (S.feel.level >= 0) out.push(LEVEL_SAY[S.feel.level]);
  if (a) out.push(`It’s about this: ${a.replace(/[.\s]+$/, '')}.`);
  S.feel.needs.forEach(i => out.push(NEEDS[i][1]));
  return out.join(' ');
}

const VIEWS = {
  home() {
    const p = nextPlan(), step = p && p.steps.find(s => !s.done);
    return `<div class="home"><h1>${S.me.name ? `Hello, ${esc(S.me.name)}. ` : ''}What would help right now?</h1>
    <div class="doors">
      <button class="door feel" data-a="go" data-v="feel">${ic('heart')}<b>Work out a feeling</b><span>Start with your body or a word</span></button>
      <button class="door words" data-a="go" data-v="words">${ic('message-circle')}<b>Find the words</b><span>For work, friends, family and dating</span></button>
      <button class="door space" data-a="go" data-v="space">${ic('hand')}<b>I need space</b><span>Opens a message you can hold up</span></button>
      <button class="door plans" data-a="go" data-v="plans">${ic('calendar-check')}<b>Get ready for something</b><span>${p ? `${esc(p.title)}: ${esc(step.t)}` : 'New places, appointments and changes'}</span></button>
    </div>
    <div class="more">${NAV.slice(4).map(n => `<button data-a="go" data-v="${n[0]}">${ic(n[2])}${n[1]}</button>`).join('')}</div></div>`;
  },

  feel() {
    const F = S.feel, f = feeling();
    const score = x => x[4].split(' ').filter(s => F.signs.includes(s)).length;
    const near = F.signs.length ? FEELINGS.filter(x => score(x)).sort((a, b) => score(b) - score(a)).slice(0, 4) : [];
    const rest = FEELINGS.filter(x => !near.includes(x));
    const btn = x => chip('feeling', x[0], x[1], F.name === x[0], x[3]);
    const text = feelText();
    return `<div class="page two feelpage"><div>
      <h1>Work out a feeling</h1>
      <p>Skip anything you like. There are no wrong answers.</p>
      <h2>What do you notice in your body?</h2>
      <div class="tiles">${SIGNS.map(s => `<button class="tile" data-a="sign" data-v="${s[0]}" aria-pressed="${F.signs.includes(s[0])}">${ic(s[2])}<span>${s[1]}</span></button>`).join('')}</div>
      <h2>Which word is closest?</h2>
      ${near.length ? `<p>These sometimes go with what you noticed. Only you know if one fits.</p><div class="chips near">${near.map(btn).join('')}</div><p>Or one of these</p>` : ''}
      <div class="chips">${rest.map(btn).join('')}</div>
      <h2>How strong is it?</h2>
      <div class="levels">${LEVELS.map((l, i) => `<button data-a="level" data-v="${i}" aria-pressed="${F.level === i}"><i style="height:${20 + i * 20}%"></i><span>${l}</span></button>`).join('')}</div>
      <h2>What is it about?</h2>
      <div class="chips">${ABOUT.map(a => chip('about', a, a, F.about === a)).join('')}</div>
      <label for="about">Or in your own words</label><input id="about" data-i="feel.about" value="${esc(F.about)}" autocomplete="off">
      <h2>What would help?</h2>
      <div class="chips">${NEEDS.map((n, i) => chip('need', i, n[0], F.needs.includes(i))).join('')}</div>
    </div>
    <aside class="card feelcard"><h2>Your words so far</h2>
      <p class="sentence" id="feeltext" aria-live="polite">${esc(text) || 'Pick a feeling word and your sentence appears here.'}</p>
      <div class="col" id="feelacts" ${f ? '' : 'hidden'}>
        <button class="main" data-a="feel-show">${ic('maximize')}Show it to someone</button>
        ${speakBtn('feel-say')}
        <button data-a="feel-edit">${ic('pencil')}Change the words</button>
        <label for="fnote">Extra note for history</label><textarea id="fnote" data-i="feel.note" rows="2">${esc(F.note)}</textarea>
        <button data-a="feel-save">${ic('save')}Save to history</button>
        <small>Anyone who uses this iPad can read your history.</small>
      </div>
      <button class="quiet" data-a="feel-clear">Start again</button></aside></div>`;
  },

  words() {
    const q = S.find.trim().toLowerCase();
    const all = [...S.mine.map(m => [m.moment, m.place, m.t, 1]), ...PHRASES];
    const list = q ? all.filter(p => p[2].toLowerCase().includes(q))
      : S.moment === 'fav' ? all.filter(p => S.favs.includes(p[2]))
      : all.filter(p => p[0] === S.moment && (S.place === 'a' ? p[1] === 'a' || p[3] : p[1] === S.place || p[1] === 'a')).sort((a, b) => (b[1] === S.place) - (a[1] === S.place));
    return `<div class="page"><h1>Find the words</h1>
      <div class="composer"><label for="text">Tap a phrase below, or type your own. You can change any word.</label>
        <textarea id="text" data-i="text" rows="3" placeholder="Your words">${esc(S.text)}</textarea>
        <div class="row"><button class="main" data-a="text-show">${ic('maximize')}Show</button>${speakBtn('text-say')}
        <button data-a="text-copy">${ic('copy')}Copy</button><button data-a="text-keep">${ic('plus')}Keep this phrase</button><button data-a="text-clear">${ic('x')}Clear</button></div></div>
      <h2>Where are you?</h2><div class="chips">${PLACES.map(p => chip('place', p[0], p[1], S.place === p[0])).join('')}</div>
      <h2>What do you want to do?</h2><div class="chips">${MOMENTS.map(m => chip('moment', m[0], m[1], !q && S.moment === m[0])).join('')}${chip('moment', 'fav', 'My starred', !q && S.moment === 'fav', 'star')}</div>
      <label for="find">Search every phrase</label><input id="find" type="search" data-i="find" value="${esc(S.find)}" autocomplete="off">
      <ul class="phrases" id="phrases">${list.map(p => `<li><button class="say" data-a="use" data-v="${esc(p[2])}">${esc(p[2])}</button>
        ${p[3] ? `<button class="icon" data-a="unkeep" data-v="${esc(p[2])}" aria-label="Delete this phrase">${ic('trash-2')}</button>` : ''}
        <button class="icon star" data-a="fav" data-v="${esc(p[2])}" aria-pressed="${S.favs.includes(p[2])}" aria-label="Star this phrase">${ic('star')}</button></li>`).join('')
        || `<li class="none">${S.moment === 'fav' && !q ? 'Nothing starred yet. Tap the star beside a phrase to keep it here.' : 'No phrases match. You can type your own above and keep it.'}</li>`}</ul>
      <p>These are options, not rules. You don’t have to sound like anyone else.</p></div>`;
  },

  space() {
    const m = SPACE[S.space], helps = (S.me.helps || '').split('\n').filter(x => x.trim()), left = S.timer ? S.timer.end - Date.now() : 0;
    return `<div class="page spacepage"><h1 class="shout">${esc(m[1])}</h1>
      <div class="row">${SPACE.map((s, i) => chip('space', i, s[0], S.space === i)).join('')}</div>
      <div class="row">${speakBtn('space-say')}<button data-a="space-show">${ic('maximize')}Fill the screen</button></div>
      <div class="calm"><section><h2>Take some time</h2>
        ${S.timer ? `<p class="left" id="left">${timerText(left)}</p><div class="bar"><i id="bar" style="width:${barWidth(left)}%"></i></div><div class="row"><button data-a="timer" data-v="0">Stop</button><button data-a="timer-more">5 more minutes</button></div>`
        : `<p>No alarm. The screen will tell you when the time is over.</p><div class="row">${[5, 10, 20, 40].map(n => `<button data-a="timer" data-v="${n}">${n} minutes</button>`).join('')}</div>`}</section>
      <section><h2>What helps me</h2>${helps.length ? `<ul>${helps.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : `<p>When you feel okay, add what helps you. It will be shown here.</p><button data-a="go" data-v="me">Add what helps</button>`}</section></div>
      <div class="row"><button data-a="back-ok">${ic('check')}I’m ready to come back</button><button data-a="unsafe">${ic('shield-alert')}I’m not safe</button><button data-a="go" data-v="home">${ic('house')}Home</button></div></div>`;
  },

  plans() {
    const p = S.plans.find(x => x.id === S.plan);
    if (!p) return `<div class="page"><h1>Get ready for something</h1>
      ${S.plans.length ? `<h2>My plans</h2><ul class="planlist">${S.plans.map(x => `<li><button data-a="plan" data-v="${esc(x.id)}"><b>${esc(x.title) || 'Untitled plan'}</b><span>${esc(whenText(x.when)) || 'No date'}</span><span>${x.steps.filter(s => s.done).length} of ${x.steps.length} steps done</span></button></li>`).join('')}</ul>` : ''}
      <h2>Start a plan</h2><p>Each one comes with steps you can change.</p>
      <div class="tiles big">${TEMPLATES.map((t, i) => `<button class="tile" data-a="new-plan" data-v="${i}">${ic(t[1])}<span>${t[0]}</span></button>`).join('')}<button class="tile" data-a="new-plan" data-v="-1">${ic('plus')}<span>Something else</span></button></div></div>`;
    const next = p.steps.find(s => !s.done);
    const field = (k, l) => `<label for="p-${k}">${l}</label><textarea id="p-${k}" data-i="plan.${k}" rows="2">${esc(p[k])}</textarea>`;
    return `<div class="page"><button class="quiet" data-a="plan" data-v="">All plans</button>
      <div class="next"><h2>${next ? 'Do this next' : 'All done'}</h2><p>${next ? esc(next.t) || 'Write this step below' : 'You finished every step. Take a rest if you need one.'}</p>${next ? `<button class="main" data-a="step" data-v="${esc(next.id)}">${ic('check')}Done</button>` : ''}</div>
      <div class="two"><div><h2>Steps</h2><ol class="steps">${p.steps.map((s, i) => `<li class="${s.done ? 'done' : ''}">
        <button class="icon tick" data-a="step" data-v="${esc(s.id)}" aria-pressed="${s.done}" aria-label="Step ${i + 1} done">${s.done ? ic('check') : ''}</button>
        <textarea id="s-${esc(s.id)}" data-i="step.${esc(s.id)}" rows="2" aria-label="Step ${i + 1}">${esc(s.t)}</textarea>
        <button class="icon" data-a="up" data-v="${esc(s.id)}" aria-label="Move step ${i + 1} up" ${i ? '' : 'disabled'}>${ic('arrow-up')}</button>
        <button class="icon" data-a="down" data-v="${esc(s.id)}" aria-label="Move step ${i + 1} down" ${i < p.steps.length - 1 ? '' : 'disabled'}>${ic('arrow-down')}</button>
        <button class="icon" data-a="del-step" data-v="${esc(s.id)}" aria-label="Delete step ${i + 1}">${ic('trash-2')}</button></li>`).join('')}</ol>
        <button data-a="add-step">${ic('plus')}Add a step</button></div>
      <div><h2>Details</h2>
        <label for="p-title">Name of the plan</label><input id="p-title" data-i="plan.title" value="${esc(p.title)}">
        <label for="p-when">Date and time</label><input id="p-when" type="datetime-local" data-i="plan.when" value="${esc(p.when)}">
        ${p.photo ? `<img class="photo" src="${esc(p.photo)}" alt="Photo for this plan"><button data-a="del-photo">${ic('trash-2')}Remove photo</button>` : `<label class="file" for="photo">${ic('image')}Add a photo of the place or person</label><input id="photo" type="file" accept="image/*">`}
        ${field('same', 'What is staying the same')}${field('unsure', 'What I don’t know yet')}${field('backup', 'If it goes wrong, I can')}
        <button class="quiet" data-a="del-plan">${ic('trash-2')}Delete this plan</button></div></div></div>`;
  },

  log() {
    let day = '';
    return `<div class="page"><h1>History</h1><p class="notice">Anyone who uses this iPad can read this page. Only things you choose to save appear here.</p>
      ${S.log.length ? S.log.map(e => {
        const d = new Date(e.at), h = dayText(d), head = h !== day ? `<h2>${esc(day = h)}</h2>` : '', f = FEELINGS.find(x => x[0] === e.name);
        return `${head}<article class="entry">${ic(f ? f[3] : 'heart')}<div><b>${esc(f ? f[1] : 'Feeling')}${e.level >= 0 ? `, ${LEVELS[e.level].toLowerCase()}` : ''}</b><small>${esc(timeText(d))}</small><p>${esc(e.text)}</p>${e.note ? `<p>Note: ${esc(e.note)}</p>` : ''}</div>
        <button class="icon" data-a="log-show" data-v="${esc(e.id)}" aria-label="Show to someone">${ic('maximize')}</button><button class="icon" data-a="log-del" data-v="${esc(e.id)}" aria-label="Delete">${ic('trash-2')}</button></article>`;
      }).join('') : `<div class="empty">${ic('heart')}<p>Nothing saved yet. When you work out a feeling, you can choose to save it here.</p><button class="main" data-a="go" data-v="feel">Work out a feeling</button></div>`}</div>`;
  },

  me() {
    return `<div class="page"><h1>About me</h1><p>Fill this in on a calm day. You can show it to a new colleague, a doctor or a friend, and “What helps me” appears on the space screen.</p>
      ${ME.map(m => `<label for="me-${m[0]}">${m[1]}</label>${m[0] === 'name' ? `<input id="me-name" data-i="me.name" value="${esc(S.me.name)}" autocomplete="off">` : `<textarea id="me-${m[0]}" data-i="me.${m[0]}" rows="3" placeholder="${esc(m[2])}">${esc(S.me[m[0]])}</textarea>`}`).join('')}
      <button class="main" data-a="me-show">${ic('maximize')}Show this to someone</button></div>`;
  },

  set() {
    return `<div class="page"><h1>Settings</h1>
      <h2>Text size</h2><div class="chips">${[[1, 'Standard'], [1.2, 'Large'], [1.4, 'Very large']].map(x => chip('size', x[0], x[1], S.set.size === x[0])).join('')}</div>
      <h2>Voice</h2>${canSpeak ? `<p>The app only speaks when you press “Say it aloud”.</p>
      <div class="chips">${chip('speakon', 1, 'Show speaking buttons', S.set.speak)}${chip('speakon', '', 'Hide them', !S.set.speak)}</div>
      <label for="voice">Voice</label><select id="voice"><option value="">iPad’s own choice</option>${voices.map(v => `<option value="${esc(v.voiceURI)}" ${v.voiceURI === S.set.voice ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select>
      <label for="rate">Speed</label><input id="rate" type="range" min="0.5" max="1.5" step="0.1" value="${S.set.rate}">
      <button data-a="voice-test">${ic('volume-2')}Try the voice</button>` : '<p>This browser cannot speak aloud. Showing and copying still work.</p>'}
      <h2>Backup</h2><p>Everything is stored only on this iPad. Removing the app or clearing Safari’s data erases it, so keep a copy. A backup includes private history.</p>
      <div class="row">${framed ? '' : `<button data-a="export">${ic('save')}Save a backup file</button>`}<button data-a="export-copy">${ic('copy')}Copy backup as text</button></div>
      <label class="file" for="restore">${ic('history')}Restore from a backup file</label><input id="restore" type="file" accept=".json,application/json,text/plain">
      <label for="paste">Or paste backup text</label><textarea id="paste" rows="2"></textarea><button data-a="restore-paste">Restore pasted backup</button>
      <h2>Erase</h2><button data-a="erase">${ic('trash-2')}Erase everything on this iPad</button></div>`;
  }
};

const barWidth = left => S.timer ? Math.max(0, Math.min(100, left / (S.timer.mins * 600))) : 0;
const timerText = left => left <= 0 ? 'Your time is over. Take more if you need it.' : left <= 60000 ? 'Less than a minute left' : `About ${Math.ceil(left / 60000)} minutes left`;

function render(top) {
  const focus = document.activeElement, key = focus && (focus.id ? '#' + CSS.escape(focus.id) : focus.dataset?.a ? `[data-a="${focus.dataset.a}"][data-v="${CSS.escape(focus.dataset.v || '')}"]` : '');
  document.documentElement.style.fontSize = S.set.size * 100 + '%';
  document.body.className = 'v-' + S.view;
  $('#nav').innerHTML = NAV.map((n, i) => `<button class="${i > 3 ? 'side' : ''}" data-a="go" data-v="${n[0]}" ${S.view === n[0] ? 'aria-current="page"' : ''}>${ic(n[2])}${n[1]}</button>`).join('')
    + `<button class="need" data-a="go" data-v="space" ${S.view === 'space' ? 'aria-current="page"' : ''}>${ic('hand')}I need space</button>`;
  const main = $('#main'), y = main.scrollTop;
  main.innerHTML = VIEWS[S.view]();
  main.scrollTop = top ? 0 : y;
  if (top) main.focus({ preventScroll: true });
  else if (key) try { document.querySelector(key)?.focus({ preventScroll: true }); } catch {}
}
function go(v) { S.view = v; if (v === 'plans') S.plan = ''; save(); render(true); }

/* ---------- Actions ---------- */
const plan = () => S.plans.find(p => p.id === S.plan);
const toggle = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
// Remember the data before a removal so Undo can put it back.
function withUndo(msg, keys, fn) {
  const before = JSON.stringify(Object.fromEntries(keys.map(k => [k, S[k]])));
  fn(); save(); render();
  toast(msg, () => Object.assign(S, JSON.parse(before)));
}
function move(id, by) {
  const s = plan().steps, i = s.findIndex(x => x.id === id), j = i + by;
  if (i >= 0 && s[j]) [s[i], s[j]] = [s[j], s[i]];
}
function restore(text) {
  let d;
  try { d = JSON.parse(text); } catch { return toast('That is not a Plain Words backup.'); }
  if (!d || d.v !== 1 || !Array.isArray(d.log)) return toast('That is not a Plain Words backup.');
  withUndo('Backup restored.', Object.keys(S), () => { S = clean(d); });
}
async function exportFile() {
  const now = new Date(), stamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const file = new File([JSON.stringify(S)], `plain-words-${stamp}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const UNSAFE = 'I’m not safe right now. Please stay with me and help me get help.';
const HELP = `<ul class="help"><li><b>Emergency:</b> <a href="tel:911">911</a> in the US and Canada, <a href="tel:999">999</a> in the UK, <a href="tel:112">112</a> in the EU, <a href="tel:000">000</a> in Australia</li><li><b>Thoughts of suicide or self-harm:</b> call or text <a href="tel:988">988</a> in the US and Canada, call <a href="tel:116123">116 123</a> in the UK and Ireland, call <a href="tel:131114">13 11 14</a> in Australia</li></ul>`;

const ACT = {
  go: v => go(v),
  undo() { const u = undo; undo = null; $('#toast').hidden = true; if (u) { u(); save(); render(); } },
  close: () => $('#show').close(),
  flip: () => $('#show').classList.toggle('flip'),
  'show-say': () => speak($('#show').dataset.text),

  sign(v) { S.feel.signs = toggle(S.feel.signs, v); return 1; },
  feeling(v) { S.feel.name = S.feel.name === v ? '' : v; return 1; },
  level(v) { S.feel.level = S.feel.level === +v ? -1 : +v; return 1; },
  about(v) { S.feel.about = S.feel.about === v ? '' : v; return 1; },
  need(v) { S.feel.needs = toggle(S.feel.needs, +v); return 1; },
  'feel-show': () => show(feelText()),
  'feel-say': () => speak(feelText()),
  'feel-edit'() { const t = feelText(), old = S.text; S.text = t; go('words'); if (old.trim() && old !== t) toast('Your earlier words were replaced.', () => { S.text = old; }); },
  'feel-save'() {
    const before = JSON.stringify([S.log, S.feel]);
    S.log.unshift({ id: uid(), at: Date.now(), name: S.feel.name, level: S.feel.level, text: feelText(), note: S.feel.note.trim() });
    S.feel = blankFeel(); save(); render(true);
    toast('Saved to history.', () => { [S.log, S.feel] = JSON.parse(before); });
  },
  'feel-clear': () => withUndo('Cleared.', ['feel'], () => { S.feel = blankFeel(); }),

  use(v) {
    const old = S.text; S.text = v; save(); render();
    if (old.trim() && !PHRASES.some(p => p[2] === old) && old !== v) toast('Your earlier words were replaced.', () => { S.text = old; });
  },
  place(v) { S.place = v; S.find = ''; return 1; },
  moment(v) { S.moment = v; S.find = ''; return 1; },
  fav(v) { S.favs = toggle(S.favs, v); return 1; },
  'text-show': () => show(S.text), 'text-say': () => speak(S.text), 'text-copy': () => S.text.trim() ? copy(S.text) : toast('There are no words to copy yet.'),
  'text-clear': () => S.text && withUndo('Cleared.', ['text'], () => { S.text = ''; }),
  'text-keep'() {
    const t = S.text.trim(); if (!t) return toast('Type or tap some words first.');
    if (!S.mine.some(m => m.t === t) && !PHRASES.some(p => p[2].trim() === t)) S.mine.unshift({ t, place: S.place, moment: S.moment === 'fav' ? 'start' : S.moment });
    const full = PHRASES.find(p => p[2].trim() === t)?.[2] || t;
    if (!S.favs.includes(full)) S.favs.push(full);
    toast('Kept in “My starred”.'); return 1;
  },
  unkeep: v => withUndo('Phrase deleted.', ['mine', 'favs'], () => { S.mine = S.mine.filter(m => m.t !== v); S.favs = S.favs.filter(x => x !== v); }),

  space(v) { S.space = +v; return 1; },
  'space-show': () => show(SPACE[S.space][1]), 'space-say': () => speak(SPACE[S.space][1]),
  timer(v) { S.timer = +v ? { end: Date.now() + v * 60000, mins: +v } : null; return 1; },
  'timer-more'() { const left = Math.max(0, S.timer.end - Date.now()) + 300000; S.timer = { end: Date.now() + left, mins: Math.max(S.timer.mins, left / 60000) }; return 1; },
  'back-ok'() { S.timer = null; save(); render(); show(BACK); },
  unsafe: () => show(UNSAFE, HELP),

  plan(v) { S.plan = v; save(); render(true); },
  'new-plan'(v) {
    const t = TEMPLATES[v] || ['My plan', '', ['']];
    const p = { id: uid(), title: t[0], when: '', same: '', unsure: '', backup: '', photo: '', steps: t[2].map(x => ({ id: uid(), t: x, done: false })) };
    S.plans.unshift(p); S.plan = p.id; save(); render(true);
  },
  step(v) { const s = plan().steps.find(x => x.id === v); s.done = !s.done; return 1; },
  up(v) { move(v, -1); return 1; }, down(v) { move(v, 1); return 1; },
  'add-step'() { const id = uid(); plan().steps.push({ id, t: '', done: false }); save(); render(); document.getElementById('s-' + id).focus(); },
  'del-step': v => withUndo('Step deleted.', ['plans'], () => { const p = plan(); p.steps = p.steps.filter(s => s.id !== v); }),
  'del-photo': () => withUndo('Photo removed.', ['plans'], () => { plan().photo = ''; }),
  'del-plan': () => withUndo('Plan deleted.', ['plans', 'plan'], () => { S.plans = S.plans.filter(p => p.id !== S.plan); S.plan = ''; }),

  'log-show': v => show(S.log.find(e => e.id === v).text),
  'log-del': v => withUndo('Entry deleted.', ['log'], () => { S.log = S.log.filter(e => e.id !== v); }),
  'me-show'() {
    const rows = ME.slice(1).filter(m => (S.me[m[0]] || '').trim());
    if (!rows.length && !S.me.name) return toast('Fill in at least one box first.');
    show(S.me.name ? `I’m ${S.me.name}.` : 'About me', `<dl>${rows.map(m => `<dt>${m[1]}</dt><dd>${esc(S.me[m[0]])}</dd>`).join('')}</dl>`);
  },
  size(v) { S.set.size = +v; return 1; },
  speakon(v) { S.set.speak = !!v; return 1; },
  'voice-test': () => speak('Hello. This is how I sound.'),
  export: exportFile, 'export-copy': () => copy(JSON.stringify(S)),
  'restore-paste': () => restore($('#paste').value),
  erase: () => withUndo('Everything was erased.', Object.keys(S), () => { S = fresh(); })
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (ACT[b.dataset.a](b.dataset.v) === 1) { save(); render(); }
});
document.addEventListener('input', e => {
  const k = e.target.dataset.i, v = e.target.value; if (!k) return;
  const [a, b] = k.split('.');
  if (a === 'step') plan().steps.find(s => s.id === b).t = v;
  else if (a === 'plan') plan()[b] = v;
  else if (b) S[a][b] = v; else S[a] = v;
  save();
  if (k === 'feel.about') { if (feeling()) $('#feeltext').textContent = feelText(); }
  if (k === 'find') { // refresh results without disturbing the search box
    const t = document.createElement('div'); t.innerHTML = VIEWS.words(); $('#phrases').replaceWith(t.querySelector('#phrases'));
  }
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'voice') { S.set.voice = t.value; save(); }
  if (t.id === 'rate') { S.set.rate = +t.value; save(); }
  if (t.dataset.i?.startsWith('step.')) render();
  if (t.id === 'restore' && t.files[0]) restore(await t.files[0].text());
  if (t.id === 'photo' && t.files[0]) {
    const p = plan(), url = URL.createObjectURL(t.files[0]);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const k = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = img.naturalWidth * k; c.height = img.naturalHeight * k;
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      p.photo = c.toDataURL('image/jpeg', 0.75); save(); render();
    } catch { toast('That photo could not be opened. Try another one.'); }
    URL.revokeObjectURL(url);
  }
});
$('#show').addEventListener('close', () => canSpeak && speechSynthesis.cancel());
addEventListener('pagehide', saveNow);
document.addEventListener('visibilitychange', () => document.hidden && saveNow());
setInterval(() => {
  if (S.view !== 'space' || !S.timer || !$('#left')) return;
  const left = S.timer.end - Date.now(), t = timerText(left);
  if ($('#left').textContent !== t) $('#left').textContent = t;
  $('#bar').style.width = barWidth(left) + '%';
}, 1000);
if (canSpeak) {
  const get = () => { voices = speechSynthesis.getVoices(); };
  get(); speechSynthesis.addEventListener?.('voiceschanged', get);
}
load().then(d => {
  S = clean(d);
  // Always reopen on Home, except when someone was in the middle of taking space.
  if (S.view !== 'space' || !S.timer) S.view = d && framed ? S.view : 'home';
  render();
  navigator.storage?.persist?.().catch(() => {});
});
if (!framed && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
}
