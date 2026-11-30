// Neuron tech demo · main wiring. Everything runs in this browser tab: the camera picture
// never leaves the device. Models and libraries load from public CDNs (see README).

import { t, setLang, getLang, onLang, initialLang, ltPlural } from './js/i18n.js';
import { playClip, speak, stopAll, unlockAudio, setMuted, isMuted, setVoiceLang, onNoVoice } from './js/voice.js';
import { state, loadVision, loadFaceMesh, setFaceActive, attach, start as startVision, pause as pauseVision, setLabeler, grabFrame } from './js/vision.js';
import { loadAge, runGuess, readOutfit, passportText, COLOURS, STYLES, startLiveFace, liveAge, liveExpr, liveGender, liveKid, liveMulti, liveSeen, clearLive, EXPR_EMOJI } from './js/guess.js';
import { startTone, stopTone, toneSupported } from './js/tone.js';
import { ARTISTS, loadArtModel, loadStyle, stylize, contentSize, squareCrop, modelLoaded } from './js/paint.js';
import { MODE, CLASS, US, faceConsent, faceAllowed, setFaceConsent } from './js/mode.js';
import { initPlaces, renderPlaces } from './js/places.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------- mode (events | class), see js/mode.js ----------
document.documentElement.classList.add('mode-' + MODE);
$$('.modes a').forEach(a => { if (a.dataset.mode === MODE) a.setAttribute('aria-current', 'page'); });
if (US) $$('[data-i-us]').forEach(el => { el.dataset.i = el.dataset.iUs; });
if (CLASS) {
  $$('[data-i-class]').forEach(el => { el.dataset.i = el.dataset.iClass; });
  $$('[data-ico-class]').forEach(el => { el.textContent = el.dataset.icoClass; });
}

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

// ---------- top bar: always above sheets; its live height keeps sheets clear of it ----------
const topBar = $('.top');
function syncTopH() { if (topBar) document.documentElement.style.setProperty('--top-h', Math.ceil(topBar.getBoundingClientRect().height) + 'px'); }
syncTopH();
if (topBar && window.ResizeObserver) new ResizeObserver(syncTopH).observe(topBar);
window.addEventListener('resize', syncTopH);

// ---------- language + sound ----------
function syncLangButtons() {
  $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === getLang())));
  setVoiceLang(getLang());
  const m = $('#muteBtn');
  m.textContent = isMuted() ? '🔇' : '🔊';
  m.setAttribute('aria-label', isMuted() ? t('top.unmute') : t('top.mute'));
  m.setAttribute('aria-pressed', String(isMuted()));
}
onLang(() => { $$('.voice-note').forEach(n => { n.hidden = true; }); syncLangButtons(); syncFaceUi(); renderPlaces(); renderModels(); updateFace(); renderCredits(); renderArtists(); renderFacts(); if (lastGuess) renderGuess(lastGuess); if (lastPaintArtist) $('#afterCaption').textContent = artistLabel(lastPaintArtist); if (sayKey) say(sayKey.key, sayKey.vars, true); });
$$('[data-lang]').forEach(b => b.addEventListener('click', () => { stopAll(); setLang(b.dataset.lang); }));
$('#muteBtn').addEventListener('click', () => { setMuted(!isMuted()); syncLangButtons(); });

// iOS: audio and speech must be unlocked inside the first real tap.
const unlockOnce = () => { unlockAudio(); window.removeEventListener('pointerdown', unlockOnce, true); window.removeEventListener('keydown', unlockOnce, true); };
window.addEventListener('pointerdown', unlockOnce, true);
window.addEventListener('keydown', unlockOnce, true);

// ---------- "Neuron says" bubble ----------
let sayKey = null;
function clearSayExtras() { $('#sayExtra').hidden = true; $$('.voice-note').forEach(n => { n.hidden = true; }); }
function say(key, vars, silentRefresh) {
  sayKey = typeof key === 'string' ? { key, vars } : null;
  const text = typeof key === 'string' ? t(key, vars) : key.text;
  $('#sayText').textContent = text;
  if (!silentRefresh) clearSayExtras();
  if (sayKey && sayKey.key === 'fingers.say') showFingerCount();
  $('#say').hidden = false;
  return text;
}
function sayText(text) { sayKey = null; $('#sayText').textContent = text; clearSayExtras(); $('#say').hidden = false; }
// Live finger count on its own line under the "show me your hands" caption.
function showFingerCount() {
  const x = $('#sayExtra');
  x.textContent = t('fingers.count', { n: state.ready.gesture ? state.fingersTotal : '…' });
  x.hidden = false;
}
// No LOCAL voice for this language on this device: the text stays on screen with a small note.
onNoVoice(() => { $$('.voice-note').forEach(n => { n.textContent = t('voice.none'); n.hidden = false; }); });

// ---------- model status ----------
const models = { pose: { s: 'idle' }, gesture: { s: 'idle' }, face: { s: 'idle' }, objects: { s: 'idle' }, age: { s: 'idle' }, art: { s: 'idle' } };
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
    else if (m.s === 'off') li.textContent = t('model.off', { name });
    else if (m.s === 'wait') li.textContent = t('model.wait', { name });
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
    loadVision((k, s, info) => setModel(k, s, info));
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
  // eu + us: face models run only after "I agree"; class never analyses faces.
  if (!CLASS) {
    if (faceAllowed()) startFaceAnalysis();
    else if (faceConsent() === null) openConsent();
    else syncFaceUi();
  }
});

// ---------- face-analysis consent (eu + us) ----------
function syncFaceUi() {
  if (CLASS) return;
  const on = faceAllowed();
  const b = $('#faceConsentBtn');
  b.textContent = `🙂 ${t('consent.toggle')}: ${t(on ? 'consent.on' : 'consent.off')}`;
  b.setAttribute('aria-pressed', String(on));
  if (!on) {
    ['face', 'age'].forEach(k => { if (models[k].s !== 'fail') models[k] = { s: faceConsent() === null ? 'wait' : 'off', info: models[k].info }; });
    renderModels();
  }
}
function startFaceAnalysis() {
  if (!faceAllowed()) return;
  lastFaceSeen = performance.now();
  setFaceActive(true);
  syncFaceUi();
  loadFaceMesh((k, s, info) => setModel(k, s, info && info.again ? models[k].info || info : info));
  loadAge((s, info) => setModel('age', s, info)).then(ok => {
    if (!ok || !faceAllowed()) return;
    if (models.age.s !== 'ready') setModel('age', 'ready', models.age.info || { seconds: 0 });
    startLiveFace();
  });
}
function stopFaceAnalysis() {
  freshVisitor();
  setFaceConsent('no');
  setFaceActive(false);
  clearLive();
  $('#facePanel').hidden = true;
  syncFaceUi();
  updateFace();
}
function openConsent() {
  if (CLASS) return;
  openSheet('#consentSheet');
  $('#consentYes').focus();
}
$('#consentYes').addEventListener('click', () => { freshVisitor(); setFaceConsent('yes'); closeSheet($('#consentSheet')); startFaceAnalysis(); });
$('#consentNo').addEventListener('click', () => { freshVisitor(); setFaceConsent('no'); closeSheet($('#consentSheet')); setFaceActive(false); clearLive(); syncFaceUi(); updateFace(); });
$('#faceConsentBtn').addEventListener('click', () => { if (faceAllowed()) stopFaceAnalysis(); else openConsent(); });

// ---------- one visitor at a time (eu + us) ----------
// Consent belongs to the person in front of the camera now. After 8 s with no face (or, for a
// "no", with nobody in view) it ends: every face reading is cleared, the face models stop, and
// the next person gets the consent sheet. Nothing about the consent is ever stored.
const AWAY_MS = 8000;
let lastFaceSeen = 0, lastPersonSeen = 0;
// A new answer starts both "away" clocks from now.
function freshVisitor() { lastFaceSeen = lastPersonSeen = performance.now(); }
function faceInView() {
  if (state.faces.length) return true;
  if (models.age.s === 'ready') return liveSeen() > performance.now() - 1200;
  if (state.ready.face && state.layers.face) return false;
  return state.people.length > 0;   // face models unavailable: a visible person counts
}
function endVisitor() {
  setFaceConsent(null);
  setFaceActive(false);
  clearLive();
  $('#facePanel').hidden = true;
  if (lastGuess && lastGuess.faceOn) {
    lastGuess = null;
    const gs = $('#guessSheet');
    if (!gs.hidden) closeSheet(gs);
  }
  syncFaceUi();
  updateFace();
  window.__visitorEnds = (window.__visitorEnds || 0) + 1;
}
const anySheetOpen = () => $$('.sheet').some(sh => !sh.hidden);
setInterval(() => {
  if (CLASS || $('#live').hidden) return;
  const now = performance.now();
  if (state.people.length) lastPersonSeen = now;
  const c = faceConsent();
  const modelsBusy = c === 'yes' && (models.age.s === 'loading' || models.face.s === 'loading');
  const inUse = guessing || painting || !$('#paintSheet').hidden;
  if (inUse || modelsBusy || faceInView()) lastFaceSeen = now;
  if (inUse || models.pose.s !== 'ready') lastPersonSeen = now;   // the pose model must see before "nobody" counts
  if (c === 'yes' && now - lastFaceSeen > AWAY_MS) endVisitor();
  else if (c === 'no' && now - lastPersonSeen > AWAY_MS) endVisitor();
  else if (c === null && state.people.length && !anySheetOpen() && !guessing) { lastFaceSeen = now; openConsent(); }
}, 250);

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
  if (sayKey && sayKey.key === 'fingers.say' && !$('#sayExtra').hidden) showFingerCount();
  updateFace();
}, 200);

// ---------- face: age, gender, expression, features ----------
const sexWord = g => (g && g.sure ? t('sex.' + g.key) : t('sex.notSure'));
// Lithuanian adjectives agree with gender: feminine only when the guess is confidently female.
function exprWord(key) {
  const g = liveGender();
  return t((g && g.sure && g.key === 'female' ? 'exprF.' : 'expr.') + key);
}
function setChip(el, text) { el.hidden = !text; if (text) el.textContent = text; }
function featureList(face) {
  const f = face.f, out = [];
  if (f.smile) out.push('feat.smile');
  if (f.blink) out.push('feat.blink');
  if (f.browsUp) out.push('feat.browsUp');
  if (f.mouthOpen) out.push('feat.mouthOpen');
  if (f.turn === 'left') out.push('feat.turnLeft');
  if (f.turn === 'right') out.push('feat.turnRight');
  return out;
}
function updateFace() {
  if (CLASS || $('#live').hidden) return;
  const age = liveAge(), ex = liveExpr(), g = liveGender(), kid = liveKid(), multi = liveMulti();
  setChip($('#chipAge'), age !== null ? `🎂 ~${age}` : '');
  setChip($('#chipSex'), multi ? t('face.multi') : kid ? t('kid.note') : g ? `🚻 ${sexWord(g)}${g.sure ? ' ' + Math.round(g.p * 100) + '%' : ''}` : '');
  setChip($('#chipExpr'), ex ? `${EXPR_EMOJI[ex.key] || '🙂'} ${t('expr.chip', { w: exprWord(ex.key), p: Math.round(ex.p * 100) })}` : '');
  const face = state.layers.face && state.faces[0];
  const feats = face && !kid ? featureList(face) : [];
  const box = $('#chipFeats');
  const want = feats.map(k => t(k)).join('|');
  if (box.dataset.k !== want) {
    box.dataset.k = want;
    box.innerHTML = '';
    feats.forEach(k => { const c = document.createElement('span'); c.className = 'chip'; c.textContent = t(k); box.append(c); });
  }
  if (!$('#facePanel').hidden) renderFacePanel(age, ex, g);
}
function renderFacePanel(age, ex, g) {
  const pts = $('#facePoints'), list = $('#featList');
  if (models.face.s === 'fail') { pts.textContent = t('face.fail'); list.innerHTML = ''; return; }
  if (!state.ready.face) { pts.textContent = t('face.loading'); list.innerHTML = ''; return; }
  const face = state.faces[0];
  if (liveMulti()) { pts.textContent = t('face.multi'); list.innerHTML = ''; return; }
  if (!face) { pts.textContent = t('face.none'); list.innerHTML = ''; return; }
  pts.textContent = t('face.points', { n: face.points, f: state.faces.length });
  const f = face.f, r = face.raw;
  const rows = [
    [t('feat.smile'), f.smile, r.smile], [t('feat.blink'), f.blink, r.blink],
    [t('feat.browsUp'), f.browsUp, r.brows], [t('feat.mouthOpen'), f.mouthOpen, r.jaw],
    [f.turn === 'left' ? t('feat.turnLeft') : f.turn === 'right' ? t('feat.turnRight') : '↔ ' + t('feat.straight'), !!f.turn, null]
  ];
  if (ex) rows.push([`${EXPR_EMOJI[ex.key] || '🙂'} ${t('expr.chip', { w: exprWord(ex.key), p: Math.round(ex.p * 100) })}`, true, null]);
  if (age !== null) rows.push([`🎂 ${t('face.age', { n: age })}`, true, null]);
  if (g) rows.push([`🚻 ${sexWord(g)}${g.sure ? ' ' + Math.round(g.p * 100) + '%' : ''}`, true, null]);
  if (liveKid()) {   // kid guard: only the age and the note
    rows.length = 0;
    if (age !== null) rows.push([`🎂 ${t('face.age', { n: age })}`, true, null]);
    rows.push([t('kid.note'), true, null]);
  }
  list.innerHTML = '';
  rows.forEach(([label, on, v]) => {
    const li = document.createElement('li'); li.className = on ? 'on' : '';
    const a = document.createElement('span'); a.textContent = label;
    li.append(a);
    if (v !== null && v !== undefined) {
      const bar = document.createElement('i'); bar.style.setProperty('--v', Math.round(v * 100) + '%'); li.append(bar);
    }
    list.append(li);
  });
}
$$('[data-panel-close]').forEach(b => b.addEventListener('click', () => { $('#' + b.dataset.panelClose).hidden = true; }));

// ---------- voice tone (opt-in, mic opens only on tap) ----------
const ENERGY = { quiet: 'tone.e.quiet', calm: 'tone.e.calm', energetic: 'tone.e.energetic', very: 'tone.e.very' };
const toneHist = [];
async function openTone() {
  const panel = $('#tonePanel'), msg = $('#toneMsg');
  panel.hidden = false;
  panel.scrollIntoView({ block: 'nearest' });
  if (!toneSupported()) { msg.textContent = t('tone.unsupported'); msg.hidden = false; return; }
  msg.textContent = t('tone.starting'); msg.hidden = false;
  if (CLASS) { say('noise.say'); speak(t('noise.say')); }
  else { say('voiceTone.say'); playClip('voice_tone'); }
  try {
    await startTone(CLASS ? renderNoise : renderTone, { pitch: !CLASS });
    msg.hidden = true;
    $('#toneBtn').classList.add('listening');
  } catch (e) {
    msg.textContent = t('tone.error', { err: e && e.name ? e.name : String(e) });
  }
}
function closeTone() {
  stopTone();
  $('#toneBtn').classList.remove('listening');
  $('#tonePanel').hidden = true;
}
$('#toneStop').addEventListener('click', closeTone);
let lastTone = null;
// Class mode: one loudness bar for the room, green / amber / red. Nothing about a person.
function renderNoise(v) {
  lastTone = v;
  const band = v.db < -45 ? 'green' : v.db < -30 ? 'amber' : 'red';
  window.__lastTone = { db: Math.round(v.db), level: v.level, band, pitch: v.pitch };
  const bar = $('#toneBar');
  bar.style.width = Math.max(3, Math.round(v.level * 100)) + '%';
  bar.dataset.band = band;
  $('#noiseWord').textContent = `${t('noise.' + band)} · ${Math.round(v.db)} dB`;
}
function renderTone(v) {
  lastTone = v;
  window.__lastTone = { db: Math.round(v.db), level: v.level, pitch: v.pitch, energy: v.energy, speaking: v.speaking };
  $('#toneBar').style.width = Math.round(v.level * 100) + '%';
  $('#toneEnergy').textContent = t(ENERGY[v.energy]);
  $('#tonePitch').textContent = v.pitchBand ? `${t('tone.p.' + v.pitchBand)} · ${Math.round(v.pitch)} Hz` : '?';
  $('#toneVar').textContent = v.varBand ? t('tone.v.' + v.varBand) : '?';
  $('#toneDb').textContent = `${Math.round(v.db)}`;
  $('#toneSpeak').textContent = v.speaking ? t('tone.speaking') : t('tone.silent');
  // sparkline of pitch over the last 3 s
  const c = $('#toneSpark'), g = c.getContext('2d');
  const W = c.width, H = c.height;
  g.clearRect(0, 0, W, H);
  g.strokeStyle = 'rgba(128,128,128,.35)'; g.lineWidth = 1;
  [140, 220].forEach(hz => { const y = H - (Math.log2(hz / 70) / Math.log2(400 / 70)) * H; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); });
  const h = v.history, n = h.length;
  g.strokeStyle = '#D90429'; g.lineWidth = 3; g.beginPath();
  let pen = false;
  h.forEach((p, i) => {
    const x = n > 1 ? (i / (n - 1)) * W : 0;
    if (!p) { pen = false; return; }
    const y = H - (Math.log2(Math.max(70, Math.min(400, p)) / 70) / Math.log2(400 / 70)) * H;
    if (pen) g.lineTo(x, y); else g.moveTo(x, y);
    pen = true;
  });
  g.stroke();
}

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
$$('.sheet:not(#consentSheet)').forEach(s => {
  s.addEventListener('click', e => { if (e.target === s) closeSheet(s); });
  $$('[data-close]', s).forEach(b => b.addEventListener('click', () => closeSheet(s)));
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.sheet:not(#consentSheet)').forEach(s => { if (!s.hidden) closeSheet(s); }); });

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
  const ex = liveExpr(), age = liveAge(), g = liveGender();
  if (ex) parts.push(t('see.face', { w: exprWord(ex.key) }));
  if (age !== null) parts.push(t('see.age', { n: age }));
  if (g && g.sure) parts.push(t('see.gender', { g: sexWord(g) }));
  const facts = getFacts();
  if (facts.length) parts.push(t('see.fact', { f: facts[facts.length - 1] }));
  return { text: parts.join(' '), nobody: n === 0 && !objs.length && !ex };
}

// ---------- guess game ----------
let lastGuess = null, guessing = false;
async function doGuess() {
  if (guessing) return;
  guessing = true;
  $$('[data-act="guess"], #guessAgain').forEach(b => b.disabled = true);
  $('#guessSheet').hidden = true;
  if (faceAllowed() && ['idle', 'off', 'wait'].includes(models.age.s)) startFaceAnalysis();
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
  result.faceOn = faceAllowed();
  lastGuess = result;
  renderGuess(result);
  openSheet('#guessSheet');
  if (!result.personFound) { if (models.pose.s !== 'fail') { sayText(t('see.nobody')); await playClip('nobody'); } return; }
  await playClip('guess_done');
  if ($('#guessSheet').hidden) return;
  speak(guessSpeech(result));
}

const L = pair => pair[getLang()] || pair.lt;
const colourName = k => (COLOURS[k] ? COLOURS[k][getLang()] : k);

function guessSpeech(r) {
  if (r.needTorso) return t('guess.needTorso');
  if (CLASS || !r.faceOn) return t('guess.speakClass', { fav: colourName(r.fav), style: L(STYLES[r.style])[0], robot: L(r.robot)[0], animal: L(r.animal)[0] });
  const age = r.age ? t('guess.speakAge', r.age) : t('guess.speakNoAge');
  const gender = r.gender && r.gender.sure ? t('guess.speakGender', { g: t('sex.' + r.gender.key) }) : '';
  return t('guess.speak', { age, gender, fav: colourName(r.fav), style: L(STYLES[r.style])[0], robot: L(r.robot)[0], animal: L(r.animal)[0] });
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
  $$('#guessSheet .voice-note').forEach(n => { n.hidden = true; });
  const note = key => { const n = document.createElement('p'); n.className = 'g-note'; n.textContent = t(key); body.append(n); };
  if (!r.personFound) note(models.pose.s === 'fail' ? 'guess.noPose' : 'guess.nobody');
  else if (r.needTorso) note('guess.needTorso');
  const ul = document.createElement('ul'); ul.className = 'g-list';
  if (CLASS || !r.faceOn) {   // class, or eu/us without face consent: no age, gender or expression
    if (!CLASS) note('guess.faceOff');
    outfitRows(r, ul);
    if (!CLASS) horoRow(r, ul);
    nowRows(r, ul, !CLASS);
    body.append(ul); return;
  }
  if (r.multi) note('guess.multi');
  else {
    // Age is the hero: one big number on top.
    const hero = document.createElement('div'); hero.className = 'age-hero';
    if (r.age) {
      const big = document.createElement('b'); big.textContent = `~${r.age.n}`;
      const range = document.createElement('span'); range.className = 'age-range'; range.textContent = `🎂 ${t('guess.ageRange', r.age)}`;
      const from = document.createElement('small'); from.textContent = t('guess.ageFrom');
      hero.append(big, range, from);
    } else {
      const none = document.createElement('span'); none.className = 'age-range';
      none.textContent = `🎂 ${r.ageModel === 'fail' ? t('guess.ageOff') : t('guess.noFace')}`;
      hero.append(none);
    }
    body.append(hero);
    // Kid guard: under 18, no gender and no expression rows.
    if (r.kid) ul.append(row('🧒', t('kid.label'), t('kid.value')));
    else {
      let gText;
      if (r.gender) gText = r.gender.sure ? t('guess.genderVal', { g: t('sex.' + r.gender.key), p: Math.round(r.gender.p * 100) }) : t('sex.notSure');
      else gText = r.ageModel === 'fail' ? t('guess.ageOff') : t('guess.genderNone');
      ul.append(row('🚻', t('guess.gender'), gText));
      if (r.mood) {
        const g = r.gender;
        const w = t((g && g.sure && g.key === 'female' ? 'exprF.' : 'expr.') + r.mood.key);
        ul.append(row('🎭', t('guess.mood'), withNote(`${EXPR_EMOJI[r.mood.key] || ''} ${t('guess.moodVal', { w, p: Math.round(r.mood.p * 100) })}`, t('notice.ai'))));
      } else {
        ul.append(row('🎭', t('guess.mood'), r.ageModel === 'fail' ? t('guess.ageOff') : t('guess.moodNone')));
      }
    }
  }
  outfitRows(r, ul);
  horoRow(r, ul);
  nowRows(r, ul, true);
  body.append(ul);
}
// Colours, favourite colour, style, 🧳 city, robot and animal: from the CLOTHES only, so they
// are left out entirely when no shoulders are visible.
function outfitRows(r, ul) {
  if (r.needTorso || !r.colours || !r.colours.length) return;
  const sw = document.createElement('div'); sw.className = 'swatches';
  r.colours.forEach(c => {
    const s = document.createElement('span'); s.className = 'sw';
    const i = document.createElement('i'); i.style.background = `rgb(${c.rgb.join(',')})`;
    s.append(i, `${colourName(c.key)} ${Math.round(c.share * 100)}%`);
    sw.append(s);
  });
  ul.append(row('🎨', t('guess.colours'), sw));
  ul.append(row('❤️', t('guess.fav'), withNote(colourName(r.fav), t('guess.favNote'))));
  const st = L(STYLES[r.style]);
  ul.append(row('👕', t('guess.style'), withNote(st[0], st[1])));
  if (r.passport) { const pp = passportText(r.passport, r.passportFamily, getLang()); ul.append(row('🧳', t('passport.label'), withNote(pp[0], pp[1]))); }
  const rb = L(r.robot), an = L(r.animal);
  ul.append(row('🤖', t('guess.robot'), withNote(rb[0], rb[1])));
  ul.append(row('🐾', t('guess.animal'), withNote(an[0], an[1])));
}
function horoRow(r, ul) {
  if (!r.sign) return;
  const horo = document.createElement('span');
  horo.textContent = `${r.sign.e} ${r.sign[getLang()]}`;
  const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = t('guess.horoNote');
  horo.append(tag);
  ul.append(row('🔮', t('guess.horo'), withNote(horo, r.fortune[getLang()])));
}
function nowRows(r, ul, objects) {
  const g = r.gesture ? `${GESTURE_EMOJI[r.gesture] || ''} ${gestureName(r.gesture)}` : t('live.noGesture');
  ul.append(row('👍', t('guess.now'), `${g} · ${t('guess.fingersN', { n: r.fingers })}`));
  if (objects) ul.append(row('📦', t('guess.hold'), r.objects.length ? r.objects.map(objName).join(', ') : t('guess.holdNone')));
}
// 🧳 style passport on its own: one look at the clothes, no countdown, no face models.
function doPassport() {
  if ($('#live').hidden || !state.ready.pose) { sayText(t('passport.noCam')); return; }
  const o = readOutfit();
  if (!o) { sayText(t('passport.noCam')); return; }
  if (o.needTorso) { window.__lastPassport = { needTorso: true }; sayText(t('passport.needTorso')); return; }
  const p = passportText(o.passport, o.passportFamily, getLang());
  window.__lastPassport = { city: o.passport, family: o.passportFamily, colours: o.colours.map(c => c.key), style: o.style, warm: o.warm };
  sayText(t('passport.say', { city: p[0], why: p[1] }));
  speak(`${p[0]}, ${p[1].replace(' = ', ': ')}.`);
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
let memFacts = null;   // fallback when storage is blocked; the ONLY store in class mode
function getFacts() {
  if (CLASS) return memFacts || [];
  if (memFacts) return memFacts;
  try { const v = JSON.parse(localStorage.getItem(FACT_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; }
  catch (e) { return []; }
}
function saveFacts(list) {
  if (CLASS) { memFacts = list; return true; }   // class: memory only, gone on reload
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
  if (CLASS) { sayText(t('learn.savedClass')); return; }   // text only, no clip
  sayText(ok ? t('learn.saved') : t('learn.noStore'));
  if (ok) playClip('learn');
});
$('#forgetBtn').addEventListener('click', () => {
  if (!CLASS) { try { localStorage.removeItem(FACT_KEY); } catch (e) { /* ignore */ } }
  memFacts = null;
  renderFacts();
  sayText(t('learn.forgot'));
});

// ---------- actions ----------
const ACTIONS = {
  intro: () => { say('intro.say'); playClip('intro'); },
  see: async () => {
    const d = describe();
    if (d.nobody) { sayText(t('see.nobody')); await playClip('nobody'); return; }
    sayText(d.text);
    stopAll();
    speak(d.text);
  },
  guess: () => doGuess(),
  paint: () => openPaint(),
  fingers: () => {
    state.layers.hands = true;
    $('[data-layer="hands"]').setAttribute('aria-pressed', 'true');
    say('fingers.say');
    const b = $('#bigFingers'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    playClip('hands');
  },
  learn: () => { renderFacts(); openSheet('#learnSheet'); setTimeout(() => $('#factInput').focus(), 50); },
  people: () => { $('#people').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); },
  face: () => {
    if (!faceAllowed()) { openConsent(); return; }
    state.layers.face = true;
    $('[data-layer="face"]').setAttribute('aria-pressed', 'true');
    say('face.say');
    $('#facePanel').hidden = false;
    updateFace();
    $('#facePanel').scrollIntoView({ block: 'nearest' });
    playClip('face');
  },
  tone: () => { if (!$('#tonePanel').hidden && lastTone) { closeTone(); return; } openTone(); },
  places: () => { openSheet('#placesSheet'); renderPlaces(); },
  passport: () => doPassport(),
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
let rec = null, listening = false, micArmed = 0, micTimer = null;
if (SR && !CLASS) $('#micBtn').hidden = false;   // class mode: no cloud speech at all
const MIC_ARM_MS = 10000;

// Cloud speech (Chrome/Edge -> Google, Safari -> Apple): EVERY listen starts with that notice,
// and only a second, deliberate tap ("OK, listen") within 10 s opens the microphone.
function toggleMic() {
  if (!SR || CLASS) return;
  if (listening) { try { rec.stop(); } catch (e) { /* ignore */ } return; }
  if (!micArmed || performance.now() - micArmed > MIC_ARM_MS) {
    micArmed = performance.now();
    sayText(t('mic.note'));
    $('#micLabel').textContent = t('btn.micGo');
    clearTimeout(micTimer);
    micTimer = setTimeout(() => { if (!listening) { micArmed = 0; $('#micLabel').textContent = t('btn.mic'); } }, MIC_ARM_MS);
    return;
  }
  micArmed = 0; clearTimeout(micTimer);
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
initPlaces();
syncLangButtons();
syncFaceUi();
renderModels();
renderArtists();
renderCredits();
renderFacts();
if (!window.isSecureContext) showStartMsg(t('start.https'));

// Test hook for local QA only (reads state, changes nothing).
window.__neuron = { mode: MODE, consent: () => faceConsent(), state, models, describe: () => describe().text, lastGuess: () => lastGuess, face: () => ({ age: liveAge(), expr: liveExpr(), gender: liveGender(), kid: liveKid(), multi: liveMulti() }), facts: () => getFacts() };
