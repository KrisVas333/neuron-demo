// Voice: fixed lines are recorded MP3s (audio/{lt|en}/{id}.mp3), played through ONE shared
// Audio element. Dynamic lines use the device's own speechSynthesis voice, and only when it
// has a voice for the current language (never Lithuanian text read by an English voice).

export const CLIP_IDS = ['intro', 'cam_on', 'hands', 'guess_start', 'guess_done', 'nobody',
  'art_start_michelangelo', 'art_start_monet', 'art_start_van_gogh', 'art_start_ciurlionis',
  'art_start_klimt', 'art_done', 'learn', 'privacy', 'events', 'p_kris', 'p_dziugas', 'p_aurimas'];

const audio = new Audio();
audio.preload = 'auto';
audio.setAttribute('playsinline', '');

let muted = false;
let lang = 'lt';
let pending = null;          // resolver of the clip that is playing now
let unlocked = false;
let voices = [];

export function setVoiceLang(l) { lang = l; }
export function isMuted() { return muted; }

export function setMuted(m) {
  muted = m;
  if (m) stopAll();
}

function loadVoices() {
  try { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { voices = []; }
}
if ('speechSynthesis' in window) {
  loadVoices();
  try { speechSynthesis.addEventListener('voiceschanged', loadVoices); } catch (e) { /* old Safari */ }
}

// A 0.1 s silent WAV built in memory: used once to unlock audio on iOS in the first tap.
function silentWavUrl() {
  const rate = 8000, n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVE'); w(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  w(36, 'data'); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

export function unlockAudio() {
  if (unlocked) return;
  unlocked = true;
  try {
    audio.src = silentWavUrl();
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  } catch (e) { /* ignore */ }
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  } catch (e) { /* ignore */ }
}

export function stopAll() {
  try { audio.pause(); } catch (e) { /* ignore */ }
  if (pending) { const r = pending; pending = null; r(false); }
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) { /* ignore */ }
}

// Plays audio/{lang}/{id}.mp3. Resolves true when it ended, false when it was skipped,
// stopped, muted or missing. Never rejects, so callers can simply await it.
export function playClip(id) {
  stopAll();
  if (muted) return Promise.resolve(false);
  return new Promise(resolve => {
    let done = false;
    const onEnd = () => finish(true);
    const onErr = () => finish(false);
    const finish = ok => {
      if (done) return;
      done = true;
      // Only clear our own handlers: a newer clip may already own the element.
      if (audio.onended === onEnd) audio.onended = null;
      if (audio.onerror === onErr) audio.onerror = null;
      clearTimeout(timer);
      if (pending === resolver) pending = null;
      resolve(ok);
    };
    const resolver = ok => finish(ok);
    pending = resolver;
    const timer = setTimeout(() => finish(false), 30000);
    audio.onended = onEnd;
    audio.onerror = onErr;
    try {
      audio.src = `audio/${lang}/${id}.mp3`;   // a new src starts at 0 by itself
      const p = audio.play();
      if (p && p.catch) p.catch(() => finish(false));
    } catch (e) { finish(false); }
  });
}

export function hasVoiceFor(l = lang) {
  if (!('speechSynthesis' in window)) return false;
  if (!voices.length) loadVoices();
  return voices.some(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(l));
}

// Speaks dynamic text with a matching-language device voice. Silent (resolves false) when
// the device has no voice for this language.
export function speak(text, l = lang) {
  if (muted || !text || !hasVoiceFor(l)) return Promise.resolve(false);
  try { speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  return new Promise(resolve => {
    const list = voices.filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith(l));
    const local = list.find(v => v.localService) || list[0];
    const u = new SpeechSynthesisUtterance(text);
    u.lang = l === 'lt' ? 'lt-LT' : 'en-US';
    if (local) u.voice = local;
    u.rate = 1.0;
    let done = false;
    const finish = ok => { if (!done) { done = true; clearTimeout(timer); resolve(ok); } };
    const timer = setTimeout(() => finish(false), 25000);
    u.onend = () => finish(true);
    u.onerror = () => finish(false);
    try { speechSynthesis.speak(u); } catch (e) { finish(false); }
  });
}
