// 🌍 "Iš kur tu? / Where are you from?": the visitor TAPS (or says) their own country.
// Nothing here is inferred from the face, skin or hair: Neuron never guesses a country, an
// origin or an ethnicity (EU AI Act Art. 5(1)(g)). Pins are counted only on this device
// (localStorage, today only) and never sent anywhere.

import { t, getLang } from './i18n.js';
import { isMuted, localVoices } from './voice.js';
import { US, CLASS } from './mode.js';

// Curated: [ISO code, LT name, EN name, lat, lng, hello in the country's main language, speech language].
// Every other ISO country comes from CENTROIDS below, named by the browser (Intl.DisplayNames).
export const COUNTRIES = [
  ['LT', 'Lietuva', 'Lithuania', 55.2, 23.9, 'Labas!', 'lt-LT'],
  ['LV', 'Latvija', 'Latvia', 56.9, 24.6, 'Sveiki!', 'lv-LV'],
  ['EE', 'Estija', 'Estonia', 58.6, 25.0, 'Tere!', 'et-EE'],
  ['PL', 'Lenkija', 'Poland', 52.1, 19.4, 'Cześć!', 'pl-PL'],
  ['DE', 'Vokietija', 'Germany', 51.2, 10.4, 'Hallo!', 'de-DE'],
  ['IE', 'Airija', 'Ireland', 53.4, -8.2, 'Dia dhuit!', 'ga-IE'],
  ['GB', 'Jungtinė Karalystė', 'United Kingdom', 54.0, -2.5, 'Hello!', 'en-GB'],
  ['US', 'JAV', 'United States', 39.8, -98.6, 'Hello!', 'en-US'],
  ['UA', 'Ukraina', 'Ukraine', 48.4, 31.2, 'Привіт!', 'uk-UA'],
  ['SE', 'Švedija', 'Sweden', 62.0, 15.0, 'Hej!', 'sv-SE'],
  ['FI', 'Suomija', 'Finland', 64.0, 26.0, 'Hei!', 'fi-FI'],
  ['ES', 'Ispanija', 'Spain', 40.4, -3.7, '¡Hola!', 'es-ES'],
  ['IT', 'Italija', 'Italy', 42.8, 12.6, 'Ciao!', 'it-IT'],
  ['FR', 'Prancūzija', 'France', 46.6, 2.2, 'Bonjour!', 'fr-FR'],
  ['NO', 'Norvegija', 'Norway', 61.0, 9.0, 'Hei!', 'nb-NO'],
  ['DK', 'Danija', 'Denmark', 56.0, 10.0, 'Hej!', 'da-DK'],
  ['IS', 'Islandija', 'Iceland', 64.9, -18.6, 'Halló!', 'is-IS'],
  ['NL', 'Nyderlandai', 'Netherlands', 52.2, 5.3, 'Hallo!', 'nl-NL'],
  ['BE', 'Belgija', 'Belgium', 50.6, 4.6, 'Hallo!', 'nl-BE'],
  ['LU', 'Liuksemburgas', 'Luxembourg', 49.8, 6.1, 'Moien!', 'lb-LU'],
  ['CH', 'Šveicarija', 'Switzerland', 46.8, 8.2, 'Grüezi!', 'de-CH'],
  ['AT', 'Austrija', 'Austria', 47.6, 14.1, 'Servus!', 'de-AT'],
  ['CZ', 'Čekija', 'Czechia', 49.8, 15.5, 'Ahoj!', 'cs-CZ'],
  ['SK', 'Slovakija', 'Slovakia', 48.7, 19.7, 'Ahoj!', 'sk-SK'],
  ['HU', 'Vengrija', 'Hungary', 47.2, 19.5, 'Szia!', 'hu-HU'],
  ['SI', 'Slovėnija', 'Slovenia', 46.1, 14.8, 'Živjo!', 'sl-SI'],
  ['HR', 'Kroatija', 'Croatia', 45.1, 15.2, 'Bok!', 'hr-HR'],
  ['RS', 'Serbija', 'Serbia', 44.0, 20.9, 'Zdravo!', 'sr-RS'],
  ['RO', 'Rumunija', 'Romania', 45.9, 25.0, 'Salut!', 'ro-RO'],
  ['MD', 'Moldova', 'Moldova', 47.4, 28.4, 'Salut!', 'ro-MD'],
  ['BG', 'Bulgarija', 'Bulgaria', 42.7, 25.5, 'Здравей!', 'bg-BG'],
  ['GR', 'Graikija', 'Greece', 39.1, 22.0, 'Γειά σου!', 'el-GR'],
  ['PT', 'Portugalija', 'Portugal', 39.6, -8.0, 'Olá!', 'pt-PT'],
  ['BY', 'Baltarusija', 'Belarus', 53.7, 27.9, 'Прывітанне!', 'be-BY'],
  ['RU', 'Rusija', 'Russia', 61.5, 105.3, 'Привет!', 'ru-RU'],
  ['GE', 'Sakartvelas', 'Georgia', 42.3, 43.4, 'გამარჯობა!', 'ka-GE'],
  ['AM', 'Armėnija', 'Armenia', 40.1, 45.0, 'Բարեւ!', 'hy-AM'],
  ['TR', 'Turkija', 'Türkiye', 39.0, 35.2, 'Merhaba!', 'tr-TR'],
  ['KZ', 'Kazachstanas', 'Kazakhstan', 48.0, 66.9, 'Сәлем!', 'kk-KZ'],
  ['IL', 'Izraelis', 'Israel', 31.0, 34.9, 'שלום!', 'he-IL'],
  ['AE', 'JAE', 'United Arab Emirates', 23.4, 53.8, 'مرحبا!', 'ar-AE'],
  ['EG', 'Egiptas', 'Egypt', 26.8, 30.8, 'مرحبا!', 'ar-EG'],
  ['MA', 'Marokas', 'Morocco', 31.8, -7.1, 'مرحبا!', 'ar-MA'],
  ['NG', 'Nigerija', 'Nigeria', 9.1, 8.7, 'Hello!', 'en-NG'],
  ['KE', 'Kenija', 'Kenya', 0.0, 37.9, 'Jambo!', 'sw-KE'],
  ['ZA', 'Pietų Afrika', 'South Africa', -30.6, 22.9, 'Sawubona!', 'zu-ZA'],
  ['IN', 'Indija', 'India', 20.6, 79.0, 'नमस्ते!', 'hi-IN'],
  ['PK', 'Pakistanas', 'Pakistan', 30.4, 69.3, 'السلام علیکم!', 'ur-PK'],
  ['CN', 'Kinija', 'China', 35.9, 104.2, '你好!', 'zh-CN'],
  ['JP', 'Japonija', 'Japan', 36.2, 138.3, 'こんにちは!', 'ja-JP'],
  ['KR', 'Pietų Korėja', 'South Korea', 35.9, 127.8, '안녕하세요!', 'ko-KR'],
  ['VN', 'Vietnamas', 'Vietnam', 14.1, 108.3, 'Xin chào!', 'vi-VN'],
  ['TH', 'Tailandas', 'Thailand', 15.9, 101.0, 'สวัสดี!', 'th-TH'],
  ['PH', 'Filipinai', 'Philippines', 12.9, 121.8, 'Kumusta!', 'fil-PH'],
  ['ID', 'Indonezija', 'Indonesia', -0.8, 113.9, 'Halo!', 'id-ID'],
  ['SG', 'Singapūras', 'Singapore', 1.35, 103.8, 'Hello!', 'en-SG'],
  ['AU', 'Australija', 'Australia', -25.3, 133.8, 'G\'day!', 'en-AU'],
  ['NZ', 'Naujoji Zelandija', 'New Zealand', -40.9, 174.9, 'Kia ora!', 'en-NZ'],
  ['CA', 'Kanada', 'Canada', 56.1, -106.3, 'Hello! Bonjour!', 'en-CA'],
  ['MX', 'Meksika', 'Mexico', 23.6, -102.6, '¡Hola!', 'es-MX'],
  ['BR', 'Brazilija', 'Brazil', -14.2, -51.9, 'Olá!', 'pt-BR'],
  ['AR', 'Argentina', 'Argentina', -38.4, -63.6, '¡Hola!', 'es-AR'],
  ['CL', 'Čilė', 'Chile', -35.7, -71.5, '¡Hola!', 'es-CL'],
  ['CO', 'Kolumbija', 'Colombia', 4.6, -74.3, '¡Hola!', 'es-CO'],
  ['PE', 'Peru', 'Peru', -9.2, -75.0, '¡Hola!', 'es-PE']
];
// Countries with more than one main language greet in each of them.
const MULTI = {
  BE: [['Hallo!', 'nl-BE'], ['Bonjour!', 'fr-BE']],
  CH: [['Grüezi!', 'de-CH'], ['Bonjour!', 'fr-CH'], ['Ciao!', 'it-CH']],
  CA: [['Hello!', 'en-CA'], ['Bonjour!', 'fr-CA']]
};
// Every ISO 3166-1 country and territory: code + approximate centre (lat,lng), so any of them
// can be pinned. Names come from the browser in Lithuanian and English (Intl.DisplayNames).
const CENTROIDS =
  'AD42.5,1.6;AE23.4,53.8;AF33.9,67.7;AG17.1,-61.8;AI18.2,-63.1;AL41.2,20.2;AM40.1,45;AO-11.2,17.9;AQ-75.3,-0.1;AR-38.4,-63.6;' +
  'AS-14.3,-170.1;AT47.5,14.6;AU-25.3,133.8;AW12.5,-70;AX60.2,20;AZ40.1,47.6;BA43.9,17.7;BB13.2,-59.5;BD23.7,90.4;BE50.5,4.5;' +
  'BF12.2,-1.6;BG42.7,25.5;BH25.9,50.6;BI-3.4,29.9;BJ9.3,2.3;BL17.9,-62.8;BM32.3,-64.8;BN4.5,114.7;BO-16.3,-63.6;BQ12.2,-68.3;' +
  'BR-14.2,-51.9;BS25,-77.4;BT27.5,90.4;BV-54.4,3.4;BW-22.3,24.7;BY53.7,28;BZ17.2,-88.5;CA56.1,-106.3;CC-12.2,96.9;CD-4,21.8;' +
  'CF6.6,20.9;CG-0.2,15.8;CH46.8,8.2;CI7.5,-5.5;CK-21.2,-159.8;CL-35.7,-71.5;CM7.4,12.4;CN35.9,104.2;CO4.6,-74.3;CR9.7,-83.8;' +
  'CU21.5,-77.8;CV16,-24;CW12.2,-69;CX-10.4,105.7;CY35.1,33.4;CZ49.8,15.5;DE51.2,10.5;DJ11.8,42.6;DK56.3,9.5;DM15.4,-61.4;' +
  'DO18.7,-70.2;DZ28,1.7;EC-1.8,-78.2;EE58.6,25;EG26.8,30.8;EH24.2,-12.9;ER15.2,39.8;ES40.5,-3.7;ET9.1,40.5;FI61.9,25.7;' +
  'FJ-16.6,179.4;FK-51.8,-59.5;FM7.4,150.6;FO61.9,-6.9;FR46.2,2.2;GA-0.8,11.6;GB55.4,-3.4;GD12.1,-61.7;GE42.3,43.4;GF3.9,-53.1;' +
  'GG49.5,-2.6;GH7.9,-1;GI36.1,-5.3;GL71.7,-42.6;GM13.4,-15.3;GN9.9,-9.7;GP16.3,-61.6;GQ1.7,10.3;GR39.1,21.8;GS-54.4,-36.6;' +
  'GT15.8,-90.2;GU13.4,144.8;GW11.8,-15.2;GY4.9,-58.9;HK22.4,114.1;HM-53.1,73.5;HN15.2,-86.2;HR45.1,15.2;HT19,-72.3;HU47.2,19.5;' +
  'ID-0.8,113.9;IE53.4,-8.2;IL31,34.9;IM54.2,-4.5;IN20.6,79;IO-6.3,71.9;IQ33.2,43.7;IR32.4,53.7;IS65,-19;IT41.9,12.6;' +
  'JE49.2,-2.1;JM18.1,-77.3;JO30.6,36.2;JP36.2,138.3;KE0,37.9;KG41.2,74.8;KH12.6,105;KI-3.4,-168.7;KM-11.9,43.9;KN17.4,-62.8;' +
  'KP40.3,127.5;KR35.9,127.8;KW29.3,47.5;KY19.5,-80.6;KZ48,66.9;LA19.9,102.5;LB33.9,35.9;LC13.9,-61;LI47.2,9.6;LK7.9,80.8;' +
  'LR6.4,-9.4;LS-29.6,28.2;LT55.2,23.9;LU49.8,6.1;LV56.9,24.6;LY26.3,17.2;MA31.8,-7.1;MC43.7,7.4;MD47.4,28.4;ME42.7,19.4;' +
  'MF18.1,-63.1;MG-18.8,47;MH7.1,171.2;MK41.6,21.7;ML17.6,-4;MM21.9,96;MN46.9,103.8;MO22.2,113.5;MP17.3,145.4;MQ14.6,-61;' +
  'MR21,-10.9;MS16.7,-62.2;MT35.9,14.4;MU-20.3,57.6;MV3.2,73.2;MW-13.3,34.3;MX23.6,-102.6;MY4.2,102;MZ-18.7,35.5;NA-23,18.5;' +
  'NC-20.9,165.6;NE17.6,8.1;NF-29,168;NG9.1,8.7;NI12.9,-85.2;NL52.1,5.3;NO60.5,8.5;NP28.4,84.1;NR-0.5,166.9;NU-19.1,-169.9;' +
  'NZ-40.9,174.9;OM21.5,55.9;PA8.5,-80.8;PE-9.2,-75;PF-17.7,-149.4;PG-6.3,144;PH12.9,121.8;PK30.4,69.3;PL51.9,19.1;PM46.9,-56.3;' +
  'PN-24.7,-127.4;PR18.2,-66.6;PS31.9,35.2;PT39.4,-8.2;PW7.5,134.6;PY-23.4,-58.4;QA25.4,51.2;RE-21.1,55.5;RO45.9,25;RS44,21;' +
  'RU61.5,105.3;RW-1.9,29.9;SA23.9,45.1;SB-9.6,160.2;SC-4.7,55.5;SD12.9,30.2;SE60.1,18.6;SG1.35,103.8;SH-15.9,-5.7;SI46.2,15;' +
  'SJ77.6,23.7;SK48.7,19.7;SL8.5,-11.8;SM43.9,12.5;SN14.5,-14.5;SO5.2,46.2;SR3.9,-56;SS6.9,31.3;ST0.2,6.6;SV13.8,-88.9;' +
  'SX18,-63.1;SY34.8,39;SZ-26.5,31.5;TC21.7,-71.8;TD15.5,18.7;TF-49.3,69.3;TG8.6,0.8;TH15.9,101;TJ38.9,71.3;TK-9,-171.9;' +
  'TL-8.9,125.7;TM39,59.6;TN33.9,9.5;TO-21.2,-175.2;TR39,35.2;TT10.7,-61.2;TV-7.1,177.6;TW23.7,121;TZ-6.4,34.9;UA48.4,31.2;' +
  'UG1.4,32.3;UM19.3,166.6;US37.1,-95.7;UY-32.5,-55.8;UZ41.4,64.6;VA41.9,12.45;VC13,-61.3;VE6.4,-66.6;VG18.4,-64.6;VI18.3,-64.9;' +
  'VN14.1,108.3;VU-15.4,167;WF-13.8,-177.2;WS-13.8,-172.1;XK42.6,20.9;YE15.6,48.5;YT-12.8,45.2;ZA-30.6,22.9;ZM-13.1,27.8;ZW-19,29.2';
const CURATED = Object.fromEntries(COUNTRIES.map(c => [c[0], c]));
const dnCache = {};
// Browser name of a region in 'lt' or 'en', or null when this browser does not know it.
function regionName(code, lang) {
  try {
    if (!dnCache[lang]) dnCache[lang] = new Intl.DisplayNames([lang], { type: 'region' });
    const n = dnCache[lang].of(code);
    return n && n !== code ? n : null;
  } catch (e) { return null; }
}
// Same row shape as COUNTRIES; names, hello and speech language are null when not curated.
export const ALL = CENTROIDS.split(';').map(x => {
  const code = x.slice(0, 2), [lat, lng] = x.slice(2).split(',').map(Number);
  return CURATED[code] || [code, null, null, lat, lng, null, null];
}).filter(c => CURATED[c[0]] || regionName(c[0], 'en'));
const BY = Object.fromEntries(ALL.map(c => [c[0], c]));
const QUICK_EU = ['LT', 'LV', 'EE', 'PL', 'DE', 'IE', 'GB', 'US', 'UA', 'SE', 'FI', 'ES', 'IT', 'FR'];
// In US events mode the US button comes first.
const QUICK = US ? ['US'].concat(QUICK_EU.filter(c => c !== 'US')) : QUICK_EU;

export const flag = code => String.fromCodePoint(...[...code].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
const nameIn = (c, lang) => (lang === 'lt' ? c[1] : c[2]) || regionName(c[0], lang) || c[2] || c[0];
const name = c => nameIn(c, getLang());
const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- today's pins, this device only ----------
const KEY = 'neuron-demo-places-v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function readCounts() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && v.day === today() && v.c && typeof v.c === 'object') return v.c;
  } catch (e) { /* storage blocked or broken: start empty */ }
  return {};
}
let counts = readCounts();
function saveCounts() { try { localStorage.setItem(KEY, JSON.stringify({ day: today(), c: counts })); } catch (e) { /* memory only */ } }

// ---------- speech in the visitor's language, only with a LOCAL voice on this device ----------
// The greeting parts of a country: [[text, speech language], ...]. Countries without a curated
// hello get a plain "Labas!" / "Hello!" in the page language.
function hellos(c) {
  if (MULTI[c[0]]) return MULTI[c[0]];
  if (c[5]) return [[c[5], c[6]]];
  return [[t('places.helloFallback'), getLang() === 'lt' ? 'lt-LT' : 'en-US']];
}
// Speaks each part with its own local voice. Returns how many parts had a voice and how many not.
function sayHello(parts) {
  let spoke = 0, missing = 0;
  const can = 'speechSynthesis' in window;
  if (can && !isMuted()) { try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  parts.forEach(([text, bcp]) => {
    const v = can ? localVoices(bcp)[0] : null;
    if (!v) { missing++; return; }
    spoke++;
    if (isMuted()) return;
    try {
      const u = new SpeechSynthesisUtterance(text.replace(/[!¡]/g, ''));
      u.voice = v; u.lang = v.lang; u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) { /* ignore */ }
  });
  return { spoke, missing };
}

// ---------- the map: equirectangular, inline SVG, no library, no tiles ----------
const NS = 'http://www.w3.org/2000/svg';
const X = lng => lng + 180, Y = lat => 90 - lat;
function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
}
let lastPick = null;
function drawMap() {
  const svg = document.getElementById('worldMap');
  if (!svg) return;
  [...svg.querySelectorAll('g')].forEach(g => g.remove());
  const grid = el('g', { class: 'grat' }, svg);
  for (let lng = -180; lng <= 180; lng += 30) el('line', { x1: X(lng), y1: 10, x2: X(lng), y2: 150 }, grid);
  for (let lat = 60; lat >= -60; lat -= 30) el('line', { x1: 0, y1: Y(lat), x2: 360, y2: Y(lat), class: lat === 0 ? 'eq' : '' }, grid);
  const dots = el('g', { class: 'dots' }, svg);
  ALL.forEach(c => el('circle', { cx: X(c[4]), cy: Y(c[3]), r: 1.6 }, dots));
  const pins = el('g', { class: 'pins' }, svg);
  Object.entries(counts).sort((a, b) => a[1] - b[1]).forEach(([code, n]) => {
    const c = BY[code];
    if (!c) return;
    const g = el('g', { class: 'pin' + (code === lastPick ? ' new' : '') }, pins);
    el('circle', { cx: X(c[4]), cy: Y(c[3]), r: 3.4 + Math.min(4, Math.sqrt(n)) }, g);
    const right = X(c[4]) > 320;   // near the right edge: put the label on the left so it is not cut off
    const lab = el('text', { x: X(c[4]) + (right ? -6 : 6), y: Y(c[3]) - 4, 'text-anchor': right ? 'end' : 'start' }, g);
    lab.textContent = `${code} ${n}`;
  });
  const total = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  document.getElementById('mapCount').textContent = total.length
    ? t('places.count', { list: total.map(([code, n]) => `${flag(code)} ${n}`).join(' · ') })
    : t('places.countNone');
}

// ---------- picking a country ----------
function pick(code) {
  const c = BY[code];
  if (!c) return;
  counts[code] = (counts[code] || 0) + 1;
  saveCounts();
  lastPick = code;
  const box = document.getElementById('placesHello');
  box.innerHTML = '';
  const parts = hellos(c), curated = !!(MULTI[code] || c[5]);
  const big = document.createElement('b');
  parts.forEach(([text, bcp], i) => {
    if (i) big.append(' · ');
    const sp = document.createElement('span'); sp.textContent = text; sp.lang = bcp; big.append(sp);
  });
  const line = document.createElement('span');
  line.textContent = `${flag(code)} ${name(c)} · ${t(curated ? 'places.helloIn' : 'places.helloOurs')}`;
  box.append(big, line);
  const said = sayHello(parts);
  if (said.missing) { const n = document.createElement('small'); n.textContent = t('places.noVoice'); box.append(n); }
  box.hidden = false;
  drawMap();
  window.__lastPlace = { code, hello: parts.map(p => p[0]).join(' · '), spoke: said.spoke > 0, missing: said.missing };
}

function button(c) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn sm flag-btn'; b.dataset.country = c[0];
  b.textContent = `${flag(c[0])} ${name(c)}`;
  b.addEventListener('click', () => pick(c[0]));
  return b;
}
function renderQuick() {
  const q = document.getElementById('quickFlags');
  q.innerHTML = '';
  QUICK.forEach(code => q.append(button(BY[code])));
  const other = document.createElement('button');
  other.type = 'button'; other.className = 'btn sm flag-btn'; other.textContent = t('places.other');
  other.addEventListener('click', () => document.getElementById('placesSearch').focus());
  q.append(other);
}
function search(text) {
  const out = document.getElementById('placesResults'), msg = document.getElementById('placesMsg');
  out.innerHTML = ''; msg.hidden = true;
  const s = fold(text.trim());
  if (!s) return;
  const hits = ALL.filter(c => c[0].toLowerCase() === s || fold(nameIn(c, 'lt')).includes(s) || fold(nameIn(c, 'en')).includes(s))
    .sort((a, b) => (fold(name(a)).startsWith(s) ? 0 : 1) - (fold(name(b)).startsWith(s) ? 0 : 1)).slice(0, 8);
  if (!hits.length) { msg.textContent = t('places.noResults'); msg.hidden = false; return; }
  hits.forEach(c => out.append(button(c)));
}
const ALIAS = { usa: 'US', america: 'US', amerik: 'US', 'united states': 'US', uk: 'GB', england: 'GB', anglij: 'GB', britain: 'GB', britanij: 'GB',
  scotland: 'GB', skotij: 'GB', wales: 'GB', holland: 'NL', olandij: 'NL', ireland: 'IE', eire: 'IE', korea: 'KR', korej: 'KR', emirat: 'AE' };
function matchSpoken(alts) {
  for (const a of alts) {
    const s = fold(a);
    const al = Object.keys(ALIAS).find(k => new RegExp('\\b' + k + (k.length <= 4 ? '\\b' : '')).test(s));
    if (al) return ALIAS[al];
    const stem = w => w.slice(0, Math.max(4, w.length - 2));
    const c = COUNTRIES.find(c => s.includes(fold(c[1])) || s.includes(fold(c[2])) ||
      fold(c[1]).split(' ').every(w => s.includes(stem(w))));
    if (c) return c[0];
    const o = ALL.find(c => !CURATED[c[0]] && ['lt', 'en'].some(l => {
      const n = regionName(c[0], l);
      return n && n.length > 3 && (s.includes(fold(n)) || (l === 'lt' && fold(n).split(' ').every(w => s.includes(stem(w)))));
    }));
    if (o) return o[0];
  }
  return null;
}

// ---------- optional 🎤: only where the browser has speech recognition ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = false, armed = 0, armTimer = null;
const ARM_MS = 10000;
// Cloud speech: Chrome/Edge send the audio to Google, Safari to Apple. So EVERY listen starts
// with that notice and a second, deliberate tap ("OK, listen"). Never in class mode.
function micTap() {
  if (CLASS || !SR || listening) return;
  const msg = document.getElementById('placesMsg'), b = document.getElementById('placesMic');
  if (!armed || Date.now() - armed > ARM_MS) {
    armed = Date.now();
    msg.textContent = t('places.micNote'); msg.hidden = false;
    b.textContent = t('places.micGo');
    clearTimeout(armTimer);
    armTimer = setTimeout(() => { if (!listening) { armed = 0; b.textContent = t('places.mic'); } }, ARM_MS);
    return;
  }
  armed = 0; clearTimeout(armTimer);
  const rec = new SR();
  rec.lang = getLang() === 'lt' ? 'lt-LT' : 'en-US';
  rec.maxAlternatives = 3; rec.interimResults = false; rec.continuous = false;
  rec.onstart = () => { listening = true; b.textContent = t('places.micListening'); };
  rec.onend = () => { listening = false; b.textContent = t('places.mic'); };
  rec.onerror = e => { msg.textContent = t('mic.error', { err: e.error || 'error' }); msg.hidden = false; };
  rec.onresult = e => {
    const alts = [...e.results[0]].map(a => a.transcript);
    const code = matchSpoken(alts);
    if (code) pick(code);
    else { msg.textContent = t('places.notHeard', { t: alts[0] || '' }); msg.hidden = false; }
  };
  try { rec.start(); } catch (e) { msg.textContent = t('mic.error', { err: e.message || 'start' }); msg.hidden = false; }
}

// ---------- wiring ----------
export function renderPlaces() {
  if (!document.getElementById('placesSheet')) return;
  renderQuick();
  search(document.getElementById('placesSearch').value);
  const mic = document.getElementById('placesMic');
  mic.hidden = !SR || CLASS;
  if (!listening) mic.textContent = t(armed ? 'places.micGo' : 'places.mic');
  drawMap();
}
export function initPlaces() {
  const input = document.getElementById('placesSearch');
  if (!input) return;
  try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch (e) { /* voices load later */ }
  input.addEventListener('input', () => search(input.value));
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = document.querySelector('#placesResults .flag-btn');
    if (first) first.click();
  });
  document.getElementById('placesMic').addEventListener('click', micTap);
  document.getElementById('placesClear').addEventListener('click', () => {
    counts = {}; lastPick = null; saveCounts();
    document.getElementById('placesHello').hidden = true;
    drawMap();
  });
  renderPlaces();
}
