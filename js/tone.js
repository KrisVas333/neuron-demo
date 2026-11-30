// Voice tone in real time: loudness and pitch from the microphone, computed with Web Audio in
// this tab. No speech recognition, no recording, nothing is sent anywhere. The mic is opened
// only after a tap and released by stopTone().
// This measures voice energy and pitch, not feelings. Not for use in schools or workplaces
// (EU AI Act Art. 5(1)(f) bans emotion recognition there).

let stream = null, ctx = null, timer = null;
const HIST_MS = 3000;

function autoPitch(buf, sr) {
  // Decimate by 2 for speed, then normalised autocorrelation over 70–400 Hz.
  const n = buf.length >> 1, x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = (buf[2 * i] + buf[2 * i + 1]) / 2;
  const rate = sr / 2;
  const minLag = Math.floor(rate / 400), maxLag = Math.min(n - 2, Math.ceil(rate / 70));
  let e0 = 0;
  for (let i = 0; i < n; i++) e0 += x[i] * x[i];
  if (e0 < 1e-6) return null;
  let best = -1, bestR = 0;
  const r = new Float32Array(maxLag + 2);
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    let s = 0;
    for (let i = 0; i < n - lag; i++) s += x[i] * x[i + lag];
    r[lag] = s / e0;
  }
  // The strongest true local peak inside 70–400 Hz (a value still rising at the edge is not a peak).
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (r[lag] > bestR && r[lag] >= r[lag - 1] && r[lag] >= r[lag + 1]) { bestR = r[lag]; best = lag; }
  }
  if (best < 0 || bestR < 0.45) return null;   // not voiced enough
  // Parabolic interpolation around the peak.
  const a = r[best - 1] || 0, b = r[best], c = r[best + 1] || 0;
  const shift = (a - c) / (2 * (a - 2 * b + c) || 1);
  return rate / (best + (Math.abs(shift) < 1 ? shift : 0));
}

export function toneSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));
}

// onUpdate gets { db, level, speaking, pitch, energy, pitchBand, variation, varBand, history }
// opts.pitch = false (class mode): loudness only, no pitch and no labels about the person.
export async function startTone(onUpdate, opts = {}) {
  const withPitch = opts.pitch !== false;
  stopTone();
  stream = await navigator.mediaDevices.getUserMedia({
    // Echo cancellation ON so Neuron's own voice clip is not measured as the visitor's voice;
    // gain control OFF so loud and quiet stay different.
    audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: false }, video: false
  });
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC();
  try { await ctx.resume(); } catch (e) { /* ignore */ }
  const src = ctx.createMediaStreamSource(stream);
  const an = ctx.createAnalyser();
  an.fftSize = 2048;
  src.connect(an);   // not connected to the speakers: no echo
  const buf = new Float32Array(an.fftSize);
  const bytes = new Uint8Array(an.fftSize);
  const hist = [];   // { t, pitch|null, db }
  let smooth = -90;

  timer = setInterval(() => {
    if (an.getFloatTimeDomainData) an.getFloatTimeDomainData(buf);
    else { an.getByteTimeDomainData(bytes); for (let i = 0; i < bytes.length; i++) buf[i] = (bytes[i] - 128) / 128; }
    let sum = 0;
    for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
    const rms = Math.sqrt(sum / buf.length);
    const db = Math.max(-90, 20 * Math.log10(rms || 1e-9));
    smooth = smooth * 0.7 + db * 0.3;
    const pitch = withPitch && db > -55 ? autoPitch(buf, ctx.sampleRate) : null;
    const now = performance.now();
    hist.push({ t: now, pitch, db });
    while (hist.length && now - hist[0].t > HIST_MS) hist.shift();

    const voiced = hist.filter(h => h.pitch).map(h => h.pitch);
    const recent = hist.filter(h => h.pitch && now - h.t < 1000).map(h => h.pitch).sort((a, b) => a - b);
    const midPitch = recent.length ? recent[recent.length >> 1] : null;
    const speaking = smooth > -50 && hist.slice(-6).some(h => h.pitch);
    // Pitch variation over the last 3 s, in semitones (standard deviation).
    let variation = null;
    if (voiced.length >= 6) {
      const st = voiced.map(f => 12 * Math.log2(f / 100));
      const m = st.reduce((a, b) => a + b, 0) / st.length;
      variation = Math.sqrt(st.reduce((a, b) => a + (b - m) * (b - m), 0) / st.length);
    }
    const energy = smooth < -50 ? 'quiet' : smooth < -36 ? 'calm' : smooth < -22 ? 'energetic' : 'very';
    const pitchBand = midPitch === null ? null : midPitch < 140 ? 'low' : midPitch < 220 ? 'mid' : 'high';
    const varBand = variation === null ? null : variation < 1.5 ? 'steady' : variation < 4 ? 'lively' : 'very';
    onUpdate({
      db: smooth, level: Math.max(0, Math.min(1, (smooth + 70) / 60)), speaking, pitch: midPitch,
      energy, pitchBand, variation, varBand, history: hist.map(h => h.pitch)
    });
  }, 60);
}

export function stopTone() {
  if (timer) { clearInterval(timer); timer = null; }
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
  if (ctx) { try { ctx.close(); } catch (e) { /* ignore */ } ctx = null; }
}
export function toneRunning() { return !!timer; }
