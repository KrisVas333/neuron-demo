# Neuron tech demo

🇱🇹 [Lietuviškai](#lietuviškai) · 🇬🇧 [English](#english)

```
 📱 your phone / 💻 your laptop
 ┌─────────────────────────────────────────────┐
 │  📷 camera ──► 🧠 AI models (in the browser) │
 │                  │                          │
 │                  ▼                          │
 │   🦴 skeletons · 👥 people · ✋ fingers      │
 │   📦 objects · 🎲 guess me · 🎨 paintings    │
 └─────────────────────────────────────────────┘
        ✖ nothing goes to a server ✖
```

---

## Lietuviškai

### Kas tai?
Viešas tech demo vienu puslapiu. Įjungi kamerą ir per 10 sekundžių matai:
- 🦴 **skeletus** ant žmonių (iki 4 žmonių) ir ką jie daro: stovi, sėdi, rankos aukštyn, šokinėja
- 👥 **žmonių skaičių**
- ✋ **pirštų skaičių** (abi rankos) ir 👍 **gestus**
- 📦 **daiktus** rankose: telefonas, puodelis, butelis, knyga…
- 🎲 **„Atspėk mane“**: didelis amžiaus skaičius (~47 ir intervalas), lytis (spėjimas su tikimybe), veido išraiška, drabužių spalvos, stilius, koks robotas ir gyvūnas būtum, žaidimo horoskopas
- 🙂 **veidas**: veido tinklelis (478 taškai), šypsena, mirksėjimas, pakelti antakiai, atvira burna, galvos pasukimas; gyvi lustai 🎂 ~amžius, 🚻 lytis, 😊 išraiška
- 🎙️ **balso tonas** (tik paspaudus): garsumas, aukštis (Hz), aukščio kaita per 3 s, kalbi ar tyli
- 🎨 **paveikslas**: tavo nuotrauka kaip Mikelandželo, Monė, Van Gogo, Čiurlionio ar Klimto
- 🧠 **„Išmok“**: parašai faktą apie save, jis lieka tik tavo naršyklėje (klasės režime tik iki puslapio uždarymo)
- 🌍 **„Iš kur tu?“**: šalį bakstelėji (arba pasakai) pats, Neuronas pasisveikina tos šalies kalba (Belgija: olandiškai ir prancūziškai, Šveicarija: vokiškai, prancūziškai ir itališkai) ir įsmeigia smeigtuką žemėlapyje. Galima rasti bet kurią pasaulio šalį (pavadinimus LT/EN duoda naršyklė); kur pasisveikinimo dar nemokame, sakome „Labas!“. Šiandienos skaičiai lieka tik šiame įrenginyje, „🗑 Išvalyti“ juos ištrina. **Šalį pasakai pats. Neuronas jos nespėja iš veido.**
- 🧳 **„Stiliaus pasas“**: miestas pagal drabužių spalvas ir stilių. 14 miestų penkiuose žemynuose (Kopenhaga, Seulas, Tokijas, Niujorkas, Sidnėjus, Rio, Mumbajus, Lagosas, Barselona, Meksikas, Paryžius, Milanas, Marakešas, Vilnius); kiekvienai spalvų šeimai 2–3 miestai, o miestą parenka pastovus atsitiktinumas iš drabužių spalvų. Tik iš drabužių: ne iš veido, odos ar plaukų. **Smėlio, rudi ir oranžiniai tonai ignoruojami, kad oda niekada neįsiskaičiuotų.** Kiekvienas rezultatas yra komplimentas.
- 🔊 kalba lietuviškai ir angliškai, LT/EN jungiklis visada viršuje, net virš atidaryto lango

### Kaip atidaryti telefone
1. Atidaryk nuorodą (būtinai **https://**).
2. Spausk **📷 Įjungti kamerą** ir leisk naršyklei naudoti kamerą.
3. Palauk 5–15 s, kol pirmą kartą atsisiųs modeliai (apie 40 MB).
4. Pamojuok, parodyk pirštus, spausk 🎲 arba 🎨.

Veikia: iPhone (Safari), Android (Chrome), Mac ir Windows (Chrome, Edge, Safari).

### Kur kas vyksta
| Kas | Kur skaičiuojama | Iš kur atsisiunčiama |
|---|---|---|
| Kamera, skeletai, gestai, daiktai | 📱 tavo įrenginyje | MediaPipe modeliai: storage.googleapis.com, cdn.jsdelivr.net |
| Veido tinklelis, šypsena, mirksėjimas | 📱 tavo įrenginyje | MediaPipe FaceLandmarker: storage.googleapis.com |
| Amžius, lytis, veido išraiška | 📱 tavo įrenginyje | face-api: cdn.jsdelivr.net |
| Balso tonas | 📱 tavo įrenginyje (Web Audio) | nieko: mikrofonas atidaromas tik paspaudus, garsas neįrašomas |
| Paveikslai | 📱 tavo įrenginyje | Magenta modelis: storage.googleapis.com · paveikslai: upload.wikimedia.org |
| Balso įrašai | 📱 tavo įrenginyje | šis puslapis (`audio/`) |
| „Išmok“ faktai | 📱 tik ši naršyklė (localStorage); klasėje tik atmintis | niekur |
| Naršyklės balsas (dinaminiai sakiniai) | 📱 tik vietiniai įrenginio balsai | nieko; nėra vietinio balso = tekstas su 🔇 pastaba |
| 🎤 balso komandos, „Pasakyk šalį“ | ☁️ Google (Chrome/Edge) arba Apple (Safari) | tik paspaudus 🎤 ir „Gerai, klausyk“; klasėje nėra |
| Šriftai | | cdn.jsdelivr.net (@fontsource), ne Google Fonts |

### Privatumas
- **Vaizdas niekur nesiunčiamas. Balsas lieka čia, nebent pats paspaudi 🎤.** Nuotraukos irgi niekur nesiunčiamos. Puslapio saugumo taisyklė (Content-Security-Policy) leidžia jam kalbėtis tik su adresais, iš kurių atsisiunčiami modeliai, ir su anoniminiu skaitikliu (Umami).
- **Tik anoniminiai skaičiai:** kiek kartų puslapis atidarytas ir kurie mygtukai paspausti (Umami, be slapukų). **Jokių** sesijų įrašų, jokių slapukų, jokio Clarity: prieš kamerą gali stovėti bet kokio amžiaus žmonės. Kameros vaizdas į skaičius nepatenka.
- Amžius ir lytis rodomi kaip žaidimo spėjimas su tikimybe; jei tikimybė mažesnė nei 75 %, rašo „nesu tikras“. Niekas neišsaugoma.
- **Sutikimas galioja vienam žmogui.** Jis laikomas tik atmintyje (ne sessionStorage, ne localStorage, ne slapuke): perkrovus puslapį klausiama iš naujo. Kai 8 s nematau veido, sutikimas baigiasi, visi veido rodmenys (amžiaus istorija, lytis, išraiška, tinklelis) išvalomi, veido modeliai sustoja, o kitas žmogus gauna sutikimo langą.
- **Vienas žmogus vienu metu.** Skaitomas tik didžiausias veidas; jei kadre atsiranda antras panašaus dydžio veidas, rodoma „Vienas žmogus vienu metu“ ir veido nespėjama, kol kadre lieka vienas. Veido tinklelis skaito tik vieną veidą.
- **Vaikų apsauga su atsarga:** bet kuris amžiaus rodmuo < 18 iškart nuvalo amžiaus istoriją; lytis ir išraiška skaičiuojamos tik tame pačiame skaityme, kurio amžius ≥ 18. Jau rodomi lyties ar išraiškos lustai dingsta iškart.
- **Oda, plaukai ir barzda nevaldo rezultatų.** Spalvos skaitomos tik nuo 35 % atstumo tarp pečių ir klubų (žemiau kaklo ir barzdos), rankos išmaskuojamos, o smėlio, rudi ir oranžiniai tonai (taip pat kreminė, chaki, persikinė ir koralinė) ignoruojami, kad oda niekada nebūtų skaičiuojama. Tokių spalvų viršus gauna vieną fiksuotą „šiltų tonų“ atsakymą. Žinoma spraga: tamsiausi odos atspalviai prastoje šviesoje kamerai atrodo kaip juodas audinys. Nematau pečių = „Atsitrauk, kad matyčiau pečius“; spėjimo iš kadro vidurio nebėra.
- Spaudinius ir logotipus ant drabužių skaito tik Neuron PC versija (Claude vision), ne šis naršyklės demo.
- **Tautybės nespėja niekada** (ES DI aktas, 5 str. 1 d. g p. draudžia tokį biometrinį skirstymą).
- **Veido išraiškų ir balso tono demonstracija renginiams. Nenaudoti mokyklose ir darbo vietose (ES DI aktas, 5 str.).** Rodo, kaip veidas *atrodo* ir kaip balsas skamba, ne ką žmogus jaučia.
- ⚠️ **🎤 balso komandos ir „Pasakyk šalį“** (tik ten, kur naršyklė jas turi): kalbą atpažįsta naršyklė per debesį: **Chrome/Edge siunčia garsą į Google, Safari į Apple** (vaizdo ne). Prieš KIEKVIENĄ klausymą puslapis tai pasako, klausyti pradeda tik paspaudus „Gerai, klausyk“. Klasės režime 🎤 nėra.
- Naršyklės balsas kalba tik vietiniais įrenginio balsais (`localService`); debesies balsai (pvz., Chrome „Google …“) nenaudojami. Nėra vietinio balso = tekstas ekrane su 🔇 pastaba.
- Šriftai (Inter, JetBrains Mono) kraunami iš cdn.jsdelivr.net (@fontsource 5.2.8), ne iš Google Fonts.

### 🔀 Trys versijos, viena programa
| | 🇪🇺 ES renginiai | 🇺🇸 JAV renginiai | 🏫 Klasė |
|---|---|---|---|
| Nuoroda | `…/neuron-demo/` | `…/neuron-demo/us/` | `…/neuron-demo/class/` |
| Kalba iš pradžių | LT | EN | LT |
| Skeletai, rankos, pirštai, gestai, daiktai, 5 dailininkai, 🧠 išmok | ✅ iš karto | ✅ iš karto | ✅ iš karto |
| Veido analizė: amžius, lytis, išraiška, veido tinklelis | ✅ tik paspaudus „Sutinku“ | ✅ tik paspaudus „I agree“ | ❌ modeliai net neatsisiunčiami |
| Vaikų apsauga: amžius < 18 = be lyties ir išraiškos | ✅ | ✅ | nereikia |
| Mikrofonas (tik paspaudus) | 🎙️ balso tonas, 🎤 komandos | 🎙️ balso tonas, 🎤 komandos | 🔊 tik klasės triukšmas, 🎤 komandų nėra |
| 👥 žmonių kortelės, 🎪 renginių skiltis | ✅ | ✅ | ❌ |
| Horoskopas žaidime | ✅ | ✅ | ❌ |
| Tautybė | ❌ niekada | ❌ niekada | ❌ niekada |

- Trumposios nuorodos `us/` ir `class/` išlaiko visus parametrus, pvz. `…/us/?src=qr-chicago`.
- Sutikimą galima atšaukti bet kada mygtuku „🙂 Veido analizė: įjungta / išjungta“. Jis galioja tik žmogui prieš kamerą ir niekur neišsaugomas: perkrovus arba po 8 s be veido klausiama iš naujo.
- JAV versijoje 🌍 sąraše pirmos yra JAV.
- Apačioje yra versijų jungiklis: 🇪🇺 · 🇺🇸 · 🏫.

### 🏫 Klasės režimas
Nuoroda pamokai: **`…/neuron-demo/class/`** (arba `?mode=class`; naršyklės skirtukas jį prisimena, `?mode=eu` grąžina ES renginių versiją).

| Klasėje veikia | Klasėje išjungta |
|---|---|
| 🦴 skeletai, žmonių skaičius, judesiai | 🎂 amžius |
| ✋ rankos, pirštų skaičius, gestai (matematikai, balsavimui) | 🚻 lytis |
| 📦 daiktai · 🎨 5 dailininkai · 🧠 išmok | 🎭 veido išraiškos (emocijos) |
| 🔊 klasės triukšmas: tik garsumas, žalia / geltona / raudona | 🙂 veido tinklelis · 🎙️ balso tono žodžiai · 🔮 horoskopas |

- Išjungti modeliai **net neatsisiunčiami** (face-api, amžiaus, lyties, išraiškų ir veido tinklelio modeliai), ne tik paslepiami.
- 🎲 „Atspėk mane“ klasėje rodo tik žaidimą iš spalvų: drabužių spalvas, mėgstamą spalvą, stilių, 🧳 stiliaus pasą, robotą, gyvūną, gestą ir pirštus. 🌍 „Iš kur tu?“ veikia ir klasėje (be 🎤).
- Klasėje nerodomos 👥 žmonių kortelės ir 🎪 renginių skiltis (jokios reklamos vaikams), nėra 🎤 komandų (debesies kalbos atpažinimo), o 🧠 „Išmok“ faktai lieka tik atmintyje ir dingsta perkrovus puslapį.
- **Kodėl:** ES DI aktas (5 str. 1 d. f p.) draudžia emocijų atpažinimą mokyklose, o vaikų amžiaus ar lyties spėjimui pamokoje ne vieta. Viršuje matomas ženklelis „🏫 Klasės režimas“.

### ⚖️ Teisinės pastabos (ne teisinė konsultacija)
**ES**
- Tautybės nespėjame niekada: DI aktas draudžia biometrinį skirstymą pagal rasę ar tautybę (5 str. 1 d. g p.). Vietoj to: šalį žmogus pasako pats (🌍), o 🧳 stiliaus pasas skaito tik drabužių spalvas.
- Emocijų atpažinimas draudžiamas mokyklose ir darbo vietose (5 str. 1 d. f p.). Todėl klasės režime jo nėra, o renginių versija nenaudojama mokyklose ir darbe.
- Skaidrumas: prieš paleisdamas bet kurį veido modelį puslapis pasako, ką analizuoja, ir paprašo sutikimo (50 str. 3 d.).
- Emocijų atpažinimas ir biometrinis skirstymas pagal jautrius požymius (pvz., lytį) DI akto III priede įvardyti kaip **didelės rizikos** sritys. Prieš parduodant tai kaip produktą reikia teisininko peržiūros.

**JAV**
- Ilinojaus BIPA, Teksaso CUBI ir Vašingtono biometrijos įstatymas: sutikimas prieš skenuojant veido geometriją. Čia sutikimo prašoma prieš bet kurį veido modelį, niekas nesaugoma, saugojimo laikas: jokio (duomenys iškart išmetami).
- COPPA: klasės režimas iš vaikų nieko nerenka (jokių veido modelių, jokių įrašų, tik anoniminiai apsilankymų skaičiai be slapukų).

### Failai
```
index.html   puslapis
style.css    išvaizda (Kris stilius: balta, juoda, viena raudona)
app.js       pagrindinė logika
js/i18n.js   visi tekstai LT + EN
js/voice.js  garso įrašai + naršyklės balsas
js/vision.js MediaPipe: poza, gestai, daiktai, piešimas ant vaizdo
js/guess.js  „Atspėk mane“ (spalvos, amžius, lentelės)
js/paint.js  paveikslai (Magenta style transfer)
js/tone.js   balso tonas (Web Audio: garsumas, aukštis)
js/mode.js   versija (eu · us · class) ir veido analizės sutikimas
js/go.js     trumpųjų nuorodų us/ ir class/ peradresavimas
js/places.js 🌍 „Iš kur tu?“: šalys, pasisveikinimai, SVG žemėlapis
us/ class/   trumposios nuorodos
audio/       balso įrašai lt/ ir en/
.nojekyll    GitHub Pages: rodyk failus kaip yra
```

---

## English

### What is it?
A public one-page tech demo. Turn on the camera and in 10 seconds you see:
- 🦴 **skeletons** on people (up to 4) and what they do: standing, sitting, hands up, jumping
- 👥 the **people count**
- ✋ the **finger count** (both hands) and 👍 **gestures**
- 📦 **objects** in hands: phone, cup, bottle, book…
- 🎲 **"Guess me"**: a big age number (~47 plus a range), gender (a guess with its probability), facial expression, clothing colours, style, which robot and animal you would be, a just-for-fun horoscope
- 🙂 **face**: face mesh (478 points), smile, blink, raised eyebrows, open mouth, head turn; live chips 🎂 ~age, 🚻 gender, 😊 expression
- 🎙️ **voice tone** (only after a tap): loudness, pitch (Hz), pitch variation over 3 s, speaking or silent
- 🎨 **painting**: your photo like Michelangelo, Monet, Van Gogh, Čiurlionis or Klimt
- 🧠 **"Learn"**: type a fact about yourself, it stays only in your browser (in class mode only until the page closes)
- 🌍 **"Where are you from?"**: you tap (or say) your country, Neuron says hello in that country's language (Belgium: Dutch and French; Switzerland: German, French and Italian) and drops a pin on a world map. Any country in the world can be found (the browser supplies the LT/EN names); where we don't know the greeting yet, it says "Hello!". Today's counts stay on this device only; "🗑 Clear" wipes them. **You tell us your country. Neuron never guesses it from your face.**
- 🧳 **"Style passport"**: a city from your clothing colours and style. 14 cities on five continents (Copenhagen, Seoul, Tokyo, New York, Sydney, Rio, Mumbai, Lagos, Barcelona, Mexico City, Paris, Milan, Marrakesh, Vilnius); each colour family has 2 or 3 cities and a fixed seed from the clothing colours picks one. From your clothes only: never the face, skin or hair. **Beige, brown and orange tones are ignored so skin never counts.** Every result is a compliment.
- 🔊 talks in Lithuanian and English, LT/EN switch always at the top, even above an open sheet

### How to open it on a phone
1. Open the link (it must be **https://**).
2. Tap **📷 Turn on the camera** and allow the camera.
3. Wait 5–15 s while the models download the first time (about 40 MB).
4. Wave, show your fingers, tap 🎲 or 🎨.

Works on: iPhone (Safari), Android (Chrome), Mac and Windows (Chrome, Edge, Safari).

### What runs where
| What | Computed | Downloaded from |
|---|---|---|
| Camera, skeletons, gestures, objects | 📱 on your device | MediaPipe models: storage.googleapis.com, cdn.jsdelivr.net |
| Face mesh, smile, blink | 📱 on your device | MediaPipe FaceLandmarker: storage.googleapis.com |
| Age, gender, facial expression | 📱 on your device | face-api: cdn.jsdelivr.net |
| Voice tone | 📱 on your device (Web Audio) | nothing: the mic opens only after a tap, sound is never recorded |
| Paintings | 📱 on your device | Magenta model: storage.googleapis.com · paintings: upload.wikimedia.org |
| Voice clips | 📱 on your device | this site (`audio/`) |
| "Learn" facts | 📱 this browser only (localStorage); memory only in class | nowhere |
| Browser voice (dynamic lines) | 📱 local device voices only | nothing; no local voice = text with a 🔇 note |
| 🎤 voice commands, "Say your country" | ☁️ Google (Chrome/Edge) or Apple (Safari) | only after 🎤 and "OK, listen"; none in class |
| Fonts | | cdn.jsdelivr.net (@fontsource), not Google Fonts |

### Privacy
- **Your image never leaves this device. Your voice stays here too, unless you tap 🎤 yourself.** Photos are never sent either. The page's Content-Security-Policy only lets it talk to the hosts the models come from and to the anonymous counter (Umami).
- **Anonymous counts only:** how often the page opens and which buttons are tapped (Umami, no cookies). **No** session recordings, no cookies, no Clarity: people of any age may stand in front of the camera. Camera images never reach the counts.
- Age and gender are shown as a game guess with their probability; under 75 % it says "not sure". Nothing is saved.
- **Consent is per visitor.** It lives in memory only (not sessionStorage, not localStorage, not a cookie): a reload asks again. When no face has been seen for 8 s, the consent ends, every face reading (age history, gender, expression, mesh) is cleared, the face models stop, and the next person gets the consent sheet.
- **One person at a time.** Only the largest face is read; if a second face of similar size appears, it shows "One person at a time" and reads no face until only one is in view. The face mesh reads one face only.
- **Kid guard with a margin:** any age reading under 18 resets the age history at once; gender and expression are computed only in a reading whose own age is 18 or more. A gender or expression chip already on screen disappears at once.
- **Skin, hair and beards never drive a result.** Colours are read only from 35 % of the way between shoulders and hips (below the neck and beard), arms are masked out, and beige/brown/orange tones (also cream, khaki, peach and coral) are ignored so skin never counts. A top in those colours gets one fixed "warm tones" reading. Known gap: the darkest skin tones in dim light look like black fabric to the camera. No shoulders = "Step back so I can see your shoulders"; there is no more guessing from the middle of the frame.
- Prints and logos on clothes are read only by the PC version of Neuron (Claude vision), not by this browser demo.
- **It never guesses ethnicity** (EU AI Act Art. 5(1)(g) bans that kind of biometric categorisation).
- **Face-expression and voice-tone demo for events. Not for use in schools or workplaces (EU AI Act, Art. 5).** It shows how a face *looks* and how a voice sounds, not what a person feels.
- ⚠️ **🎤 voice commands and "Say your country"** (only where the browser has them): the browser recognises speech in the cloud: **Chrome/Edge send the audio to Google, Safari to Apple** (never the video). Before EVERY listen the page says so; it only listens after "OK, listen". Class mode has no 🎤.
- The browser voice speaks only with local device voices (`localService`); cloud voices (e.g. Chrome's "Google …") are never used. No local voice = the text stays on screen with a 🔇 note.
- Fonts (Inter, JetBrains Mono) load from cdn.jsdelivr.net (@fontsource 5.2.8), not from Google Fonts.

### 🔀 Three versions, one app
| | 🇪🇺 EU events | 🇺🇸 USA events | 🏫 Class |
|---|---|---|---|
| Link | `…/neuron-demo/` | `…/neuron-demo/us/` | `…/neuron-demo/class/` |
| Starting language | LT | EN | LT |
| Skeletons, hands, fingers, gestures, objects, 5 painters, 🧠 learn | ✅ straight away | ✅ straight away | ✅ straight away |
| Face analysis: age, gender, expression, face mesh | ✅ only after "Sutinku / I agree" | ✅ only after "I agree" | ❌ models never downloaded |
| Kid guard: age < 18 = no gender, no expression | ✅ | ✅ | not needed |
| Microphone (only after a tap) | 🎙️ voice tone, 🎤 commands | 🎙️ voice tone, 🎤 commands | 🔊 class noise only, no 🎤 commands |
| 👥 people cards, 🎪 events section | ✅ | ✅ | ❌ |
| Horoscope in the game | ✅ | ✅ | ❌ |
| Ethnicity | ❌ never | ❌ never | ❌ never |

- The short links `us/` and `class/` keep every parameter, e.g. `…/us/?src=qr-chicago`.
- Consent can be withdrawn at any time with the "🙂 Face analysis: on / off" button. It covers only the person in front of the camera and is never stored: a reload, or 8 s without a face, asks again.
- In the US version the US comes first in the 🌍 list.
- A version switcher sits in the footer: 🇪🇺 · 🇺🇸 · 🏫.

### 🏫 Class mode
Link for a lesson: **`…/neuron-demo/class/`** (or `?mode=class`; the browser tab remembers it, `?mode=eu` switches back to the EU events version).

| On in class | Off in class |
|---|---|
| 🦴 skeletons, people count, actions | 🎂 age |
| ✋ hands, finger count, gestures (maths, voting) | 🚻 gender |
| 📦 objects · 🎨 5 painters · 🧠 learn | 🎭 facial expressions (emotions) |
| 🔊 class noise: loudness only, green / amber / red | 🙂 face mesh · 🎙️ voice-tone words · 🔮 horoscope |

- The switched-off models are **never even downloaded** (face-api with its age, gender and expression networks, and the face mesh model), not just hidden.
- 🎲 "Guess me" in class shows only the colour game: clothing colours, favourite colour, style, 🧳 style passport, robot, animal, gesture and fingers. 🌍 "Where are you from?" works in class too (without 🎤).
- Class mode hides the 👥 people cards and the 🎪 events section (no promotion to children), has no 🎤 commands (no cloud speech recognition), and keeps 🧠 "Learn" facts in memory only, gone on reload.
- **Why:** the EU AI Act (Art. 5(1)(f)) bans emotion recognition in schools, and guessing children's age or gender has no place in a lesson. A visible "🏫 Class mode" badge sits in the top bar.


### ⚖️ Legal notes (not legal advice)
**EU**
- Ethnicity is never guessed: the AI Act bans biometric categorisation by race or ethnicity (Art. 5(1)(g)). Instead, people tell us their country themselves (🌍), and the 🧳 style passport reads clothing colours only.
- Emotion recognition is banned in schools and workplaces (Art. 5(1)(f)). So class mode has none, and the events versions are not for use in schools or at work.
- Transparency: before any face model runs, the page says what it analyses and asks for consent (Art. 50(3)).
- Emotion recognition and biometric categorisation by sensitive attributes (such as sex) are listed as **high-risk** in Annex III of the AI Act. Get a legal review before selling this as a product.

**USA**
- Illinois BIPA, Texas CUBI and Washington's biometric law: consent before scanning face geometry. Here consent is asked before any face model runs, nothing is stored, and retention is none (data is discarded immediately).
- COPPA: class mode collects nothing from children (no face models, no recordings, only anonymous cookieless visit counts).

---

## Credits

**Paintings** (Wikimedia Commons, public domain, loaded at runtime, not stored in this repo):
- Michelangelo, *The Creation of Adam* (c. 1512): https://commons.wikimedia.org/wiki/File:Michelangelo_-_Creation_of_Adam_(cropped).jpg
- Claude Monet, *Impression, Sunrise* (1872): https://commons.wikimedia.org/wiki/File:Claude_Monet,_Impression,_soleil_levant.jpg
- Vincent van Gogh, *The Starry Night* (1889): https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg
- M. K. Čiurlionis, *Sonata of the Sea. Finale* (1908): https://commons.wikimedia.org/wiki/File:Juros_sonata.Finale.jpg
- Gustav Klimt, *The Kiss* (1907–1908): https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg

**Libraries** (pinned versions):
- `@mediapipe/tasks-vision@0.10.35` (Apache-2.0): PoseLandmarker lite, GestureRecognizer, FaceLandmarker (with blendshapes), ObjectDetector EfficientDet-Lite0
- `@vladmandic/face-api@1.7.15` (MIT, bundles TensorFlow.js 4.22.0): TinyFaceDetector + age/gender network + FaceExpressionNet
- `@magenta/image@0.2.1` (Apache-2.0, bundles its own TensorFlow.js): ArbitraryStyleTransferNetwork
- Inter and JetBrains Mono (SIL OFL) via `@fontsource/inter@5.2.8` and `@fontsource/jetbrains-mono@5.2.8` on cdn.jsdelivr.net
- MediaPipe guide: https://ai.google.dev/edge/mediapipe/solutions/guide

⚗️ AI · eksperimentinis · gali klysti · nemokamas · grįžtamasis ryšys laukiamas · AI · experimental · can be wrong · free · feedback welcome → [krisvas.lt](https://krisvas.lt)

Sukūrė / Made by **Kristijonas Vasiliauskas** · 2026-11-30
