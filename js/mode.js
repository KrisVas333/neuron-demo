// Three versions, one app, one link apart (the `mode` URL parameter):
//   eu    (default) adult events version for the EU: age, gender, face mesh, facial expression,
//         voice tone, behind a face-analysis consent sheet and a kid guard. Default language LT.
//   us    the same for the USA: default language EN, US (BIPA-style) consent wording.
//   class for lessons: no age, no gender, no facial expression, no voice-tone labels; those
//         models are never even downloaded. In schools the EU AI Act Art. 5(1)(f) bans emotion
//         recognition, and guessing children's age or gender has no place in a lesson.
// Ethnicity is never estimated in any mode (EU AI Act Art. 5(1)(g)).
// The mode is remembered for this browser tab (sessionStorage); a new ?mode= switches it.
// Face consent is NOT remembered anywhere: it lives in memory for one visitor only (see app.js:
// 8 s without a face ends it, and a reload always asks again).

const MODES = ['eu', 'us', 'class'];

function readMode() {
  let m = null;
  try { m = new URLSearchParams(location.search).get('mode'); } catch (e) { m = null; }
  if (m === 'events') m = 'eu';
  if (MODES.includes(m)) {
    try { sessionStorage.setItem('neuron-mode', m); } catch (e) { /* storage blocked: still works for this load */ }
    return m;
  }
  try { m = sessionStorage.getItem('neuron-mode'); } catch (e) { m = null; }
  return MODES.includes(m) ? m : 'eu';
}

export const MODE = readMode();
export const CLASS = MODE === 'class';
export const US = MODE === 'us';
export const DEFAULT_LANG = US ? 'en' : 'lt';

// ---------- face-analysis consent (eu + us; class never analyses faces) ----------
// 'yes' | 'no' | null (not asked yet). Memory only, for the visitor in front of the camera now:
// never written to sessionStorage, localStorage or a cookie.
let consent = null;

export function faceConsent() { return CLASS ? 'no' : consent; }
export function faceAllowed() { return !CLASS && consent === 'yes'; }
export function setFaceConsent(v) {
  consent = v === 'yes' ? 'yes' : v === 'no' ? 'no' : null;
}
