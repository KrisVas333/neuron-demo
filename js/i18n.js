// Neuron tech demo · all on-screen words in Lithuanian (default) and English.
// Rule: zero em dashes in any string. Ranges use an en dash.

export const DICT = {
  lt: {
    'meta.title': 'Neuron tech demo',
    'skip': 'Pereiti prie turinio',
    'top.brand': 'TECH DEMO',
    'top.mute': 'Išjungti garsą',
    'top.unmute': 'Įjungti garsą',
    'top.lang': 'Kalba',

    'start.kicker': 'AI tavo naršyklėje',
    'start.h1a': 'Neuronas mato, skaičiuoja ir piešia.',
    'start.h1b': 'Tiesiai tavo telefone.',
    'start.verdict': 'Įjunk kamerą: per 10 sekundžių pamatysi skeletus, žmonių skaičių, gestus, pirštus ir daiktus. Paskui leisk jam atspėti tave arba nutapyti kaip Monė.',
    'start.cam': '📷 Įjungti kamerą',
    'start.privacy': 'Viskas vyksta tavo įrenginyje. Vaizdas ir nuotraukos niekur nesiunčiami.',
    'start.privacyMore': 'Modeliai atsisiunčia į naršyklę (pirmą kartą apie 35 MB), o skaičiuoja tavo telefonas ar kompiuteris. Jokios analitikos, jokių slapukų.',
    'start.listen': '🔊 Paklausyk',
    'start.privBtn': '🔒 Kaip saugoma?',
    'start.f1': '🦴 Skeletai',
    'start.f2': '👥 Žmonės',
    'start.f3': '✋ Pirštai',
    'start.f4': '📦 Daiktai',
    'start.f5': '🎲 Atspėk mane',
    'start.f6': '🎨 Paveikslai',
    'start.https': '⚠️ Kamerai reikia saugaus ryšio. Atidaryk per https:// nuorodą.',
    'start.nocam': '⚠️ Kamera neįsijungė: {err}. Leisk kamerą naršyklės nustatymuose ir bandyk dar kartą.',
    'start.nocamApi': '⚠️ Ši naršyklė neduoda kameros. Pabandyk Safari (iPhone) arba Chrome.',
    'start.starting': '⏳ Jungiu kamerą…',

    'live.people': 'Žmonės',
    'live.fingers': 'Pirštai',
    'live.gesture': 'Gestas',
    'live.noGesture': 'nėra',
    'live.skeleton': '🦴 Skeletas',
    'live.objects': '📦 Daiktai',
    'live.hands': '✋ Rankos',
    'live.switch': '🔄 Kamera',
    'live.switchAria': 'Perjungti priekinę arba galinę kamerą',
    'live.models': 'Modeliai',
    'live.firstLoad': 'Pirmas įkrovimas sunkesnis (apie 35 MB), vėliau greičiau.',
    'live.person': 'Žmogus {n}',
    'live.sayLabel': 'Neuronas sako',

    'model.pose': 'Poza',
    'model.gesture': 'Gestai',
    'model.objects': 'Daiktai',
    'model.age': 'Amžius',
    'model.art': 'Dailė',
    'model.loading': '⏳ {name}',
    'model.ready': '✅ {name} {s} s',
    'model.fail': '⚠️ {name} neįsikrovė',
    'model.cpu': 'CPU',

    'act.standing': 'stovi',
    'act.sitting': 'sėdi',
    'act.handsUp': 'rankos aukštyn',
    'act.handUp': 'ranka pakelta',
    'act.jumping': 'šokinėja',
    'act.upper': 'matau tik viršų',

    'btn.intro': 'Prisistatyk',
    'btn.see': 'Ką matai?',
    'btn.guess': 'Atspėk mane',
    'btn.paint': 'Paveikslas',
    'btn.fingers': 'Pirštai',
    'btn.learn': 'Išmok',
    'btn.people': 'Žmonės',
    'btn.mic': 'Komanda',
    'btn.micListening': 'Klausau…',
    'btn.close': '✕ Uždaryti',

    'mic.note': '🎤 Balso komandas atpažįsta tavo naršyklė. Chrome tam gali siųsti garsą (ne vaizdą) į Google serverį. Bakstelk 🎤 dar kartą, kad klausyčiau. Sakyk: „atspėk mane“, „ką matai“, „nupiešk kaip Monė“, „pirštai“.',
    'mic.heard': 'Išgirdau: „{t}“',
    'mic.unknown': 'Išgirdau „{t}“, bet tokios komandos nežinau. Bandyk: „atspėk mane“, „ką matai“, „nupiešk kaip Monė“, „pirštai“.',
    'mic.error': '⚠️ Balso komanda nesuveikė ({err}). Mygtukai veikia visada.',

    'g.Thumb_Up': 'nykštys aukštyn',
    'g.Thumb_Down': 'nykštys žemyn',
    'g.Victory': 'pergalė',
    'g.Open_Palm': 'atviras delnas',
    'g.Closed_Fist': 'kumštis',
    'g.Pointing_Up': 'rodo aukštyn',
    'g.ILoveYou': 'myliu tave',

    'see.nobody': 'Nematau nė vieno žmogaus.',
    'see.people': 'Matau {n} {word}.',
    'see.person': 'Žmogus {n}: {act}.',
    'see.objects': 'Daiktai: {list}.',
    'see.noObjects': 'Daiktų rankose nematau.',
    'see.fingers': 'Rodomų pirštų: {n}.',
    'see.gesture': 'Gestas: {g}.',
    'see.fact': 'Ir prisimenu: {f}.',
    'see.loading': 'Dar kraunu modelius, palauk kelias sekundes.',
    'see.failed': '⚠️ Matymo modeliai neįsikrovė. Patikrink internetą ir perkrauk puslapį.',

    'fingers.say': 'Parodyk pirštus kamerai: skaičiuoju abi rankas iš karto. Dabar matau: {n}.',
    'intro.say': 'Labas! Aš Neuronas, dirbtinis intelektas, kurį sukūrė Kristijonas. Per tavo kamerą matau žmones, jų judesius, rankas ir daiktus. Viskas vyksta tik tavo telefone ar kompiuteryje. Paspausk mygtuką, ir parodysiu, ką moku.',
    'camOn.say': 'Kamera įjungta. Dabar tave matau ir sekiu tavo kūno taškus.',
    'privacy.say': 'Tavo vaizdas niekur nesiunčiamas. Viską skaičiuoja tavo įrenginys, o lyties ir tautybės aš nespėju.',
    'events.say': 'Renginiuose galiu skaičiuoti žmones, pasitikti svečius prie stendo, piešti jų portretus ir leisti balsuoti rankų gestais. Lietuviškai ir angliškai.',
    'people.say.kris': 'Kristijonas Vasiliauskas. Robotikos Akademijos, ExoClass ir BrAIn Club įkūrėjas. Jis mane ir sukūrė.',
    'people.say.dziugas': 'Džiugas Lukas Eidukas. Robotikos Akademijos ir ExoClass bendraįkūrėjas. Jo šūkis: Star Trek, ne Black Mirror.',
    'people.say.aurimas': 'Aurimas Kamantauskas. Dirba renginių industrijoje. Šitas demo sukurtas būtent jam.',

    'guess.title': '🎲 Atspėk mane',
    'guess.countdown': 'Žiūrėk į kamerą',
    'guess.age': 'Amžius',
    'guess.ageVal': '{lo}–{hi} m.',
    'guess.noFace': 'veido nematau',
    'guess.ageOff': 'amžiaus modelis neįsikrovė',
    'guess.colours': 'Drabužių spalvos',
    'guess.coloursFrame': 'Spalvos kadre',
    'guess.fav': 'Mėgstama spalva',
    'guess.favNote': '(spėju iš drabužių)',
    'guess.favNoteFrame': '(spėju iš kadro)',
    'guess.style': 'Stilius',
    'guess.robot': 'Koks robotas būtum',
    'guess.animal': 'Koks gyvūnas būtum',
    'guess.horo': 'Horoskopas',
    'guess.horoNote': 'tik žaidimui',
    'guess.now': 'Dabar rodai',
    'guess.fingersN': '✋ {n}',
    'guess.hold': 'Rankose',
    'guess.holdNone': 'nieko nematau',
    'guess.nobody': '🙈 Nematau žmogaus. Atsistok priešais kamerą, kad matyčiau pečius, ir bandyk dar kartą. Kol kas spėju iš kadro.',
    'guess.noPose': '⚠️ Pozos modelis neįsikrovė, todėl žmogaus nematau. Spėju iš kadro.',
    'guess.footer': 'Tik žaidimas · lyties ir tautybės nespėja · niekas neišsaugoma',
    'guess.again': '🎲 Dar kartą',
    'guess.speak': 'Spėju: {age}. Mėgstama spalva {fav}. Stilius {style}. Būtum robotas {robot} ir gyvūnas {animal}.',
    'guess.speakAge': 'nuo {lo} iki {hi} metų',
    'guess.speakNoAge': 'amžiaus nespėju',

    'paint.title': '🎨 Nutapyk mane kaip…',
    'paint.hint': 'Pasirink dailininką. Nuotrauka bus iš kameros kadro, viskas tapoma tavo įrenginyje.',
    'paint.loadModel': '⏳ Kraunu dailės modelį (pirmą kartą apie 20 MB, gali užtrukti iki minutės)…',
    'paint.loadStyle': '⏳ Kraunu paveikslą…',
    'paint.painting': '🖌 Tapau… ({size} px)',
    'paint.done': '✅ Nutapyta per {s} s.',
    'paint.fail': '⚠️ Dailės modelis neįsikrovė šiame įrenginyje. Kitos funkcijos veikia.',
    'paint.styleFail': '⚠️ Paveikslas „{w}“ neįsikrovė. Pabandyk kitą dailininką.',
    'paint.before': 'Prieš',
    'paint.after': 'Po',
    'paint.save': '💾 Išsaugoti',
    'paint.again': '🔁 Kitas dailininkas',
    'paint.busy': 'Jau tapau, palauk.',

    'art.michelangelo': 'Mikelandželas',
    'art.monet': 'Monė',
    'art.van_gogh': 'Van Gogas',
    'art.ciurlionis': 'M. K. Čiurlionis',
    'art.klimt': 'Klimtas',
    'work.michelangelo': 'Adomo sukūrimas',
    'work.monet': 'Impresija. Saulėtekis',
    'work.van_gogh': 'Žvaigždėta naktis',
    'work.ciurlionis': 'Jūros sonata. Finalas',
    'work.klimt': 'Bučinys',

    'learn.title': '🧠 Išmok apie mane',
    'learn.label': 'Vienas faktas apie tave',
    'learn.ph': 'Pvz.: mėgstu kavą su pienu',
    'learn.save': '💾 Įsiminti',
    'learn.known': 'Ką apie tave žinau',
    'learn.empty': 'Dar nieko. Parašyk vieną faktą.',
    'learn.forget': '🗑 Pamiršti viską',
    'learn.note': 'Saugoma tik šioje naršyklėje (localStorage), niekur nesiunčiama.',
    'learn.saved': 'Įsiminiau: {f}',
    'learn.forgot': 'Pamiršau viską.',
    'learn.noStore': '⚠️ Ši naršyklė neleidžia saugoti (privatus režimas?). Prisiminsiu tik iki puslapio uždarymo.',

    'people.h': '👥 Žmonės',
    'people.kris.role': 'Robotikos Akademijos, ExoClass ir BrAIn Club įkūrėjas · Sukūrė Neuroną',
    'people.dziugas.role': 'Robotikos Akademijos ir ExoClass bendraįkūrėjas · šūkis „Star Trek, ne Black Mirror“',
    'people.aurimas.role': 'Renginių industrija · šitas demo sukurtas jam',
    'people.listen': '🔊 Paklausyk',

    'events.h': '🎪 Renginiams',
    'events.1': '👥 Gyvai skaičiuoja žmones prie stendo ar salėje.',
    'events.2': '🎲 Ledlaužis prie stendo: „Atspėk mane“ per 3 sekundes.',
    'events.3': '🎨 Nutapo svečius kaip Monė ar Čiurlionis: nuotrauka išsinešti.',
    'events.4': '✋ Balsavimas gestais: pirštai ir 👍 vietoj popierinių anketų.',
    'events.5': '🌐 Dvi kalbos: lietuvių ir anglų, perjungiama bet kada.',
    'events.6': '🔒 Viskas įrenginyje: jokių serverių, jokių įkeltų veidų.',
    'events.full': 'Pilna versija su kamera, kuri sukasi, balsu per garsiakalbį ir AI smegenimis: Neuron Home.',

    'foot.art': '🎨 Paveikslai: Wikimedia Commons, viešasis domenas. Įkeliami tik tada, kai pasirenki dailininką.',
    'foot.libs': '🧰 Bibliotekos:',
    'foot.disclaimer': '⚗️ AI · eksperimentinis · gali klysti · nemokamas · grįžtamasis ryšys laukiamas',
    'foot.feedback': 'Radai klaidą? Parašyk:',
    'foot.made': 'Sukūrė Kristijonas Vasiliauskas · 2026-11-30',
    'foot.privacy': '🔒 Jokios analitikos, jokių slapukų, jokių sekiklių: tai kameros puslapis, todėl tyčia.',

    'aria.features': 'Ką moka',
    'aria.actions': 'Veiksmai',
    'noscript': 'Šiam demo reikia JavaScript.'
  },

  en: {
    'meta.title': 'Neuron tech demo',
    'skip': 'Skip to content',
    'top.brand': 'TECH DEMO',
    'top.mute': 'Mute sound',
    'top.unmute': 'Turn sound on',
    'top.lang': 'Language',

    'start.kicker': 'AI in your browser',
    'start.h1a': 'Neuron sees, counts and paints.',
    'start.h1b': 'Right on your phone.',
    'start.verdict': 'Turn on the camera: in 10 seconds you will see skeletons, a people count, gestures, fingers and objects. Then let it guess you or paint you like Monet.',
    'start.cam': '📷 Turn on the camera',
    'start.privacy': 'Everything runs on your device. Video and photos are never sent anywhere.',
    'start.privacyMore': 'The models download into your browser (about 35 MB the first time) and your phone or computer does the maths. No analytics, no cookies.',
    'start.listen': '🔊 Listen',
    'start.privBtn': '🔒 How is it private?',
    'start.f1': '🦴 Skeletons',
    'start.f2': '👥 People',
    'start.f3': '✋ Fingers',
    'start.f4': '📦 Objects',
    'start.f5': '🎲 Guess me',
    'start.f6': '🎨 Paintings',
    'start.https': '⚠️ The camera needs a secure connection. Open the https:// link.',
    'start.nocam': '⚠️ The camera did not start: {err}. Allow the camera in your browser settings and try again.',
    'start.nocamApi': '⚠️ This browser does not offer a camera. Try Safari (iPhone) or Chrome.',
    'start.starting': '⏳ Starting the camera…',

    'live.people': 'People',
    'live.fingers': 'Fingers',
    'live.gesture': 'Gesture',
    'live.noGesture': 'none',
    'live.skeleton': '🦴 Skeleton',
    'live.objects': '📦 Objects',
    'live.hands': '✋ Hands',
    'live.switch': '🔄 Camera',
    'live.switchAria': 'Switch between front and back camera',
    'live.models': 'Models',
    'live.firstLoad': 'The first load is heavier (about 35 MB), later it is faster.',
    'live.person': 'Person {n}',
    'live.sayLabel': 'Neuron says',

    'model.pose': 'Pose',
    'model.gesture': 'Gestures',
    'model.objects': 'Objects',
    'model.age': 'Age',
    'model.art': 'Art',
    'model.loading': '⏳ {name}',
    'model.ready': '✅ {name} {s} s',
    'model.fail': '⚠️ {name} didn\'t load',
    'model.cpu': 'CPU',

    'act.standing': 'standing',
    'act.sitting': 'sitting',
    'act.handsUp': 'hands up',
    'act.handUp': 'hand raised',
    'act.jumping': 'jumping',
    'act.upper': 'upper body',

    'btn.intro': 'Introduce yourself',
    'btn.see': 'What do you see?',
    'btn.guess': 'Guess me',
    'btn.paint': 'Painting',
    'btn.fingers': 'Fingers',
    'btn.learn': 'Learn',
    'btn.people': 'People',
    'btn.mic': 'Command',
    'btn.micListening': 'Listening…',
    'btn.close': '✕ Close',

    'mic.note': '🎤 Your browser recognises voice commands. Chrome may send the audio (not the video) to a Google server for this. Tap 🎤 again to start listening. Say: "guess me", "what do you see", "paint me like Monet", "fingers".',
    'mic.heard': 'I heard: "{t}"',
    'mic.unknown': 'I heard "{t}", but I don\'t know that command. Try: "guess me", "what do you see", "paint me like Monet", "fingers".',
    'mic.error': '⚠️ The voice command did not work ({err}). The buttons always work.',

    'g.Thumb_Up': 'thumbs up',
    'g.Thumb_Down': 'thumbs down',
    'g.Victory': 'victory',
    'g.Open_Palm': 'open palm',
    'g.Closed_Fist': 'fist',
    'g.Pointing_Up': 'pointing up',
    'g.ILoveYou': 'I love you',

    'see.nobody': 'I can\'t see anyone.',
    'see.people': 'I see {n} {word}.',
    'see.person': 'Person {n}: {act}.',
    'see.objects': 'Objects: {list}.',
    'see.noObjects': 'I can\'t spot anything in hands.',
    'see.fingers': 'Fingers up: {n}.',
    'see.gesture': 'Gesture: {g}.',
    'see.fact': 'And I remember: {f}.',
    'see.loading': 'Still loading the models, give me a few seconds.',
    'see.failed': "⚠️ The vision models didn't load. Check the internet connection and reload the page.",

    'fingers.say': 'Show your fingers to the camera: I count both hands at once. Right now I see: {n}.',
    'intro.say': 'Hi! I\'m Neuron, an artificial intelligence built by Kristijonas. Through your camera I see people, how they move, their hands and what they hold. Everything runs only on your phone or computer. Press a button and I\'ll show you what I can do.',
    'camOn.say': 'The camera is on. I can see you now, and I\'m tracking your body points.',
    'privacy.say': 'Your image is never sent anywhere. Your own device does all the work, and I never guess gender or ethnicity.',
    'events.say': 'At events I can count people, greet guests at a stand, paint their portraits and run polls with hand gestures. In Lithuanian and English.',
    'people.say.kris': 'Kristijonas Vasiliauskas. Founder of Robotikos Akademija, ExoClass and BrAIn Club. He built me.',
    'people.say.dziugas': 'Džiugas Lukas Eidukas. Co-founder of Robotikos Akademija and ExoClass. His motto: Star Trek, not Black Mirror.',
    'people.say.aurimas': 'Aurimas Kamantauskas. He works in the events industry. This demo was made for him.',

    'guess.title': '🎲 Guess me',
    'guess.countdown': 'Look at the camera',
    'guess.age': 'Age',
    'guess.ageVal': '{lo}–{hi}',
    'guess.noFace': 'no face found',
    'guess.ageOff': 'the age model did not load',
    'guess.colours': 'Clothing colours',
    'guess.coloursFrame': 'Colours in the frame',
    'guess.fav': 'Favourite colour',
    'guess.favNote': '(a guess from your clothes)',
    'guess.favNoteFrame': '(a guess from the frame)',
    'guess.style': 'Style',
    'guess.robot': 'The robot you would be',
    'guess.animal': 'The animal you would be',
    'guess.horo': 'Horoscope',
    'guess.horoNote': 'just for fun',
    'guess.now': 'Showing now',
    'guess.fingersN': '✋ {n}',
    'guess.hold': 'In your hands',
    'guess.holdNone': 'nothing I can spot',
    'guess.nobody': '🙈 I can\'t see a person. Stand in front of the camera so I can see your shoulders, then try again. For now I am guessing from the frame.',
    'guess.noPose': "⚠️ The pose model didn't load, so I can't see people. Guessing from the frame.",
    'guess.footer': 'Just a game · it never guesses sex or ethnicity · nothing is saved',
    'guess.again': '🎲 Again',
    'guess.speak': 'My guess: {age}. Favourite colour {fav}. Style {style}. You would be the robot {robot} and the animal {animal}.',
    'guess.speakAge': '{lo} to {hi} years old',
    'guess.speakNoAge': 'no age guess',

    'paint.title': '🎨 Paint me like…',
    'paint.hint': 'Pick an artist. The photo comes from the camera frame and everything is painted on your device.',
    'paint.loadModel': '⏳ Loading the art model (about 20 MB the first time, it can take up to a minute)…',
    'paint.loadStyle': '⏳ Loading the painting…',
    'paint.painting': '🖌 Painting… ({size} px)',
    'paint.done': '✅ Painted in {s} s.',
    'paint.fail': '⚠️ The art model didn\'t load on this device. Everything else still works.',
    'paint.styleFail': '⚠️ The painting "{w}" didn\'t load. Try another artist.',
    'paint.before': 'Before',
    'paint.after': 'After',
    'paint.save': '💾 Save',
    'paint.again': '🔁 Another artist',
    'paint.busy': 'Already painting, hold on.',

    'art.michelangelo': 'Michelangelo',
    'art.monet': 'Monet',
    'art.van_gogh': 'Van Gogh',
    'art.ciurlionis': 'M. K. Čiurlionis',
    'art.klimt': 'Klimt',
    'work.michelangelo': 'The Creation of Adam',
    'work.monet': 'Impression, Sunrise',
    'work.van_gogh': 'The Starry Night',
    'work.ciurlionis': 'Sonata of the Sea. Finale',
    'work.klimt': 'The Kiss',

    'learn.title': '🧠 Teach me about you',
    'learn.label': 'One fact about you',
    'learn.ph': 'e.g. I like coffee with milk',
    'learn.save': '💾 Remember',
    'learn.known': 'What I know about you',
    'learn.empty': 'Nothing yet. Write one fact.',
    'learn.forget': '🗑 Forget everything',
    'learn.note': 'Saved only in this browser (localStorage), never sent anywhere.',
    'learn.saved': 'Remembered: {f}',
    'learn.forgot': 'I forgot everything.',
    'learn.noStore': '⚠️ This browser does not allow saving (private mode?). I will remember only until the page closes.',

    'people.h': '👥 People',
    'people.kris.role': 'Founder of Robotikos Akademija, ExoClass and BrAIn Club · built Neuron',
    'people.dziugas.role': 'Co-founder of Robotikos Akademija and ExoClass · motto "Star Trek, not Black Mirror"',
    'people.aurimas.role': 'Events industry · this demo was made for him',
    'people.listen': '🔊 Listen',

    'events.h': '🎪 For events',
    'events.1': '👥 Counts people at a stand or in a room, live.',
    'events.2': '🎲 Ice-breaker at a stand: "Guess me" in 3 seconds.',
    'events.3': '🎨 Paints guests like Monet or Čiurlionis: a photo to take home.',
    'events.4': '✋ Gesture polls: fingers and 👍 instead of paper forms.',
    'events.5': '🌐 Two languages: Lithuanian and English, switch any time.',
    'events.6': '🔒 All on-device: no servers, no uploaded faces.',
    'events.full': 'The full version, with a camera that turns, a voice through a speaker and an AI brain: Neuron Home.',

    'foot.art': '🎨 Paintings: Wikimedia Commons, public domain. They load only when you pick an artist.',
    'foot.libs': '🧰 Libraries:',
    'foot.disclaimer': '⚗️ AI · experimental · can be wrong · free · feedback welcome',
    'foot.feedback': 'Found a mistake? Write to:',
    'foot.made': 'Made by Kristijonas Vasiliauskas · 2026-11-30',
    'foot.privacy': '🔒 No analytics, no cookies, no trackers: this is a camera page, so that is on purpose.',

    'aria.features': 'What it can do',
    'aria.actions': 'Actions',
    'noscript': 'This demo needs JavaScript.'
  }
};

// Lithuanian nouns change with the number: 1 žmogų, 2 žmones, 10 žmonių.
export function ltPlural(n, one, few, many) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return one;
  if (a >= 2 && a <= 9 && (b < 12 || b > 19)) return few;
  return many;
}

let current = 'lt';
const listeners = [];

export function getLang() { return current; }

export function t(key, vars) {
  let s = (DICT[current] && DICT[current][key]);
  if (s === undefined) s = DICT.lt[key];
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  return s;
}

export function onLang(fn) { listeners.push(fn); }

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
  root.querySelectorAll('[data-i-ph]').forEach(el => { el.setAttribute('placeholder', t(el.dataset.iPh)); });
  root.querySelectorAll('[data-i-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.iAria)); });
}

export function setLang(lang) {
  current = (lang === 'en') ? 'en' : 'lt';
  document.documentElement.lang = current;
  document.title = t('meta.title');
  applyStatic();
  try { localStorage.setItem('neuron-demo-lang', current); } catch (e) { /* private mode: fine */ }
  listeners.forEach(fn => { try { fn(current); } catch (e) { console.warn(e); } });
}

export function initialLang() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'lt') return q;
  } catch (e) { /* ignore */ }
  try {
    const s = localStorage.getItem('neuron-demo-lang');
    if (s === 'en' || s === 'lt') return s;
  } catch (e) { /* ignore */ }
  return 'lt';
}
