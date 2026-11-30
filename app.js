// Neuron tech demo · main wiring. Everything runs in this browser tab: the camera picture
// never leaves the device. Models and libraries load from public CDNs (see README).

import { t, setLang, getLang, onLang, initialLang, ltPlural } from './js/i18n.js';
import { playClip, speak, stopAll, unlockAudio, setMuted, isMuted, setVoiceLang } from './js/voice.js';
import { state, loadVision, attach, start as startVision, pause as pauseVision, setLabeler, grabFrame } from './js/vision.js';
import { loadAge, runGuess, COLOURS, STYLES } from './js/guess.js';
import { ARTISTS, loadArtModel, loadStyle, stylize, contentSize, squareCrop, modelLoaded } from './js/paint.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- COCO object names (MediaPipe EfficientDet-Lite0 labels) ----------
const OBJ_LT = {
  'bicycle': 'dviratis', 'car': 'automobilis', 'motorcycle': 'motociklas', 'bus': 'autobusas', 'truck': 'sunkvežimis',
  'traffic light': 'šviesoforas', 'bench': 'suolas', 'bird': 'paukštis', 'cat': 'katė', 'dog': 'šuo',
  'backpack': 'kuprinė', 'umbrella': 'skėtis', 'handbag': 'rankinė', 'tie': 'kaklaraištis', 'suitcase': 'lagaminas',
  'frisbee': 'frisbis', 'sports ball': 'kamuolys', 'kite': 'aitvaras', 'skateboard': 'riedlentė', 'tennis racket': 'teniso raketė',
  'bottle': 'butelis', 'wine glass': 'taurė', 'cup': 'puodelis', 'fork': 'šakutė', 'knife': 'peilis', 'spoon': 'šaukštas',
  'bowl': 'dubuo', 'banana': 'bananas', 'apple': 'obuolys', 'sandwich': 'sumuštinis', 'orange': 'apelsinas', 'pizza': 'pica',
  'donut': 'spurga', 'cake': 'tortas', 'chair': 'kėdė', 'couch': 'sofa', 'potted plant': 'vazonas', 'bed': 'lova',
  'dining table': 'stalas', 'tv': 'ekranas', 'laptop': 'nešiojamas kompiuteris', 'mouse': 'pelė', 'remote': 'pultelis',
  'keyboard': 'klaviatūra', 'cell phone': 'telefonas', 'microwave': 'mikrobangė', 'oven': 'orkaitė', 'sink': 'kriauklė',
  'refrigerator': 'šaldytuvas', 'book': 'knyga', 'clock': 'laikrodis', 'vase': 'vaza', 'scissors': 'žirklės',
  'teddy bear': 'meškiukas', 'hair drier': 'plaukų džiovintuvas', 'toothbrush': 'dantų šepetėlis', 'person': 'žmogus'
};
const OBJ_EN = { 'tv': 'screen', 'cell phone': 'phone' };
const objName = label => (getLang() === 'lt' ? (OBJ_LT[label] || label) : (OBJ_EN[label] || label));

const GESTURE_EMOJI = { Thumb_Up: '👍', Thumb_Down: '👎', Victory: '✌️', Open_Palm: '✋', Closed_Fist: '✊', Pointing_Up: '☝️', ILoveYou: '🤟' };
const gestureName = g => (g ? t('g.' + g) : t('live.noGesture'));

setLabeler((kind, v) => {
  if (kind === 'obj') return objName(v);
  if (kind === 'person') return t('live.person', { n: v });
  if (kind === 'act') return t('act.' + v);
  return String(v);
});

// ---------- language + sound ----------
function syncLangButtons() {
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  setVoiceLang(getLang());
  const m = $('#muteBtn');
  m.textContent = isMuted() ? '🔇' : '🔊';
  m.setAttribute('aria-label', isMuted() ? t('top.unmute') : t('top.mute'));
  m.setAttribute('aria-pressed', String(isMuted()));
}
onLang(() => { syncLangButtons(); renderModels(); renderCredits(); renderArtists(); renderFacts(); if (lastGuess) renderGuess(lastGuess); if (lastPaintArtist) $('#afterCaption').textContent = artistLabel(lastPaintArtist); if (sayKey) say(sayKey.key, sayKey.vars, true); });
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { stopAll(); setLang(b.dataset.lang); }));
$('#muteBtn').addEventListener('click', () => { setMuted(!isMuted()); syncLangButtons(); });

// iOS: audio and speech must be unlocked inside the first real tap.
const unlockOnce = () => { unlockAudio(); window.removeEventListener('pointerdown', unlockOnce, true); window.removeEventListener('keydown', unlockOnce, true); };
window.addEventListener('pointerdown', unlockOnce, true);
window.addEventListener('keydown', unlockOnce, true);

// ---------- "Neuron says" bubble ----------
let sayKey = null;
function say(key, vars, silentRefresh) {
  sayKey = typeof key === 'string' ? { key, vars } : null;
  const text = typeof key === 'string' ? t(key, vars) : key.text;
  $('#sayText').textContent = text;
  $('#say').hidden = false;
  return text;
}
function sayText(text) { sayKey = null; $('#sayText').textContent = text; $('#say').hidden = false; }

// ---------- model status ----------
const models = { pose: { s: 'idle' }, gesture: { s: 'idle' }, objects: { s: 'idle' }, age: { s: 'idle' }, art: { s: 'idle' } };
function setModel(key, s, info) {
  models[key] = { s, info };
  renderModels();
}
function renderModels() {
  $$('#modelList li').forEach(li => {
    const k = li.dataset.model, m = models[k], name = t('model.' + k);
    li.classList.toggle('fail', m.s === 'fail');
    if (m.s === 'loading') li.textContent = t('model.loading', { name });
    else if (m.s === 'ready') li.textContent = t('model.ready', { name, s: (m.info && m.info.seconds ? m.info.seconds.toFixed(1) : '0') }) + (m.info && m.info.cpu ? ' · ' + t('model.cpu') : '');
    else if (m.s === 'fail') li.textContent = t('model.fail', { name });
    else li.textContent = '';
  });
}

// ---------- camera ----------
const video = $('#video');
const overlay = $('#overlay');
attach(video, overlay);
let stream = null;
let facing = 'user';
let visionStarted = false;

function showStartMsg(text) { const m = $('#startMsg'); m.textContent = text; m.hidden = false; }

async function openCamera(mode) {
  if (stream) stream.getTracks().forEach(tr => tr.stop());
  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: mode }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30, max: 30 } }
  });
  video.srcObject = stream;
  await new Promise(r => { if (video.readyState >= 1) r(); else video.onloadedmetadata = () => r(); });
  try { await video.play(); } catch (e) { /* autoplay muted video is allowed; ignore */ }
  const settings = stream.getVideoTracks()[0].getSettings ? stream.getVideoTracks()[0].getSettings() : {};
  // Mirror the selfie camera (what people expect); keep the back camera as is.
  const isFront = settings.facingMode ? settings.facingMode === 'user' : mode === 'user';
  state.mirror = isFront;
  video.classList.toggle('mirror', isFront);
  fitStage();
}

function fitStage() {
  const w = video.videoWidth || 640, h = video.videoHeight || 480;
  $('#stage').style.setProperty('--ar', (w / h).toFixed(4));
}
video.addEventListener('resize', fitStage);

$('#camBtn').addEventListener('click', async () => {
  if (!window.isSecureContext) { showStartMsg(t('start.https')); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showStartMsg(t('start.nocamApi')); return; }
  const btn = $('#camBtn');
  btn.disabled = true;
  showStartMsg(t('start.starting'));
  // Start the model downloads in the same tap, in parallel with the camera prompt.
  if (!visionStarted) {
    visionStarted = true;
    loadVision((k, s, info) => setModel(k, s, info)).then(() => {
      setTimeout(() => loadAge((s, info) => setModel('age', s, info)), 300);
    });
  }
  try {
    await openCamera(facing);
  } catch (e) {
    btn.disabled = false;
    showStartMsg(t('start.nocam', { err: e && e.name ? e.name : String(e) }));
    return;
  }
  $('#start').hidden = true;
  $('#live').hidden = false;
  $('#startMsg').hidden = true;
  window.scrollTo({ top: 0 });
  startVision();
  updateSwitchButton();
  say('camOn.say');
  playClip('cam_on');
});

async function updateSwitchButton() {
  try {
    const devs = await navigator.mediaDevices.enumerateDevices();
    $('#switchCam').hidden = devs.filter(d => d.kind === 'videoinput').length < 2;
  } catch (e) { /* keep visible */ }
}
$('#switchCam').addEventListener('click', async () => {
  const next = facing === 'user' ? 'environment' : 'user';
  try { await openCamera(next); facing = next; } catch (e) {
    try { await openCamera(facing); } catch (e2) { /* ignore */ }
    sayText(t('start.nocam', { err: e && e.name ? e.name : String(e) }));
  }
});

// layer toggles
$$('[data-layer]').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.layer;
  state.layers[k] = !state.layers[k];
  b.setAttribute('aria-pressed', String(state.layers[k]));
}));

// live chips (cheap DOM updates, 5 per second)
setInterval(() => {
  if ($('#live').hidden) return;
  const n = state.people.length;
  $('#chipPeople').textContent = `👥 ${state.ready.pose ? n : '…'}`;
  $('#chipPeople').title = t('live.people');
  $('#chipFingers').textContent = `✋ ${state.ready.gesture ? state.fingersTotal : '…'}`;
  $('#chipGesture').textContent = state.gesture ? `${GESTURE_EMOJI[state.gesture] || '👋'} ${gestureName(state.gesture)}` : `👋 ${t('live.noGesture')}`;
  $('#chipFps').textContent = `${state.fps} fps`;
  $('#bigFingers').textContent = `✋ ${state.ready.gesture ? state.fingersTotal : '…'}`;
}, 200);

// ---------- sheets ----------
let lastFocus = null;
function openSheet(id) {
  lastFocus = document.activeElement;
  const s = $(id);
  s.hidden = false;
  const c = $('[data-close]', s);
  if (c) c.focus();
}
function closeSheet(s) {
  s.hidden = true;
  if (s.id === 'paintSheet') pauseVision(false);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
$$('.sheet').forEach(s => {
  s.addEventListener('click', e => { if (e.target === s) closeSheet(s); });
  $$('[data-close]', s).forEach(b => b.addEventListener('click', () => closeSheet(s)));
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.sheet').forEach(s => { if (!s.hidden) closeSheet(s); }); });

// ---------- describe ("Ką matai?") ----------
function describe() {
  if (!state.ready.pose && !state.ready.gesture) {
    const failed = models.pose.s === 'fail' && models.gesture.s === 'fail';
    return { text: t(failed ? 'see.failed' : 'see.loading'), nobody: false };
  }
  const parts = [];
  const n = state.people.length;
  if (n === 0) parts.push(t('see.nobody'));
  else {
    const word = getLang() === 'lt' ? ltPlural(n, 'žmogų', 'žmones', 'žmonių') : (n === 1 ? 'person' : 'people');
    parts.push(t('see.people', { n, word }));
    state.people.slice(0, 4).forEach(p => parts.push(t('see.person', { n: p.n, act: t('act.' + p.action) })));
  }
  const objs = [...new Set(state.objects.map(o => objName(o.label)))];
  if (objs.length) parts.push(t('see.objects', { list: objs.join(', ') }));
  if (state.hands.length) parts.push(t('see.fingers', { n: state.fingersTotal }));
  if (state.gesture) parts.push(t('see.gesture', { g: gestureName(state.gesture) }));
  const facts = getFacts();
  if (facts.length) parts.push(t('see.fact', { f: facts[facts.length - 1] }));
  return { text: parts.join(' '), nobody: n === 0 && !objs.length };
}

// ---------- guess game ----------
let lastGuess = null, guessing = false;
async function doGuess() {
  if (guessing) return;
  guessing = true;
  $$('[data-act="guess"], #guessAgain').forEach(b => b.disabled = true);
  $('#guessSheet').hidden = true;
  if (models.age.s === 'idle') loadAge((s, info) => setModel('age', s, info));
  playClip('guess_start');
  const cd = $('#countdown');
  cd.hidden = false;
  let result;
  try {
    result = await runGuess(s => {
      cd.innerHTML = '';
      if (s > 0) {
        cd.append(String(s));
        const sm = document.createElement('small'); sm.textContent = t('guess.countdown'); cd.append(sm);
      }
    });
  } finally {
    cd.hidden = true;
    guessing = false;
    $$('[data-act="guess"], #guessAgain').forEach(b => b.disabled = false);
  }
  lastGuess = result;
  renderGuess(result);
  openSheet('#guessSheet');
  if (!result.personFound) { if (models.pose.s !== 'fail') await playClip('nobody'); return; }
  await playClip('guess_done');
  if ($('#guessSheet').hidden) return;
  speak(guessSpeech(result));
}

const L = pair => pair[getLang()] || pair.lt;
const colourName = k => (COLOURS[k] ? COLOURS[k][getLang()] : k);

function guessSpeech(r) {
  const age = r.age ? t('guess.speakAge', r.age) : t('guess.speakNoAge');
  return t('guess.speak', { age, fav: colourName(r.fav), style: L(STYLES[r.style])[0], robot: L(r.robot)[0], animal: L(r.animal)[0] });
}

function row(ico, key, valueNode) {
  const li = document.createElement('li'); li.className = 'g-row';
  const i = document.createElement('span'); i.className = 'g-ico'; i.textContent = ico; i.setAttribute('aria-hidden', 'true');
  const box = document.createElement('div');
  const k = document.createElement('div'); k.className = 'g-k'; k.textContent = key;
  const v = document.createElement('div'); v.className = 'g-v';
  if (typeof valueNode === 'string') v.textContent = valueNode; else v.append(valueNode);
  box.append(k, v); li.append(i, box);
  return li;
}
function withNote(main, note) {
  const f = document.createDocumentFragment();
  f.append(main);
  if (note) { const s = document.createElement('small'); s.textContent = note; f.append(s); }
  return f;
}

function renderGuess(r) {
  const body = $('#guessBody');
  body.innerHTML = '';
  if (!r.personFound) {
    const n = document.createElement('p'); n.className = 'g-note';
    n.textContent = t(models.pose.s === 'fail' ? 'guess.noPose' : 'guess.nobody'); body.append(n);
  }
  const ul = document.createElement('ul'); ul.className = 'g-list';
  let ageText;
  if (r.age) ageText = t('guess.ageVal', r.age);
  else if (r.ageModel === 'fail') ageText = t('guess.ageOff');
  else ageText = t('guess.noFace');
  ul.append(row('🎂', t('guess.age'), ageText));

  const sw = document.createElement('div'); sw.className = 'swatches';
  r.colours.forEach(c => {
    const s = document.createElement('span'); s.className = 'sw';
    const i = document.createElement('i'); i.style.background = `rgb(${c.rgb.join(',')})`;
    s.append(i, `${colourName(c.key)} ${Math.round(c.share * 100)}%`);
    sw.append(s);
  });
  ul.append(row('🎨', r.frameOnly ? t('guess.coloursFrame') : t('guess.colours'), sw));
  ul.append(row('❤️', t('guess.fav'), withNote(colourName(r.fav), t(r.frameOnly ? 'guess.favNoteFrame' : 'guess.favNote'))));
  const st = L(STYLES[r.style]);
  ul.append(row('👕', t('guess.style'), withNote(st[0], st[1])));
  const rb = L(r.robot), an = L(r.animal);
  ul.append(row('🤖', t('guess.robot'), withNote(rb[0], rb[1])));
  ul.append(row('🐾', t('guess.animal'), withNote(an[0], an[1])));
  const horo = document.createElement('span');
  horo.textContent = `${r.sign.e} ${r.sign[getLang()]}`;
  const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t('guess.horoNote');
  horo.append(tag);
  ul.append(row('🔮', t('guess.horo'), withNote(horo, r.fortune[getLang()])));
  const g = r.gesture ? `${GESTURE_EMOJI[r.gesture] || ''} ${gestureName(r.gesture)}` : t('live.noGesture');
  ul.append(row('👍', t('guess.now'), `${g} · ${t('guess.fingersN', { n: r.fingers })}`));
  ul.append(row('📦', t('guess.hold'), r.objects.length ? r.objects.map(objName).join(', ') : t('guess.holdNone')));
  body.append(ul);
}
$('#guessAgain').addEventListener('click', () => doGuess());

// ---------- painting ----------
const artistLabel = a => `${t('art.' + a.id)} · ${t('work.' + a.id)}`;
let painting = false, lastPaintArtist = null;

function renderArtists() {
  const box = $('#artists');
  box.innerHTML = '';
  ARTISTS.forEach(a => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'artist'; b.dataset.artist = a.id;
    const img = document.createElement('img');
    img.alt = ''; img.loading = 'lazy'; img.crossOrigin = 'anonymous'; img.referrerPolicy = 'no-referrer';
    img.dataset.src = a.src;
    const name = document.createElement('span'); name.textContent = t('art.' + a.id);
    const work = document.createElement('small'); work.textContent = `${t('work.' + a.id)}, ${a.year}`;
    b.append(img, name, work);
    b.addEventListener('click', () => doPaint(a));
    box.append(b);
  });
}
function showPaintThumbs() { $$('#artists img').forEach(img => { if (!img.src) img.src = img.dataset.src; }); }

function paintMsg(text) { const p = $('#paintStatus'); p.textContent = text; p.hidden = !text; }

async function doPaint(artist) {
  if (painting) { paintMsg(t('paint.busy')); return; }
  const frame = grabFrame(720);
  if (!frame) return;
  painting = true;
  lastPaintArtist = artist;
  $$('.artist').forEach(b => b.setAttribute('aria-busy', String(b.dataset.artist === artist.id)));
  $('#paintActions').hidden = true;
  const size = contentSize();
  const content = squareCrop(frame, size);
  const before = $('#beforeCanvas'), after = $('#afterCanvas');
  before.width = before.height = size;
  before.getContext('2d').drawImage(content, 0, 0);
  after.width = after.height = size;
  after.getContext('2d').clearRect(0, 0, size, size);
  $('#afterCaption').textContent = artistLabel(artist);
  $('#paintResult').hidden = false;
  playClip('art_start_' + artist.id);
  pauseVision(true);   // free the GPU for painting
  try {
    if (!modelLoaded()) {
      paintMsg(t('paint.loadModel'));
      setModel('art', 'loading');
      const t0 = performance.now();
      try { await loadArtModel(); } catch (e) {
        console.error('art model failed', e);
        setModel('art', 'fail', e);
        paintMsg(t('paint.fail'));
        return;
      }
      setModel('art', 'ready', { seconds: (performance.now() - t0) / 1000 });
    }
    paintMsg(t('paint.loadStyle'));
    let style;
    try { style = await loadStyle(artist); } catch (e) {
      paintMsg(t('paint.styleFail', { w: t('work.' + artist.id) }));
      return;
    }
    paintMsg(t('paint.painting', { size }));
    const res = await stylize(content, style);
    after.getContext('2d').drawImage(res.canvas, 0, 0, size, size);
    paintMsg(t('paint.done', { s: res.seconds.toFixed(1) }));
    prepareSave(before, res.canvas, artist);
    $('#paintActions').hidden = false;
    window.__lastPaint = { artist: artist.id, seconds: res.seconds, size };
    playClip('art_done');
  } catch (e) {
    console.error('painting failed', e);
    paintMsg(t('paint.fail'));
  } finally {
    painting = false;
    pauseVision(false);
    $$('.artist').forEach(b => b.setAttribute('aria-busy', 'false'));
  }
}

// Saved picture = before and after side by side with a small caption strip.
let saveUrl = null;
function prepareSave(before, after, artist) {
  const s = after.width, pad = Math.round(s * 0.04), strip = Math.round(s * 0.12);
  const c = document.createElement('canvas');
  c.width = s * 2 + pad * 3; c.height = s + pad * 2 + strip;
  const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(before, pad, pad, s, s);
  g.drawImage(after, pad * 2 + s, pad, s, s);
  g.fillStyle = '#0A0A0A';
  g.font = `700 ${Math.round(strip * 0.36)}px "JetBrains Mono", monospace`;
  g.fillText(`NEURON · ${artistLabel(artist)}`.toUpperCase(), pad, s + pad + strip * 0.62);
  g.fillStyle = '#D90429';
  g.beginPath(); g.arc(c.width - pad - strip * 0.2, s + pad + strip * 0.5, strip * 0.16, 0, 7); g.fill();
  const link = $('#saveLink');
  link.download = `neuron-${artist.id}.png`;
  c.toBlob(blob => {
    if (!blob) return;
    if (saveUrl) URL.revokeObjectURL(saveUrl);
    saveUrl = URL.createObjectURL(blob);
    link.href = saveUrl;
  }, 'image/png');
}
$('#saveLink').addEventListener('click', e => { if (!saveUrl) e.preventDefault(); });
$('#paintAgain').addEventListener('click', () => { $('#paintResult').hidden = true; $('#paintActions').hidden = true; paintMsg(''); $('#artists').scrollIntoView({ block: 'nearest' }); });

function openPaint(artistId) {
  openSheet('#paintSheet');
  showPaintThumbs();
  if (artistId) { const a = ARTISTS.find(x => x.id === artistId); if (a) doPaint(a); }
}

// ---------- learn ----------
const FACT_KEY = 'neuron-demo-facts-v1';
let memFacts = null;   // fallback when storage is blocked
function getFacts() {
  if (memFacts) return memFacts;
  try { const v = JSON.parse(localStorage.getItem(FACT_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; }
  catch (e) { return []; }
}
function saveFacts(list) {
  try { localStorage.setItem(FACT_KEY, JSON.stringify(list)); memFacts = null; return true; }
  catch (e) { memFacts = list; return false; }
}
function renderFacts() {
  const list = getFacts();
  const ul = $('#factList');
  ul.innerHTML = '';
  list.forEach(f => { const li = document.createElement('li'); li.textContent = f; ul.append(li); });
  $('#factEmpty').hidden = list.length > 0;
  $('#forgetBtn').hidden = list.length === 0;
}
$('#learnForm').addEventListener('submit', e => {
  e.preventDefault();
  const inp = $('#factInput');
  const f = inp.value.trim().replace(/\s+/g, ' ').slice(0, 140);
  if (!f) { inp.focus(); return; }
  const list = getFacts().concat(f).slice(-20);
  const ok = saveFacts(list);
  inp.value = '';
  renderFacts();
  sayText(ok ? t('learn.saved', { f }) : t('learn.noStore'));
  playClip('learn');
});
$('#forgetBtn').addEventListener('click', () => {
  try { localStorage.removeItem(FACT_KEY); } catch (e) { /* ignore */ }
  memFacts = null;
  renderFacts();
  sayText(t('learn.forgot'));
});

// ---------- actions ----------
const ACTIONS = {
  intro: () => { say('intro.say'); playClip('intro'); },
  see: async () => {
    const d = describe();
    sayText(d.text);
    if (d.nobody) { await playClip('nobody'); return; }
    stopAll();
    speak(d.text);
  },
  guess: () => doGuess(),
  paint: () => openPaint(),
  fingers: () => {
    state.layers.hands = true;
    $('[data-layer="hands"]').setAttribute('aria-pressed', 'true');
    say('fingers.say', { n: state.fingersTotal });
    const b = $('#bigFingers'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    playClip('hands');
  },
  learn: () => { renderFacts(); openSheet('#learnSheet'); setTimeout(() => $('#factInput').focus(), 50); },
  people: () => { $('#people').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  mic: () => toggleMic()
};
$$('[data-act]').forEach(b => b.addEventListener('click', () => ACTIONS[b.dataset.act] && ACTIONS[b.dataset.act]()));

// clip buttons (start screen, people, events)
$$('[data-clip]').forEach(b => b.addEventListener('click', () => {
  const id = b.dataset.clip;
  const key = b.dataset.say || ({ intro: 'intro.say', privacy: 'privacy.say' })[id];
  if (key) {
    if (!$('#live').hidden) say(key);
    else showStartMsg(t(key));
  }
  playClip(id);
}));

// ---------- speech commands (optional; hidden where the API is missing) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, listening = false, micWarned = false;
if (SR) $('#micBtn').hidden = false;
try { micWarned = sessionStorage.getItem('neuron-mic-ok') === '1'; } catch (e) { /* ignore */ }

function toggleMic() {
  if (!SR) return;
  if (!micWarned) {
    // First tap only explains where the audio goes. The second tap starts listening.
    micWarned = true;
    try { sessionStorage.setItem('neuron-mic-ok', '1'); } catch (e) { /* ignore */ }
    sayText(t('mic.note'));
    return;
  }
  if (listening) { try { rec.stop(); } catch (e) { /* ignore */ } return; }
  stopAll();
  rec = new SR();
  rec.lang = getLang() === 'lt' ? 'lt-LT' : 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 3;
  rec.continuous = false;
  rec.onstart = () => { listening = true; $('#micBtn').classList.add('listening'); $('#micLabel').textContent = t('btn.micListening'); };
  rec.onend = () => { listening = false; $('#micBtn').classList.remove('listening'); $('#micLabel').textContent = t('btn.mic'); };
  rec.onerror = e => { sayText(t('mic.error', { err: e.error || 'error' })); };
  rec.onresult = e => {
    const alts = [...e.results[0]].map(a => a.transcript.toLowerCase().trim());
    handleCommand(alts);
  };
  try { rec.start(); } catch (e) { sayText(t('mic.error', { err: e.message || 'start' })); }
}

function handleCommand(alts) {
  const heard = alts[0] || '';
  const any = re => alts.some(a => re.test(a));
  const artistFrom = () => {
    if (any(/mon[eė]|monet/)) return 'monet';
    if (any(/gog|gogh/)) return 'van_gogh';
    if (any(/mikel|michel|angel/)) return 'michelangelo';
    if (any(/[cč]iurlion|churlion/)) return 'ciurlionis';
    if (any(/klimt/)) return 'klimt';
    return 'monet';
  };
  if (any(/nupie[sš]|pie[sš]k|paint|draw/)) { sayText(t('mic.heard', { t: heard })); openPaint(artistFrom()); return; }
  if (any(/atsp[eė]k|guess/)) { sayText(t('mic.heard', { t: heard })); doGuess(); return; }
  if (any(/k[aą] matai|matai|what do you see|see/)) { ACTIONS.see(); return; }
  if (any(/pir[sš]t|finger/)) { ACTIONS.fingers(); return; }
  sayText(t('mic.unknown', { t: heard }));
}

// ---------- footer credits ----------
function renderCredits() {
  const ul = $('#artCredits');
  ul.innerHTML = '';
  const who = { michelangelo: 'Michelangelo', monet: 'Claude Monet', van_gogh: 'Vincent van Gogh', ciurlionis: 'Mikalojus Konstantinas Čiurlionis', klimt: 'Gustav Klimt' };
  ARTISTS.forEach(a => {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = a.page; link.rel = 'noopener'; link.textContent = `${who[a.id]}, ${t('work.' + a.id)} (${a.year})`;
    li.append(link, getLang() === 'lt' ? ' · Wikimedia Commons · viešasis domenas' : ' · Wikimedia Commons · public domain');
    ul.append(li);
  });
}

// ---------- boot ----------
setLang(initialLang());
syncLangButtons();
renderModels();
renderArtists();
renderCredits();
renderFacts();
if (!window.isSecureContext) showStartMsg(t('start.https'));

// Test hook for local QA only (reads state, changes nothing).
window.__neuron = { state, models, describe: () => describe().text, lastGuess: () => lastGuess };
