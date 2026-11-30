// "Atspėk mane" / "Guess me": a playful game. Age, gender and facial expression come from small
// face models (face-api); the rest is colour maths on the torso plus seeded picks from fixed
// tables, so the same colours and gesture always give the same robot, animal and sign.
// ETHNICITY IS NEVER ESTIMATED: inferring race or ethnicity from biometric data is banned in the
// EU (AI Act Art. 5(1)(g)). The library cannot do it and this code must never add it.
// SKIN, HAIR AND BEARD NEVER DRIVE A RESULT: the colour read starts low on the torso and skips
// skin-like pixels (see isSkin), so the style, the city, the robot and the animal come from
// clothes only.

import { state, grabFrame, isSlow, setFaceHold } from './vision.js';
import { CLASS, faceAllowed } from './mode.js';

export const FACEAPI_VERSION = '1.7.15';
const FACEAPI_URL = `https://cdn.jsdelivr.net/npm/@vladmandic/face-api@${FACEAPI_VERSION}/dist/face-api.js`;
const FACEAPI_MODELS = `https://cdn.jsdelivr.net/npm/@vladmandic/face-api@${FACEAPI_VERSION}/model`;

let faceReady = false, faceFailed = false, facePromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = () => resolve(); s.onerror = () => reject(new Error('script failed: ' + src));
    document.head.appendChild(s);
  });
}

export function ageStatus() { return faceReady ? 'ready' : faceFailed ? 'fail' : 'loading'; }

// Loads face-api with TinyFaceDetector + the age/gender network + the expression network.
// If it fails, everything else keeps working.
export function loadAge(onStatus) {
  // Class mode, or no consent yet: face-api and its age, gender and expression networks are
  // never downloaded.
  if (CLASS || !faceAllowed()) return Promise.resolve(false);
  if (facePromise) return facePromise;
  onStatus('loading');
  const t0 = performance.now();
  facePromise = (async () => {
    try {
      await loadScript(FACEAPI_URL);
      const fa = window.faceapi;
      if (!fa) throw new Error('faceapi missing');
      try { await fa.tf.setBackend('webgl'); } catch (e) { /* stays on its default backend */ }
      await fa.tf.ready();
      await fa.nets.tinyFaceDetector.loadFromUri(FACEAPI_MODELS);
      await fa.nets.ageGenderNet.loadFromUri(FACEAPI_MODELS);
      await fa.nets.faceExpressionNet.loadFromUri(FACEAPI_MODELS);
      faceReady = true;
      onStatus('ready', { seconds: (performance.now() - t0) / 1000 });
      return true;
    } catch (e) {
      faceFailed = true;
      console.error('age model failed', e);
      onStatus('fail', e);
      return false;
    }
  })();
  return facePromise;
}

// ---------- face reads (age · gender · expression) ----------
// Kris decided on 2026-11-30 to SHOW the gender guess (it is a game). It lives only in memory
// for a few seconds, is shown with its confidence, and is never stored, logged or sent.
// Facial expression is reported as "looks happy", never as an inner feeling.
export const EXPRESSIONS = ['neutral', 'happy', 'sad', 'angry', 'fearful', 'disgusted', 'surprised'];
export const EXPR_EMOJI = { neutral: '😐', happy: '😊', sad: '😢', angry: '😠', fearful: '😨', disgusted: '🤢', surprised: '😮' };

// KID GUARD with a margin: face-api's age guess is often several years off, so the line is 18.
// A fresh reading under 18 resets the age history to that reading at once; gender and
// expression are only computed in a call whose own fresh age reading is 18 or more.
export const KID_AGE = 18;
let busy = false;
// One face only: with two or more faces in view nothing is read (the caller shows
// "one person at a time"). Returns null (no face) | { multi } | { age, kid } | { age, gender, expr }.
async function readFace(frame, inputSize) {
  if (!faceReady || !frame || busy || !faceAllowed()) return null;
  busy = true;
  try {
    const fa = window.faceapi;
    const opts = new fa.TinyFaceDetectorOptions({ inputSize, scoreThreshold: 0.45 });
    const dets = await fa.detectAllFaces(frame, opts);
    if (!dets || !dets.length) return null;
    // The largest face is the visitor in front. A second face of similar size (at least 20 %
    // of its area, about half its width) = another person close by: read nothing.
    const area = d => d.box.width * d.box.height;
    dets.sort((a, b) => area(b) - area(a));
    if (dets.length > 1 && area(dets[1]) >= area(dets[0]) * 0.2) return { multi: dets.length };
    const crops = await fa.extractFaces(frame, [dets[0]]);
    const face = crops && crops[0];
    if (!face) return null;
    const out = {};
    const ag = await fa.nets.ageGenderNet.predictAgeAndGender(face);
    const a = Array.isArray(ag) ? ag[0] : ag;
    if (!a || typeof a.age !== 'number') return out;
    out.age = a.age;
    if (a.age < KID_AGE) { out.kid = true; return out; }   // kid guard: no gender, no expression model
    out.gender = { key: a.gender === 'female' ? 'female' : 'male', p: a.genderProbability || 0 };
    const ex = await fa.nets.faceExpressionNet.predictExpressions(face);
    const e = Array.isArray(ex) ? ex[0] : ex;
    if (e) {
      const best = EXPRESSIONS.map(k => [k, e[k] || 0]).sort((x, y) => y[1] - x[1])[0];
      out.expr = { key: best[0], p: best[1] };
    }
    return out;
  } catch (e) {
    return null;
  } finally {
    busy = false;
  }
}

// Live readings for the chips: a few seconds of samples, medians and majorities. Memory only.
export const live = { seen: 0, expr: null, ages: [], genders: [], multi: 0 };
const LIVE_KEEP = 6;
let liveOn = false, holdLive = false;

export function clearLive() {
  live.ages.length = 0; live.genders.length = 0; live.expr = null; live.seen = 0;
  if (live.multi) setFaceHold(false);
  live.multi = 0;
}
export function liveSeen() { return live.seen; }
export function liveMulti() { return !!live.multi && performance.now() - live.multi < 1500; }
const fresh = () => performance.now() - live.seen < 2500;
// Kid while ANY reading in the short history is under 18 (an adult needs 6 clean reads in a row).
export function liveKid() { return fresh() && !liveMulti() && live.ages.some(a => a < KID_AGE); }
export function liveAge() {
  if (!live.ages.length || !fresh() || liveMulti()) return null;
  if (liveKid()) return Math.min(Math.floor(Math.min(...live.ages)), KID_AGE - 1);   // a kid never reads as 18+
  const s = [...live.ages].sort((a, b) => a - b);
  return Math.round(s[s.length >> 1]);
}
export function liveExpr() {
  if (liveKid() || liveMulti()) return null;
  return live.expr && performance.now() - live.seen < 1500 ? live.expr : null;
}
export function genderVote(samples) {
  const list = samples.filter(Boolean);
  if (!list.length) return null;
  const n = { male: 0, female: 0 }, p = { male: 0, female: 0 };
  list.forEach(g => { n[g.key]++; p[g.key] += g.p; });
  const key = n.female > n.male ? 'female' : n.male > n.female ? 'male' : (p.female > p.male ? 'female' : 'male');
  const prob = p[key] / n[key];
  return { key, p: prob, sure: prob >= 0.75 };
}
export function liveGender() {
  if (!fresh() || liveKid() || liveMulti()) return null;
  return genderVote(live.genders);
}

function takeReading(r) {
  const now = performance.now();
  if (r && r.multi) {
    // Two or more faces: forget everything and read nothing until one face is left.
    live.ages.length = 0; live.genders.length = 0; live.expr = null;
    live.multi = now; live.seen = now;
    setFaceHold(true);
    return;
  }
  if (!r) {
    if (now - live.seen > 4000) clearLive();
    return;
  }
  live.seen = now;
  if (live.multi) { live.multi = 0; setFaceHold(false); }
  if (r.age === undefined) return;
  if (r.kid) {   // fresh reading under 18: the history becomes this one reading, nothing else is kept
    live.ages.length = 0; live.genders.length = 0; live.expr = null;
  }
  live.ages.push(r.age); if (live.ages.length > LIVE_KEEP) live.ages.shift();
  if (r.gender) { live.genders.push(r.gender); if (live.genders.length > LIVE_KEEP) live.genders.shift(); }
  if (r.expr) live.expr = r.expr;
}

// About 3 reads a second (slower on a slow device), each with its own age reading. The loop ends
// by itself as soon as consent ends; startLiveFace() starts it again for the next "I agree".
export function startLiveFace() {
  if (liveOn || CLASS || !faceAllowed()) return;
  liveOn = true;
  const step = async () => {
    if (!faceAllowed()) { clearLive(); liveOn = false; return; }
    const slow = isSlow();
    if (faceReady && !holdLive && !document.hidden) {
      const r = await readFace(grabFrame(slow ? 256 : 320), 224);
      if (!faceAllowed()) { clearLive(); liveOn = false; return; }
      takeReading(r);
    }
    setTimeout(step, slow ? 600 : 330);
  };
  step();
}

// ---------- colours ----------
export const COLOURS = {
  black: { lt: 'juoda', en: 'black', group: 'neutral' },
  white: { lt: 'balta', en: 'white', group: 'neutral' },
  grey: { lt: 'pilka', en: 'grey', group: 'neutral' },
  red: { lt: 'raudona', en: 'red', group: 'bright' },
  orange: { lt: 'oranžinė', en: 'orange', group: 'bright' },
  yellow: { lt: 'geltona', en: 'yellow', group: 'bright' },
  green: { lt: 'žalia', en: 'green', group: 'earth' },
  teal: { lt: 'žydra', en: 'turquoise', group: 'bright' },
  blue: { lt: 'mėlyna', en: 'blue', group: 'bright' },
  purple: { lt: 'violetinė', en: 'purple', group: 'bright' },
  pink: { lt: 'rožinė', en: 'pink', group: 'soft' },
  brown: { lt: 'ruda', en: 'brown', group: 'earth' },
  beige: { lt: 'smėlio', en: 'beige', group: 'earth' }
};

function classify(r, g, b) {
  const R = r / 255, G = g / 255, B = b / 255;
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) {
    if (max === R) h = 60 * (((G - B) / d) % 6);
    else if (max === G) h = 60 * ((B - R) / d + 2);
    else h = 60 * ((R - G) / d + 4);
    if (h < 0) h += 360;
  }
  if (l < 0.15) return 'black';
  if (s < 0.16 || d < 0.07) return l > 0.8 ? 'white' : l < 0.27 ? 'black' : 'grey';
  if (l > 0.92) return 'white';
  if (h >= 15 && h < 48) {
    if (l < 0.4) return 'brown';
    if (s < 0.5 && l > 0.58) return 'beige';
    return h < 38 ? 'orange' : 'yellow';
  }
  if (h < 15 || h >= 345) return l > 0.72 ? 'pink' : (l < 0.3 && s < 0.5 ? 'brown' : 'red');
  if (h < 68) return 'yellow';
  if (h < 165) return 'green';
  if (h < 195) return 'teal';
  if (h < 255) return 'blue';
  if (h < 290) return 'purple';
  return 'pink';
}

// Skin-like pixel (HSV): red-led, warm hue 0 to 50 degrees, saturation 4 to 75 %, not
// near-black. It catches every Monk Skin Tone swatch from 1 to 10 at normal indoor light (the
// darkest tones in dim light read as plain black, like black clothes do), and also beige, brown,
// cream and light-orange clothes: the price for skin, a beard or hair never counting as clothing.
export function isSkin(r, g, b) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  // Camera noise can lift green to (or a little past) red on pale, yellowish skin, so a 6-point
  // tie is allowed and pale pixels get a wider hue window. Saturated yellow clothes stay out.
  if (max < 31 || g - r > 6 || d < 6 || r - b < 8) return false;
  const s = d / max;
  if (s < 0.04 || s > 0.75) return false;
  if (g >= r) return s <= 0.3;
  let h = 60 * (((g - b) / d) % 6);
  if (h < 0) h += 360;
  return h <= 50 || (s <= 0.3 && h <= 62);
}
// Pixels -> clothing colours. Skin-like pixels are skipped. When three quarters of the area or
// more is skin-like (a beige, brown or orange top), the answer is one fixed "warm tones" reading
// that is the same for every skin tone.
export const WARM = { key: 'beige', share: 1, rgb: [205, 185, 150], warm: true };
export function tallyPixels(pixels) {
  const hist = {};
  let total = 0, skin = 0;
  for (const [r, g, b] of pixels) {
    total++;
    if (isSkin(r, g, b)) { skin++; continue; }
    const k = classify(r, g, b);
    const e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 });
    e.n++; e.r += r; e.g += g; e.b += b;
  }
  if (!total) return null;
  const kept = total - skin;
  if (skin >= total * 0.75 || kept < 20) return [{ ...WARM }];
  return Object.entries(hist)
    .map(([k, e]) => ({ key: k, share: e.n / kept, rgb: [Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)] }))
    .sort((a, b) => b.share - a.share);
}

// Torso box of the closest person, in frame pixels. It starts 35 % of the way from the
// shoulders to the hips, so the neck, a beard and long hair stay out of it.
function torsoBox(person, W, H, mirror) {
  const lm = person.lm;
  const ok = i => lm[i] && (lm[i].visibility === undefined || lm[i].visibility > 0.5);
  if (!ok(11) || !ok(12)) return null;
  const fx = x => (mirror ? 1 - x : x);
  const xs = [fx(lm[11].x), fx(lm[12].x)];
  const shY = (lm[11].y + lm[12].y) / 2;
  const shW = Math.abs(xs[0] - xs[1]);
  let hipY = (ok(23) && ok(24)) ? (lm[23].y + lm[24].y) / 2 : shY + shW * 1.1;
  const top = shY + (hipY - shY) * 0.35;
  const bottom = hipY - (hipY - shY) * 0.05;
  const left = Math.min(...xs) + shW * 0.15, right = Math.max(...xs) - shW * 0.15;
  const box = {
    x: Math.max(0, left * W), y: Math.max(0, top * H),
    x2: Math.min(W, right * W), y2: Math.min(H, bottom * H)
  };
  if (box.x2 - box.x < 6 || box.y2 - box.y < 6) return null;
  return box;
}

// Arm segments (shoulder-elbow, elbow-wrist) in frame pixels, so crossed arms and hands are
// left out of the clothing read. Pure geometry from the pose.
function armMask(person, W, H, mirror) {
  const lm = person.lm;
  const ok = i => lm[i] && (lm[i].visibility === undefined || lm[i].visibility > 0.3);
  const P = i => ({ x: (mirror ? 1 - lm[i].x : lm[i].x) * W, y: lm[i].y * H });
  const segs = [];
  [[11, 13], [13, 15], [12, 14], [14, 16], [15, 19], [16, 20]].forEach(([a, b]) => { if (ok(a) && ok(b)) segs.push([P(a), P(b)]); });
  const shW = ok(11) && ok(12) ? Math.hypot(P(11).x - P(12).x, P(11).y - P(12).y) : W * 0.2;
  return { segs, r: Math.max(6, shW * 0.16) };
}
function nearSeg(x, y, s, r) {
  const [a, b] = s, dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / L));
  const px = a.x + t * dx - x, py = a.y + t * dy - y;
  return px * px + py * py < r * r;
}

function colourHistogram(frame, box, mask) {
  const g = frame.getContext('2d', { willReadFrequently: true });
  const bx = Math.round(box.x), by = Math.round(box.y);
  const w = Math.round(box.x2 - box.x), h = Math.round(box.y2 - box.y);
  const data = g.getImageData(bx, by, w, h).data;
  const px = [];
  for (let i = 0; i < data.length; i += 4 * 3) {
    if (mask && mask.segs.length) {
      const x = (i / 4) % w + bx, y = Math.floor((i / 4) / w) + by;
      if (mask.segs.some(sg => nearSeg(x, y, sg, mask.r))) continue;
    }
    px.push([data[i], data[i + 1], data[i + 2]]);
  }
  return tallyPixels(px);
}
// Clothing colours of the closest person, or null when no shoulders are visible.
function readTorso(frame) {
  const p = state.people.slice().sort((a, b) => (b.box.x2 - b.box.x) - (a.box.x2 - a.box.x))[0];
  if (!p) return null;
  const box = torsoBox(p, frame.width, frame.height, state.mirror);
  if (!box) return null;
  const c = colourHistogram(frame, box, armMask(p, frame.width, frame.height, state.mirror));
  if (!c) return null;
  const list = c.filter(x => x.share >= 0.12).slice(0, 3);
  return list.length ? list : null;
}

function styleFrom(colours) {
  const top = colours.filter(c => c.share >= 0.12);
  const bright = top.filter(c => COLOURS[c.key].group === 'bright');
  const earth = top.filter(c => COLOURS[c.key].group === 'earth');
  const neutral = top.filter(c => COLOURS[c.key].group === 'neutral');
  const first = colours[0] ? colours[0].key : 'grey';
  if (bright.filter(c => c.share >= 0.18).length >= 2) return 'bold';
  if (bright.length === 1 && bright[0].share >= 0.25) return 'colourful';
  if (first === 'pink' || (top.some(c => c.key === 'pink'))) return 'soft';
  if (earth.reduce((s, c) => s + c.share, 0) >= 0.4) return 'earthy';
  if (first === 'white' || first === 'beige') return 'light';
  if (neutral.reduce((s, c) => s + c.share, 0) >= 0.5) return 'minimalist';
  return bright.length ? 'colourful' : 'minimalist';
}

// Every line is a compliment: no result may read as a put-down.
export const STYLES = {
  minimalist: { lt: ['Minimalistinis', 'tamsūs ir neutralūs tonai: švaru ir stilinga'], en: ['Minimalist', 'dark and neutral tones: clean and stylish'] },
  colourful: { lt: ['Spalvingas', 'viena ryški spalva: drąsu ir matosi iš toli'], en: ['Colourful', 'one bright colour: confident and easy to spot'] },
  bold: { lt: ['Drąsus miksas', 'kelios ryškios spalvos kartu: drąsu ir linksma'], en: ['Bold mix', 'several bright colours together: bold and fun'] },
  earthy: { lt: ['Gamtos tonai', 'žali ir gamtos tonai: ramu kaip miške'], en: ['Nature tones', 'greens and nature tones: calm like a forest'] },
  soft: { lt: ['Švelnus', 'šviesūs pasteliniai tonai: draugiškas pirmas įspūdis'], en: ['Soft', 'light pastel tones: a friendly first impression'] },
  light: { lt: ['Šviesus klasikinis', 'balta ir šviesūs tonai: tvarkinga ir šviesu'], en: ['Light classic', 'white and light tones: neat and bright'] }
};

export const ROBOTS = [
  { lt: ['R2-D2', 'drąsus ir visada turi planą'], en: ['R2-D2', 'brave and always has a plan'] },
  { lt: ['WALL-E', 'kūrybingas ir rūpestingas'], en: ['WALL-E', 'creative and caring'] },
  { lt: ['Baymax', 'šalia tavęs visi jaučiasi saugūs'], en: ['Baymax', 'everyone feels safe around you'] },
  { lt: ['Marsaeigis Curiosity', 'smalsus tyrinėtojas'], en: ['Curiosity Mars rover', 'a curious explorer'] },
  { lt: ['Robotas šuo', 'ištikimas ir greitas'], en: ['Robot dog', 'loyal and quick'] },
  { lt: ['Zondas Voyager', 'drąsiai skrenda ten, kur dar niekas nebuvo'], en: ['Voyager probe', 'boldly goes where no one has been'] },
  { lt: ['C-3PO', 'kalba šešiais milijonais kalbų'], en: ['C-3PO', 'speaks six million languages'] },
  { lt: ['Humanoidas šokėjas', 'pirmas šokių aikštelėje'], en: ['Dancing humanoid', 'first on the dance floor'] },
  { lt: ['Robotas virėjas', 'kuria skanius dalykus visiems'], en: ['Robot chef', 'makes great things for everyone'] },
  { lt: ['Palydovas', 'mato visą vaizdą iš viršaus'], en: ['Satellite', 'sees the big picture from above'] }
];

export const ANIMALS = [
  { lt: ['Lapė', 'gudri ir greita'], en: ['Fox', 'clever and quick'] },
  { lt: ['Delfinas', 'draugiškas ir protingas'], en: ['Dolphin', 'friendly and smart'] },
  { lt: ['Pelėda', 'mato tai, ko kiti nemato'], en: ['Owl', 'sees what others miss'] },
  { lt: ['Vilkas', 'tikras komandos žmogus'], en: ['Wolf', 'a true team player'] },
  { lt: ['Katė', 'savarankiška ir elegantiška'], en: ['Cat', 'independent and elegant'] },
  { lt: ['Gepardas', 'greitas ir susikaupęs'], en: ['Cheetah', 'fast and focused'] },
  { lt: ['Kolibris', 'pilnas energijos'], en: ['Hummingbird', 'full of energy'] },
  { lt: ['Ūdra', 'žaisminga ir smalsi'], en: ['Otter', 'playful and curious'] },
  { lt: ['Erelis', 'siekia aukštų tikslų'], en: ['Eagle', 'aims high'] },
  { lt: ['Bitė', 'darbšti ir komandinė'], en: ['Bee', 'a hard-working team member'] },
  { lt: ['Elnias', 'grakštus ir budrus'], en: ['Deer', 'graceful and alert'] },
  { lt: ['Liūtas', 'gimęs lyderis'], en: ['Lion', 'a born leader'] }
];

export const SIGNS = [
  { e: '♈', lt: 'Avinas', en: 'Aries' }, { e: '♉', lt: 'Jautis', en: 'Taurus' },
  { e: '♊', lt: 'Dvyniai', en: 'Gemini' }, { e: '♋', lt: 'Vėžys', en: 'Cancer' },
  { e: '♌', lt: 'Liūtas', en: 'Leo' }, { e: '♍', lt: 'Mergelė', en: 'Virgo' },
  { e: '♎', lt: 'Svarstyklės', en: 'Libra' }, { e: '♏', lt: 'Skorpionas', en: 'Scorpio' },
  { e: '♐', lt: 'Šaulys', en: 'Sagittarius' }, { e: '♑', lt: 'Ožiaragis', en: 'Capricorn' },
  { e: '♒', lt: 'Vandenis', en: 'Aquarius' }, { e: '♓', lt: 'Žuvys', en: 'Pisces' }
];
export const FORTUNES = [
  { lt: 'Šiandien užkalbink žmogų, kurio dar nepažįsti.', en: 'Today, talk to someone you have not met yet.' },
  { lt: 'Gera idėja ateis tarp dviejų kavos puodelių.', en: 'A good idea will arrive between two cups of coffee.' },
  { lt: 'Tavo nuotrauka šiandien bus geriausia renginio.', en: 'Your photo will be the best one of the event today.' },
  { lt: 'Pasakyk „taip“ vienam mažam nuotykiui.', en: 'Say "yes" to one small adventure.' },
  { lt: 'Kažkas šiandien prisimins tavo šypseną.', en: 'Someone will remember your smile today.' },
  { lt: 'Robotai tave mėgsta. Tikrai.', en: 'Robots like you. Really.' },
  { lt: 'Tavo kitas klausimas atvers duris.', en: 'Your next question will open a door.' },
  { lt: 'Šiandien tavo energija pakels visą stalą.', en: 'Your energy will lift the whole table today.' }
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// Runs the 3-second read. onTick(secondsLeft) drives the countdown on screen.
export async function runGuess(onTick) {
  const ages = [], genders = [], exprs = [];
  let colours = null, personFound = false, multi = false, kidSeen = false;
  holdLive = true;
  while (busy) await wait(30);
  for (let s = 3; s >= 1; s--) {
    onTick(s);
    const t0 = performance.now();
    const frame = grabFrame(480);
    if (frame) {
      if (state.people.length) personFound = true;
      const c = readTorso(frame);
      if (c) colours = c;
      const r = await readFace(frame, 320);
      if (r && r.multi) multi = true;
      else if (r && r.age !== undefined) {
        if (r.kid) { kidSeen = true; ages.length = 0; genders.length = 0; exprs.length = 0; }
        ages.push(r.age);
        if (r.gender) genders.push(r.gender);
        if (r.expr) exprs.push(r.expr);
      }
    }
    await wait(Math.max(0, 1000 - (performance.now() - t0)));
  }
  onTick(0);
  holdLive = false;
  multi = multi || liveMulti();

  // Age: the guess samples plus the recent live samples. Kid guard: any reading under 18
  // (in the guess or in the live history) means no gender and no mood.
  let age = null, kid = false, gender = null, mood = null;
  if (!multi) {
    const recent = performance.now() - live.seen < 4000;
    kid = kidSeen || liveKid();
    const allAges = ages.concat(recent && !kidSeen ? live.ages : []);
    if (allAges.length) {
      const sorted = allAges.sort((a, b) => a - b);
      const a = kid ? Math.min(Math.floor(sorted[0]), KID_AGE - 1) : Math.round(sorted[sorted.length >> 1]);
      age = { n: a, lo: Math.max(3, a - 4), hi: kid ? Math.min(a + 4, KID_AGE - 1) : a + 4 };   // a kid's range stays under 18
    }
    kid = kid || (!!age && age.n < KID_AGE);
    if (!kid) {
      gender = genderVote(genders.concat(recent ? live.genders : []));
      if (exprs.length) {
        const tally = {};
        exprs.forEach(e => { const t = tally[e.key] || (tally[e.key] = { n: 0, p: 0 }); t.n++; t.p += e.p; });
        const [key, t] = Object.entries(tally).sort((a, b) => b[1].n - a[1].n || b[1].p - a[1].p)[0];
        mood = { key, p: t.p / t.n };
      }
    }
  }
  const gesture = state.gesture || 'none';
  const base = {
    personFound, multi, age, kid, gender, mood,
    gesture: state.gesture,
    fingers: state.fingersTotal,
    objects: [...new Set(state.objects.map(o => o.label))],
    ageModel: faceReady ? 'ready' : faceFailed ? 'fail' : 'loading'
  };
  // No shoulders visible: no colour read at all (no centre-of-frame fallback: it would read a
  // face, skin or hair). The card asks the visitor to step back.
  if (!colours) return { ...base, needTorso: true, colours: [] };
  const fav = colours[0].key;
  const seed = hash(fav + '|' + gesture);
  const style = styleFrom(colours);
  return {
    ...base, colours, fav, style, warm: !!colours[0].warm,
    passport: passportFrom(colours, style), passportFamily: passportFamily(colours, style),
    robot: ROBOTS[seed % ROBOTS.length],
    animal: ANIMALS[Math.floor(seed / 7) % ANIMALS.length],
    sign: SIGNS[Math.floor(seed / 13) % SIGNS.length],
    fortune: FORTUNES[Math.floor(seed / 17) % FORTUNES.length]
  };
}

// ---------- 🧳 style passport: a playful city from the CLOTHES only ----------
// Input: the clothing colours above (skin-like pixels already removed) and the style label.
// Never the face, skin or hair, and never a country of origin: it is a fashion city. Each colour
// family has 2 or 3 cities on several continents; a fixed seed from the outfit colours picks one,
// so the same outfit always gets the same city. The skin filter removes most skin pixels, but a
// few edge pixels can still nudge a colour across the 0.38 cutoff (critic round 3: 33-46 of 990
// skin-tone x outfit cases, mostly the palest and darkest tones). Known gap, see README.
export const PASSPORT = {
  copenhagen: { lt: ['Kopenhaga', 'Kopenhagos'], en: 'Copenhagen' },
  tokyo: { lt: ['Tokijas', 'Tokijo'], en: 'Tokyo' },
  seoul: { lt: ['Seulas', 'Seulo'], en: 'Seoul' },
  milan: { lt: ['Milanas', 'Milano'], en: 'Milan' },
  marrakesh: { lt: ['Marakešas', 'Marakešo'], en: 'Marrakesh' },
  rio: { lt: ['Rio de Žaneiras', 'Rio de Žaneiro'], en: 'Rio de Janeiro' },
  mumbai: { lt: ['Mumbajus', 'Mumbajaus'], en: 'Mumbai' },
  mexico: { lt: ['Meksikas', 'Meksiko'], en: 'Mexico City' },
  lagos: { lt: ['Lagosas', 'Lagoso'], en: 'Lagos' },
  barcelona: { lt: ['Barselona', 'Barselonos'], en: 'Barcelona' },
  newyork: { lt: ['Niujorkas', 'Niujorko'], en: 'New York' },
  sydney: { lt: ['Sidnėjus', 'Sidnėjaus'], en: 'Sydney' },
  vilnius: { lt: ['Vilnius', 'Vilniaus'], en: 'Vilnius' },
  paris: { lt: ['Paryžius', 'Paryžiaus'], en: 'Paris' }
};
export const PASSPORT_FAMILIES = {
  accent: { cities: ['tokyo', 'seoul', 'newyork'], lt: 'nes juoda su ryškiu akcentu = drąsus {g} gatvių stilius', en: 'because black with a bright accent = the bold street style of {c}' },
  bold: { cities: ['rio', 'mumbai', 'sydney'], lt: 'nes kelios ryškios spalvos kartu = {g} spalvų energija', en: 'because several bright colours together = the colour energy of {c}' },
  denim: { cities: ['newyork', 'sydney'], lt: 'nes mėlyna kaip džinsai = laisvas {g} kasdienis stilius', en: 'because denim blue = the relaxed everyday style of {c}' },
  bright: { cities: ['lagos', 'barcelona', 'mexico'], lt: 'nes viena ryški spalva = drąsus {g} mados stilius', en: 'because one bright colour = the confident fashion of {c}' },
  soft: { cities: ['paris', 'seoul'], lt: 'nes švelnūs pasteliniai tonai = {g} kavinių stilius', en: 'because soft pastel tones = the café style of {c}' },
  light: { cities: ['milan', 'marrakesh'], lt: 'nes šviesūs ir šilti tonai = {g} elegancija', en: 'because light, warm tones = the elegance of {c}' },
  earthy: { cities: ['vilnius', 'marrakesh'], lt: 'nes gamtos tonai = {g} parkų ir sodų spalvos', en: 'because nature tones = the parks and gardens of {c}' },
  minimal: { cities: ['copenhagen', 'seoul', 'tokyo'], lt: 'nes tamsūs ir neutralūs tonai = švarus {g} stilius', en: 'because dark, neutral tones = the clean style of {c}' }
};
export function passportFamily(colours, style) {
  const list = colours || [];
  const first = list[0] ? list[0].key : 'grey';
  const accent = list.some(c => COLOURS[c.key] && COLOURS[c.key].group === 'bright' && c.key !== 'blue' && c.share >= 0.12);
  if (first === 'black' && accent) return 'accent';
  if (style === 'bold') return 'bold';
  if (first === 'blue' && list[0].share >= 0.35) return 'denim';
  if (style === 'colourful') return 'bright';
  if (style === 'soft') return 'soft';
  if (style === 'light' || first === 'beige') return 'light';
  if (style === 'earthy') return 'earthy';
  return 'minimal';
}
export function passportFrom(colours, style) {
  const list = colours || [];
  const fam = passportFamily(list, style);
  const first = list[0] ? list[0].key : 'grey';
  const second = list.find((c, i) => i > 0 && c.share >= 0.38);
  const cities = PASSPORT_FAMILIES[fam].cities;
  return cities[hash('v2' + fam + '|' + first + '|' + (second ? second.key : '')) % cities.length];
}
// [city name, one-line reason] in the current language.
export function passportText(city, fam, lang) {
  const c = PASSPORT[city], f = PASSPORT_FAMILIES[fam] || PASSPORT_FAMILIES.minimal;
  if (!c) return ['', ''];
  return lang === 'lt' ? [c.lt[0], f.lt.replace('{g}', c.lt[1])] : [c.en, f.en.replace('{c}', c.en)];
}
// One quick look at the outfit (no countdown, no face models). Torso box from the pose only,
// arms masked, skin-like pixels skipped. No shoulders = no reading.
export function readOutfit() {
  const frame = grabFrame(480);
  if (!frame) return null;
  const colours = readTorso(frame);
  if (!colours) return { needTorso: true };
  const style = styleFrom(colours);
  return { colours, style, warm: !!colours[0].warm, passport: passportFrom(colours, style), passportFamily: passportFamily(colours, style) };
}
