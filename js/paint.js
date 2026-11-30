// "Paint me like…": arbitrary style transfer in the browser with @magenta/image
// (ArbitraryStyleTransferNetwork; its bundle carries its own TensorFlow.js build).
// Style images are public-domain masterpieces loaded at runtime from Wikimedia Commons.

export const MAGENTA_VERSION = '0.2.1';
const MAGENTA_URL = `https://cdn.jsdelivr.net/npm/@magenta/image@${MAGENTA_VERSION}/dist/magentaimage.js`;

// 500 px is a standard Wikimedia thumbnail size (512 px returns HTTP 400 since Wikimedia
// limited thumbnails to fixed steps). All verified: 200 + access-control-allow-origin: *
export const ARTISTS = [
  { id: 'michelangelo', year: 'c. 1512',
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Michelangelo_-_Creation_of_Adam_%28cropped%29.jpg/500px-Michelangelo_-_Creation_of_Adam_%28cropped%29.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Michelangelo_-_Creation_of_Adam_(cropped).jpg' },
  { id: 'monet', year: '1872',
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/Claude_Monet%2C_Impression%2C_soleil_levant.jpg/500px-Claude_Monet%2C_Impression%2C_soleil_levant.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Claude_Monet,_Impression,_soleil_levant.jpg' },
  { id: 'van_gogh', year: '1889',
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/500px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg' },
  { id: 'ciurlionis', year: '1908',
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Juros_sonata.Finale.jpg/500px-Juros_sonata.Finale.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:Juros_sonata.Finale.jpg' },
  { id: 'klimt', year: '1907–1908',
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/40/The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg/500px-The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg',
    page: 'https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg' }
];

let model = null, modelPromise = null;
const styleCache = {};
let lastSeconds = 0;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = () => resolve(); s.onerror = () => reject(new Error('script failed'));
    document.head.appendChild(s);
  });
}

export function modelLoaded() { return !!model; }

export function loadArtModel() {
  if (modelPromise) return modelPromise;
  modelPromise = (async () => {
    if (!window.mi) await loadScript(MAGENTA_URL);
    if (!window.mi || !window.mi.ArbitraryStyleTransferNetwork) throw new Error('magenta missing');
    const m = new window.mi.ArbitraryStyleTransferNetwork();
    await m.initialize();
    model = m;
    return m;
  })();
  modelPromise.catch(() => { modelPromise = null; });
  return modelPromise;
}

export function loadStyle(artist) {
  if (styleCache[artist.id]) return styleCache[artist.id];
  styleCache[artist.id] = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      // Square 256 px crop: the style network reads texture, not the whole scene.
      const c = document.createElement('canvas');
      c.width = c.height = 256;
      const s = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256);
      resolve(c);
    };
    img.onerror = () => { delete styleCache[artist.id]; reject(new Error('style image failed')); };
    img.src = artist.src;
  });
  return styleCache[artist.id];
}

// Phones get a smaller picture so the page never freezes for long.
export function contentSize() {
  const phone = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) || Math.min(screen.width, screen.height) < 700;
  let size = phone ? 256 : 384;
  if (lastSeconds > 12) size = Math.min(size, 256);
  if (lastSeconds > 25) size = 192;
  return size;
}

// Centre square crop of a frame canvas.
export function squareCrop(frame, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const s = Math.min(frame.width, frame.height);
  c.getContext('2d').drawImage(frame, (frame.width - s) / 2, (frame.height - s) / 2, s, s, 0, 0, size, size);
  return c;
}

const nextFrame = () => new Promise(r => {
  const tf = window.mi && window.mi.tf;
  if (tf && tf.nextFrame) tf.nextFrame().then(r); else requestAnimationFrame(() => setTimeout(r, 0));
});

// Stylizes in small steps, yielding to the browser between them so the page stays alive.
export async function stylize(content, styleCanvas) {
  const t0 = performance.now();
  const tf = window.mi.tf;
  await nextFrame();
  const bottleneck = model.predictStyleParameters(styleCanvas);
  await nextFrame();
  const out = model.produceStylized(content, bottleneck);
  await nextFrame();
  const bytes = await tf.toPixels(out);
  const result = document.createElement('canvas');
  result.width = out.shape[1]; result.height = out.shape[0];
  result.getContext('2d').putImageData(new ImageData(bytes, out.shape[1], out.shape[0]), 0, 0);
  bottleneck.dispose(); out.dispose();
  lastSeconds = (performance.now() - t0) / 1000;
  return { canvas: result, seconds: lastSeconds };
}
