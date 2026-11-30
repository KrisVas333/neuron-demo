// "Atspėk mane" / "Guess me": a playful game. Age comes from a small face model; the rest is
// colour maths on the torso plus seeded picks from fixed tables, so the same colours and
// gesture always give the same robot, animal and sign.

import { state, grabFrame } from './vision.js';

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

// Loads face-api with TinyFaceDetector + the age network. If it fails, the game still works.
export function loadAge(onStatus) {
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
      faceReady = true;
      onStatus('ready', { seconds: (performance.now() - t0) / 1000 });
    } catch (e) {
      faceFailed = true;
      console.error('age model failed', e);
      onStatus('fail', e);
    }
  })();
  return facePromise;
}

// Returns an age number or null. PRIVACY: the face-api network returns an age AND a second
// estimate we do not want. We read ONLY `.age` on the next line and let the rest go out of
// scope immediately: the other output is never stored, logged, displayed or spoken.
// Ethnicity is never estimated (the library cannot, and we would not).
async function sampleAge(frame) {
  if (!faceReady || !frame) return null;
  try {
    const fa = window.faceapi;
    const r = await fa.detectSingleFace(frame, new fa.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.4 })).withAgeAndGender();
    const age = r && typeof r.age === 'number' ? r.age : null;   // age only, nothing else kept
    return age;
  } catch (e) {
    return null;
  }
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

// Torso box (between shoulders and hips) of the closest person, in frame pixels.
function torsoBox(person, W, H, mirror) {
  const lm = person.lm;
  const ok = i => lm[i] && (lm[i].visibility === undefined || lm[i].visibility > 0.5);
  if (!ok(11) || !ok(12)) return null;
  const fx = x => (mirror ? 1 - x : x);
  const xs = [fx(lm[11].x), fx(lm[12].x)];
  const shY = (lm[11].y + lm[12].y) / 2;
  const shW = Math.abs(xs[0] - xs[1]);
  let hipY = (ok(23) && ok(24)) ? (lm[23].y + lm[24].y) / 2 : shY + shW * 1.1;
  const top = shY + (hipY - shY) * 0.12;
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
// left out of the clothing read. Pure geometry from the pose, never a skin-colour rule.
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
  const hist = {};
  let total = 0;
  for (let i = 0; i < data.length; i += 4 * 3) {
    if (mask && mask.segs.length) {
      const px = (i / 4) % w + bx, py = Math.floor((i / 4) / w) + by;
      if (mask.segs.some(sg => nearSeg(px, py, sg, mask.r))) continue;
    }
    const k = classify(data[i], data[i + 1], data[i + 2]);
    const e = hist[k] || (hist[k] = { n: 0, r: 0, g: 0, b: 0 });
    e.n++; e.r += data[i]; e.g += data[i + 1]; e.b += data[i + 2];
    total++;
  }
  if (!total) return null;
  return Object.entries(hist)
    .map(([k, e]) => ({ key: k, share: e.n / total, rgb: [Math.round(e.r / e.n), Math.round(e.g / e.n), Math.round(e.b / e.n)] }))
    .sort((a, b) => b.share - a.share);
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

export const STYLES = {
  minimalist: { lt: ['Minimalistinis', 'tamsūs ir neutralūs tonai: švaru ir rimta'], en: ['Minimalist', 'dark and neutral tones: clean and serious'] },
  colourful: { lt: ['Spalvingas', 'viena ryški spalva, matomas iš toli'], en: ['Colourful', 'one bright colour, you stand out from far away'] },
  bold: { lt: ['Drąsus miksas', 'kelios ryškios spalvos kartu: nebijai dėmesio'], en: ['Bold mix', 'several bright colours together: you don\'t fear attention'] },
  earthy: { lt: ['Gamtos tonai', 'rudi, žali, smėlio: ramu kaip miške'], en: ['Earthy', 'browns, greens, beiges: calm like a forest'] },
  soft: { lt: ['Švelnus', 'šviesūs pasteliniai tonai: draugiškas pirmas įspūdis'], en: ['Soft', 'light pastel tones: a friendly first impression'] },
  light: { lt: ['Šviesus klasikinis', 'balta ir šviesūs tonai: tvarkingas ir atviras'], en: ['Light classic', 'white and light tones: neat and open'] }
};

export const ROBOTS = [
  { lt: ['R2-D2', 'mažas, drąsus, visada turi planą'], en: ['R2-D2', 'small, brave, always has a plan'] },
  { lt: ['WALL-E', 'tvarkingas romantikas'], en: ['WALL-E', 'a tidy romantic'] },
  { lt: ['Baymax', 'rūpestingas ir minkštas'], en: ['Baymax', 'caring and huggable'] },
  { lt: ['Marsaeigis Curiosity', 'smalsus tyrinėtojas'], en: ['Curiosity Mars rover', 'a curious explorer'] },
  { lt: ['Robotas šuo', 'ištikimas ir greitas'], en: ['Robot dog', 'loyal and quick'] },
  { lt: ['Robotas siurblys', 'tylus, bet viską sutvarko'], en: ['Robot vacuum', 'quiet, but gets everything done'] },
  { lt: ['C-3PO', 'kalba šešiais milijonais kalbų'], en: ['C-3PO', 'speaks six million languages'] },
  { lt: ['Humanoidas šokėjas', 'pirmas šokių aikštelėje'], en: ['Dancing humanoid', 'first on the dance floor'] },
  { lt: ['Robotas virėjas', 'pamaitina visus aplinkui'], en: ['Robot chef', 'feeds everyone around'] },
  { lt: ['Palydovas', 'mato visą vaizdą iš viršaus'], en: ['Satellite', 'sees the big picture from above'] }
];

export const ANIMALS = [
  { lt: ['Lapė', 'gudri ir greita'], en: ['Fox', 'clever and quick'] },
  { lt: ['Delfinas', 'draugiškas ir protingas'], en: ['Dolphin', 'friendly and smart'] },
  { lt: ['Pelėda', 'mato tai, ko kiti nemato'], en: ['Owl', 'sees what others miss'] },
  { lt: ['Vilkas', 'komandos žmogus'], en: ['Wolf', 'a team player'] },
  { lt: ['Katė', 'savarankiška ir elegantiška'], en: ['Cat', 'independent and elegant'] },
  { lt: ['Panda', 'rami, visi ją myli'], en: ['Panda', 'calm, everyone loves it'] },
  { lt: ['Papūga', 'spalvingas kalbėtojas'], en: ['Parrot', 'a colourful talker'] },
  { lt: ['Ūdra', 'žaisminga ir smalsi'], en: ['Otter', 'playful and curious'] },
  { lt: ['Erelis', 'aukšti tikslai'], en: ['Eagle', 'high goals'] },
  { lt: ['Bitė', 'darbšti ir komandinė'], en: ['Bee', 'hard-working team member'] },
  { lt: ['Vėžlys', 'kantrus ir išmintingas'], en: ['Turtle', 'patient and wise'] },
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
  const ages = [];
  let colours = null, personFound = false, frameOnly = false;
  for (let s = 3; s >= 1; s--) {
    onTick(s);
    const t0 = performance.now();
    const frame = grabFrame(480);
    if (frame) {
      const people = state.people.slice().sort((a, b) => (b.box.x2 - b.box.x) - (a.box.x2 - a.box.x));
      const p = people[0];
      if (p) {
        const box = torsoBox(p, frame.width, frame.height, state.mirror);
        personFound = true;
        if (box) {
          const c = colourHistogram(frame, box, armMask(p, frame.width, frame.height, state.mirror));
          if (c) colours = c;
        }
      }
      const a = await sampleAge(frame);
      if (a !== null) ages.push(a);
    }
    await wait(Math.max(0, 1000 - (performance.now() - t0)));
  }
  onTick(0);
  if (!colours) {
    // No torso visible: read the centre of the frame instead, and say so on the card.
    const frame = grabFrame(480);
    if (frame) {
      const W = frame.width, H = frame.height;
      colours = colourHistogram(frame, { x: W * 0.3, y: H * 0.45, x2: W * 0.7, y2: H * 0.9 });
      frameOnly = true;
    }
  }
  colours = (colours || [{ key: 'grey', share: 1, rgb: [128, 128, 128] }]).filter(c => c.share >= 0.12).slice(0, 3);
  if (!colours.length) colours = [{ key: 'grey', share: 1, rgb: [128, 128, 128] }];

  let age = null;
  if (ages.length) {
    const sorted = ages.sort((a, b) => a - b);
    const a = Math.round(sorted[sorted.length >> 1]);
    age = { lo: Math.max(3, a - 4), hi: a + 4 };
  }
  const fav = colours[0].key;
  const gesture = state.gesture || 'none';
  const seed = hash(fav + '|' + gesture);
  const style = styleFrom(colours);
  return {
    personFound, frameOnly, age, colours, fav, style,
    robot: ROBOTS[seed % ROBOTS.length],
    animal: ANIMALS[Math.floor(seed / 7) % ANIMALS.length],
    sign: SIGNS[Math.floor(seed / 13) % SIGNS.length],
    fortune: FORTUNES[Math.floor(seed / 17) % FORTUNES.length],
    gesture: state.gesture,
    fingers: state.fingersTotal,
    objects: [...new Set(state.objects.map(o => o.label))],
    ageModel: faceReady ? 'ready' : faceFailed ? 'fail' : 'loading'
  };
}
