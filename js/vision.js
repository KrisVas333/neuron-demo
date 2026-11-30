// Live vision: MediaPipe Tasks Vision (pose · gestures · face mesh · objects), all in the browser.
// Model files come from Google's public model bucket; the WASM runtime from jsDelivr.

import { CLASS } from './mode.js';

export const MP_VERSION = '0.10.35';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}`;
const MODEL_URLS = {
  pose: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
  gesture: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task',
  objects: 'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/1/efficientdet_lite0.tflite',
  face: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
};
// Face mesh line sets, taken from the loaded FaceLandmarker class (arrays of {start, end}).
let FACE_SETS = null;

// 33 pose landmarks: which pairs to connect.
const POSE_LINES = [
  [11, 12], [11, 23], [12, 24], [23, 24],
  [11, 13], [13, 15], [12, 14], [14, 16],
  [15, 17], [15, 19], [17, 19], [16, 18], [16, 20], [18, 20],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 29], [29, 31], [27, 31], [28, 30], [30, 32], [28, 32],
  [0, 2], [2, 7], [0, 5], [5, 8], [9, 10]
];
const HAND_LINES = [
  [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]
];

export const state = {
  people: [],          // [{n, action, lm, box}]
  hands: [],           // [{fingers, gesture, score, lm}]
  fingersTotal: 0,
  gesture: null,       // MediaPipe category name of the strongest gesture, or null
  objects: [],         // [{label, score, box:{x,y,w,h} in video px}]
  faces: [],           // [{lm, points, f:{smile, blink, browsUp, mouthOpen, turn}}]
  fps: 0,
  ready: { pose: false, gesture: false, objects: false, face: false },
  mirror: true,
  layers: { skeleton: true, objects: true, hands: true, face: true }
};

let tasks = { pose: null, gesture: null, objects: null, face: null };
let video, canvas, ctx;
let running = false, paused = false;
let lastVideoTime = -1, frame = 0;
let fpsCount = 0, fpsT0 = 0;
const STRIDE_FAST = { pose: 1, gesture: 2, face: 2, objects: 3 };
const STRIDE_SLOW = { pose: 2, gesture: 3, face: 4, objects: 6 };
let stride = STRIDE_FAST;
export function isSlow() { return stride === STRIDE_SLOW; }
let slowSince = 0, fastSince = 0;
const tracks = [];   // per-person history for the jump check
let labelFn = (k, v) => k;

export function setLabeler(fn) { labelFn = fn; }

async function createTask(Cls, fileset, modelPath, opts) {
  try {
    return { task: await Cls.createFromOptions(fileset, { ...opts, baseOptions: { modelAssetPath: modelPath, delegate: 'GPU' } }), cpu: false };
  } catch (e) {
    console.warn('GPU delegate failed, trying CPU', e);
    return { task: await Cls.createFromOptions(fileset, { ...opts, baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' } }), cpu: true };
  }
}

// One shared MediaPipe runtime; models compile one at a time (three GPU graphs compiling in
// parallel freeze weaker phones), so every model load goes through this queue.
let MP = null, FILESET = null, runtimePromise = null, queue = Promise.resolve();
function runtime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      MP = await import(`${MP_BASE}/vision_bundle.mjs`);
      FILESET = await MP.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
    })();
  }
  return runtimePromise;
}
function enqueue(job) {
  const p = queue.then(job, job);
  queue = p.catch(() => {});
  return p;
}
async function loadOne(key, make, onStatus, t0) {
  const s = performance.now();
  try {
    const { task, cpu } = await make();
    tasks[key] = task;
    state.ready[key] = true;
    onStatus(key, 'ready', { seconds: (performance.now() - s) / 1000, total: (performance.now() - t0) / 1000, cpu });
  } catch (e) {
    console.error(key + ' failed', e);
    onStatus(key, 'fail', e);
  }
}

// Body, hands and objects: no face analysis, so they start straight away in every mode.
// onStatus(key, 'loading'|'ready'|'fail', info)
export async function loadVision(onStatus) {
  const keys = ['pose', 'gesture', 'objects'];
  keys.forEach(k => onStatus(k, 'loading'));
  const t0 = performance.now();
  try { await runtime(); } catch (e) {
    console.error('MediaPipe runtime failed', e);
    keys.forEach(k => onStatus(k, 'fail', e));
    return;
  }
  await enqueue(() => loadOne('pose', () => createTask(MP.PoseLandmarker, FILESET, MODEL_URLS.pose, {
    runningMode: 'VIDEO', numPoses: 4, minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5 }), onStatus, t0));
  await enqueue(() => loadOne('gesture', () => createTask(MP.GestureRecognizer, FILESET, MODEL_URLS.gesture, {
    runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 }), onStatus, t0));
  await enqueue(() => loadOne('objects', () => createTask(MP.ObjectDetector, FILESET, MODEL_URLS.objects, {
    runningMode: 'VIDEO', scoreThreshold: 0.5, maxResults: 8 }), onStatus, t0));
}

// Face mesh (FaceLandmarker). Loaded ONLY after the visitor agrees to face analysis, never in
// class mode. setFaceActive(false) stops it at once when consent is withdrawn.
let faceActive = false, faceLoading = null, faceHold = false;
export function setFaceActive(on) {
  faceActive = !!on && !CLASS;
  if (!faceActive) state.faces = [];
}
// More than one face in view: no face reading at all (mesh included) until one face is left.
export function setFaceHold(on) {
  faceHold = !!on;
  if (faceHold) state.faces = [];
}
export function loadFaceMesh(onStatus) {
  if (CLASS) return Promise.resolve(false);
  if (tasks.face) { onStatus('face', 'ready', { seconds: 0, again: true }); return Promise.resolve(true); }
  if (faceLoading) return faceLoading;
  onStatus('face', 'loading');
  const t0 = performance.now();
  faceLoading = (async () => {
    try { await runtime(); } catch (e) { onStatus('face', 'fail', e); return false; }
    await enqueue(() => loadOne('face', async () => {
      const r = await createTask(MP.FaceLandmarker, FILESET, MODEL_URLS.face, {
        runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true,
        minFaceDetectionConfidence: 0.5, minFacePresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
      const F = MP.FaceLandmarker;
      FACE_SETS = {
        mesh: F.FACE_LANDMARKS_TESSELATION || [],
        lines: [F.FACE_LANDMARKS_LEFT_EYE, F.FACE_LANDMARKS_RIGHT_EYE, F.FACE_LANDMARKS_LEFT_EYEBROW,
          F.FACE_LANDMARKS_RIGHT_EYEBROW, F.FACE_LANDMARKS_LIPS, F.FACE_LANDMARKS_FACE_OVAL,
          F.FACE_LANDMARKS_LEFT_IRIS, F.FACE_LANDMARKS_RIGHT_IRIS].filter(Boolean).flat()
      };
      return r;
    }, onStatus, t0));
    faceLoading = null;
    return !!tasks.face;
  })();
  return faceLoading;
}

export function attach(videoEl, canvasEl) {
  video = videoEl; canvas = canvasEl; ctx = canvas.getContext('2d');
}

export function start() {
  if (running) return;
  running = true;
  fpsT0 = performance.now();
  requestAnimationFrame(tick);
}
export function stop() { running = false; }
export function pause(p) { paused = p; }

function tick() {
  if (!running) return;
  requestAnimationFrame(tick);
  if (paused || !video || video.readyState < 2 || document.hidden) return;
  const vt = video.currentTime;
  if (vt === lastVideoTime) return;
  lastVideoTime = vt;
  frame++;
  const W = video.videoWidth, H = video.videoHeight;
  if (!W || !H) return;
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }

  const now = performance.now();
  try {
    if (tasks.pose && frame % stride.pose === 0) readPose(tasks.pose.detectForVideo(video, now), W, H, now);
    else if (!tasks.pose) state.people = [];
    if (tasks.gesture && frame % stride.gesture === 0) readHands(tasks.gesture.recognizeForVideo(video, now + 0.01));
    if (tasks.face && faceActive && !faceHold && state.layers.face && frame % stride.face === 0) readFaces(tasks.face.detectForVideo(video, now + 0.015), W, H);
    if (!state.layers.face || !faceActive || faceHold) state.faces = [];
    if (tasks.objects && state.layers.objects && frame % stride.objects === 0) readObjects(tasks.objects.detectForVideo(video, now + 0.02));
    if (!state.layers.objects) state.objects = [];
  } catch (e) {
    console.warn('frame skipped', e);
  }
  draw(W, H);

  fpsCount++;
  if (now - fpsT0 >= 1000) {
    state.fps = Math.round(fpsCount * 1000 / (now - fpsT0));
    fpsCount = 0; fpsT0 = now;
    adapt(now);
  }
}

// Keep a mid phone at 10 fps or more: run the heavier models less often when slow.
function adapt(now) {
  if (state.fps < 11) {
    fastSince = 0;
    if (!slowSince) slowSince = now;
    if (now - slowSince > 2000) { stride = STRIDE_SLOW; }
  } else if (state.fps > 20) {
    slowSince = 0;
    if (!fastSince) fastSince = now;
    if (now - fastSince > 3000) { stride = STRIDE_FAST; }
  }
}

const vis = (p) => p && (p.visibility === undefined || p.visibility > 0.5) && p.x > -0.05 && p.x < 1.05 && p.y > -0.05 && p.y < 1.05;
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const median = arr => { const s = [...arr].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };

function readPose(res, W, H, now) {
  const list = (res && res.landmarks) || [];
  const people = list.map(lm => {
    const xs = lm.map(p => p.x), ys = lm.map(p => p.y);
    const box = { x: Math.min(...xs), y: Math.min(...ys), x2: Math.max(...xs), y2: Math.max(...ys) };
    return { lm, box, cx: (box.x + box.x2) / 2 };
  }).sort((a, b) => a.cx - b.cx);

  // Match each person to the nearest track from the last frame (by horizontal centre).
  const used = new Set();
  people.forEach(p => {
    let best = -1, bd = 0.25;
    tracks.forEach((tr, i) => { const d = Math.abs(tr.cx - p.cx); if (!used.has(i) && d < bd) { bd = d; best = i; } });
    if (best < 0) { tracks.push({ cx: p.cx, hist: [], jumpUntil: 0, seen: now }); best = tracks.length - 1; }
    used.add(best);
    const tr = tracks[best];
    tr.cx = p.cx; tr.seen = now;
    p.action = actionFor(p.lm, tr, W, H, now);
  });
  for (let i = tracks.length - 1; i >= 0; i--) if (now - tracks[i].seen > 1500) tracks.splice(i, 1);
  state.people = people.map((p, i) => ({ n: i + 1, action: p.action, lm: p.lm, box: p.box }));
}

// Honest, simple geometry. Image y grows downwards.
function actionFor(lm, tr, W, H, now) {
  const P = i => ({ x: lm[i].x * W, y: lm[i].y * H, ok: vis(lm[i]) });
  const nose = P(0), ls = P(11), rs = P(12), lw = P(15), rw = P(16), lh = P(23), rh = P(24);
  const lk = P(25), rk = P(26), la = P(27), ra = P(28);
  const shouldersOk = ls.ok && rs.ok;
  const hipsOk = lh.ok && rh.ok;
  const sh = shouldersOk ? mid(ls, rs) : null;
  const hip = hipsOk ? mid(lh, rh) : null;
  const torso = sh && hip ? Math.max(20, hip.y - sh.y) : (shouldersOk ? Math.abs(ls.x - rs.x) * 1.3 : 0);

  // Jump: hips AND ankles rise clearly above their recent median.
  if (hipsOk && la.ok && ra.ok && torso) {
    const ank = mid(la, ra);
    tr.hist.push({ t: now, hy: hip.y, ay: ank.y });
    while (tr.hist.length && now - tr.hist[0].t > 1500) tr.hist.shift();
    if (tr.hist.length > 6) {
      const mh = median(tr.hist.map(h => h.hy)), ma = median(tr.hist.map(h => h.ay));
      if (mh - hip.y > 0.18 * torso && ma - ank.y > 0.12 * torso) tr.jumpUntil = now + 700;
    }
  } else {
    tr.hist.length = 0;
  }
  if (now < tr.jumpUntil) return 'jumping';

  const top = nose.ok ? nose.y : (sh ? sh.y - torso * 0.35 : null);
  if (top !== null) {
    const up = [lw, rw].filter(w => w.ok && w.y < top).length;
    if (up === 2) return 'handsUp';
    if (up === 1) return 'handUp';
  }
  if (hipsOk && lk.ok && rk.ok) {
    const knee = mid(lk, rk);
    const thighLen = Math.hypot(knee.x - hip.x, knee.y - hip.y) || 1;
    const drop = (knee.y - hip.y) / thighLen;   // 1 = thigh straight down, 0 = flat
    return drop < 0.55 ? 'sitting' : 'standing';
  }
  return 'upper';
}

// Fingers from the 21 hand landmarks. A finger counts when its tip is farther from the
// wrist than its middle joint (works upright and sideways). The thumb counts when its tip
// sits farther from the little-finger side of the hand than its own middle joint.
function countFingers(lm) {
  const d = (a, b) => Math.hypot(lm[a].x - lm[b].x, lm[a].y - lm[b].y);
  let n = 0;
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip]) => { if (d(tip, 0) > d(pip, 0) * 1.12) n++; });
  if (d(4, 17) > d(3, 17) * 1.08 && d(4, 5) > d(2, 5) * 0.9) n++;
  return n;
}

function readHands(res) {
  const lms = (res && res.landmarks) || [];
  const gs = (res && res.gestures) || [];
  state.hands = lms.map((lm, i) => {
    const g = gs[i] && gs[i][0];
    const gesture = g && g.categoryName && g.categoryName !== 'None' ? g.categoryName : null;
    let fingers = countFingers(lm);
    if (gesture === 'Closed_Fist') fingers = 0;
    if (gesture === 'Open_Palm') fingers = 5;
    return { lm, fingers, gesture, score: g ? g.score : 0 };
  });
  state.fingersTotal = state.hands.reduce((s, h) => s + h.fingers, 0);
  const best = state.hands.filter(h => h.gesture).sort((a, b) => b.score - a.score)[0];
  state.gesture = best ? best.gesture : null;
}

// Face features from blendshapes (0..1 scores) and from the landmark geometry.
function readFaces(res, W, H) {
  const lms = (res && res.faceLandmarks) || [];
  const bss = (res && res.faceBlendshapes) || [];
  state.faces = lms.map((lm, i) => {
    const b = {};
    ((bss[i] && bss[i].categories) || []).forEach(c => { b[c.categoryName] = c.score; });
    const g = k => b[k] || 0;
    const smile = (g('mouthSmileLeft') + g('mouthSmileRight')) / 2;
    const blink = Math.max(g('eyeBlinkLeft'), g('eyeBlinkRight'));
    const brows = Math.max(g('browInnerUp'), (g('browOuterUpLeft') + g('browOuterUpRight')) / 2);
    const jaw = g('jawOpen');
    // Head turn: where the nose tip sits between the two face edges, as the viewer sees it.
    let turn = null;
    if (lm[1] && lm[234] && lm[454]) {
      const sx = x => (state.mirror ? 1 - x : x);
      const a = sx(lm[234].x), c = sx(lm[454].x), n = sx(lm[1].x);
      const left = Math.min(a, c), right = Math.max(a, c);
      const r = (n - left) / ((right - left) || 1);
      if (r < 0.33) turn = 'left'; else if (r > 0.67) turn = 'right';
    }
    return {
      lm, points: lm.length,
      f: { smile: smile > 0.5, blink: blink > 0.55, browsUp: brows > 0.5, mouthOpen: jaw > 0.35, turn },
      raw: { smile, blink, brows, jaw }
    };
  });
}

function readObjects(res) {
  const det = (res && res.detections) || [];
  state.objects = det.map(d => {
    const c = d.categories && d.categories[0];
    const b = d.boundingBox;
    return { label: c ? c.categoryName : '?', score: c ? c.score : 0, box: { x: b.originX, y: b.originY, w: b.width, h: b.height } };
  }).filter(o => o.label !== 'person' && o.score >= 0.5);
}

// ---- drawing (labels stay readable when the front camera is mirrored) ----
function draw(W, H) {
  ctx.clearRect(0, 0, W, H);
  const m = state.mirror;
  const X = x => (m ? W - x : x);
  const lw = Math.max(2, W / 220);
  const red = '#FF0000';
  ctx.lineCap = 'round';

  if (state.layers.objects) {
    ctx.font = `700 ${Math.max(13, W / 40)}px "JetBrains Mono", monospace`;
    state.objects.forEach(o => {
      const x = m ? W - o.box.x - o.box.w : o.box.x;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = lw * 1.6;
      ctx.strokeRect(x, o.box.y, o.box.w, o.box.h);
      ctx.strokeStyle = '#0A0A0A'; ctx.lineWidth = lw * 0.6;
      ctx.strokeRect(x, o.box.y, o.box.w, o.box.h);
      const text = `${labelFn('obj', o.label)} ${Math.round(o.score * 100)}%`;
      const tw = ctx.measureText(text).width + 12, th = Math.max(13, W / 40) + 10;
      ctx.fillStyle = '#0A0A0A'; ctx.fillRect(x, Math.max(0, o.box.y - th), tw, th);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(text, x + 6, Math.max(0, o.box.y - th) + th - 8);
    });
  }

  if (state.layers.face && FACE_SETS && state.faces.length) {
    const seg = (lm, list) => {
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const a = lm[list[i].start], b = lm[list[i].end];
        if (!a || !b) continue;
        ctx.moveTo(X(a.x * W), a.y * H); ctx.lineTo(X(b.x * W), b.y * H);
      }
      ctx.stroke();
    };
    state.faces.forEach(f => {
      // The thin full mesh is skipped when the device is slow: contours alone stay readable.
      if (stride !== STRIDE_SLOW) { ctx.strokeStyle = 'rgba(255,255,255,.38)'; ctx.lineWidth = Math.max(0.6, lw * 0.35); seg(f.lm, FACE_SETS.mesh); }
      ctx.strokeStyle = red; ctx.lineWidth = Math.max(1.2, lw * 0.8); seg(f.lm, FACE_SETS.lines);
    });
  }

  if (state.layers.skeleton) {
    state.people.forEach(p => {
      const lm = p.lm;
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = lw * 2.4;
      POSE_LINES.forEach(([a, b]) => { if (vis(lm[a]) && vis(lm[b])) { ctx.beginPath(); ctx.moveTo(X(lm[a].x * W), lm[a].y * H); ctx.lineTo(X(lm[b].x * W), lm[b].y * H); ctx.stroke(); } });
      ctx.strokeStyle = red; ctx.lineWidth = lw * 1.2;
      POSE_LINES.forEach(([a, b]) => { if (vis(lm[a]) && vis(lm[b])) { ctx.beginPath(); ctx.moveTo(X(lm[a].x * W), lm[a].y * H); ctx.lineTo(X(lm[b].x * W), lm[b].y * H); ctx.stroke(); } });
      ctx.fillStyle = '#FFFFFF';
      lm.forEach((pt, i) => { if (i > 10 && vis(pt)) { ctx.beginPath(); ctx.arc(X(pt.x * W), pt.y * H, lw * 1.3, 0, 7); ctx.fill(); } });
      // name tag above the head
      const fs = Math.max(14, W / 34);
      ctx.font = `800 ${fs}px "JetBrains Mono", monospace`;
      const tag = `${labelFn('person', p.n)} · ${labelFn('act', p.action)}`;
      const hx = X(((p.box.x + p.box.x2) / 2) * W), hy = Math.max(fs + 8, p.box.y * H - 10);
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = red; ctx.fillRect(Math.min(W - tw, Math.max(0, hx - tw / 2)), hy - fs - 6, tw, fs + 10);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(tag, Math.min(W - tw, Math.max(0, hx - tw / 2)) + 7, hy);
    });
  }

  if (state.layers.hands) {
    state.hands.forEach(h => {
      const lm = h.lm;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = lw * 1.4;
      HAND_LINES.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(X(lm[a].x * W), lm[a].y * H); ctx.lineTo(X(lm[b].x * W), lm[b].y * H); ctx.stroke(); });
      ctx.fillStyle = red;
      lm.forEach(pt => { ctx.beginPath(); ctx.arc(X(pt.x * W), pt.y * H, lw * 1.2, 0, 7); ctx.fill(); });
      const fs = Math.max(16, W / 26);
      ctx.font = `800 ${fs}px "JetBrains Mono", monospace`;
      const tx = X(lm[0].x * W), ty = Math.min(H - 6, lm[0].y * H + fs + 8);
      const tag = String(h.fingers);
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = '#0A0A0A'; ctx.fillRect(tx - tw / 2, ty - fs, tw, fs + 8);
      ctx.fillStyle = '#FFFFFF'; ctx.fillText(tag, tx - tw / 2 + 7, ty);
    });
  }
}

// Copies the current video frame (as the viewer sees it, mirrored for the front camera).
export function grabFrame(maxW = 640) {
  if (!video || !video.videoWidth) return null;
  const W = video.videoWidth, H = video.videoHeight;
  const s = Math.min(1, maxW / W);
  const c = document.createElement('canvas');
  c.width = Math.round(W * s); c.height = Math.round(H * s);
  const g = c.getContext('2d', { willReadFrequently: true });
  if (state.mirror) { g.translate(c.width, 0); g.scale(-1, 1); }
  g.drawImage(video, 0, 0, c.width, c.height);
  return c;
}
