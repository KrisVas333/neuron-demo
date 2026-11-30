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
- 🎲 **„Atspėk mane“**: amžius (intervalas), drabužių spalvos, stilius, koks robotas ir gyvūnas būtum, žaidimo horoskopas
- 🎨 **paveikslas**: tavo nuotrauka kaip Mikelandželo, Monė, Van Gogo, Čiurlionio ar Klimto
- 🧠 **„Išmok“**: parašai faktą apie save, jis lieka tik tavo naršyklėje
- 🔊 kalba lietuviškai ir angliškai, LT/EN jungiklis visada viršuje

### Kaip atidaryti telefone
1. Atidaryk nuorodą (būtinai **https://**).
2. Spausk **📷 Įjungti kamerą** ir leisk naršyklei naudoti kamerą.
3. Palauk 5–15 s, kol pirmą kartą atsisiųs modeliai (apie 35 MB).
4. Pamojuok, parodyk pirštus, spausk 🎲 arba 🎨.

Veikia: iPhone (Safari), Android (Chrome), Mac ir Windows (Chrome, Edge, Safari).

### Kur kas vyksta
| Kas | Kur skaičiuojama | Iš kur atsisiunčiama |
|---|---|---|
| Kamera, skeletai, gestai, daiktai | 📱 tavo įrenginyje | MediaPipe modeliai: storage.googleapis.com, cdn.jsdelivr.net |
| Amžiaus spėjimas | 📱 tavo įrenginyje | face-api: cdn.jsdelivr.net |
| Paveikslai | 📱 tavo įrenginyje | Magenta modelis: storage.googleapis.com · paveikslai: upload.wikimedia.org |
| Balso įrašai | 📱 tavo įrenginyje | šis puslapis (`audio/`) |
| „Išmok“ faktai | 📱 tik ši naršyklė (localStorage) | niekur |

### Privatumas
- **Vaizdas ir nuotraukos niekur nesiunčiami.** Puslapio saugumo taisyklė (Content-Security-Policy) leidžia jam kalbėtis tik su 3 adresais, iš kurių atsisiunčiami modeliai.
- **Tik anoniminiai skaičiai:** kiek kartų puslapis atidarytas ir kurie mygtukai paspausti (Umami, be slapukų). **Jokių** sesijų įrašų, jokių slapukų, jokio Clarity: prieš kamerą gali stovėti bet kokio amžiaus žmonės. Kameros vaizdas į skaičius nepatenka.
- Amžius rodomas tik kaip žaismingas intervalas. **Lyties ir tautybės nespėja**: modelio lyties išvestis kode išmetama iš karto ir niekur nerodoma.
- ⚠️ **🎤 balso komandos** (tik ten, kur naršyklė jas turi): Chrome kalbos atpažinimui gali siųsti **garsą** (ne vaizdą) į Google serverį. Pirmas 🎤 paspaudimas tai pasako, klausyti pradeda tik antras.
- Puslapio šriftai (Inter, JetBrains Mono) kraunami iš Google Fonts.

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
- 🎲 **"Guess me"**: age range, clothing colours, style, which robot and animal you would be, a just-for-fun horoscope
- 🎨 **painting**: your photo like Michelangelo, Monet, Van Gogh, Čiurlionis or Klimt
- 🧠 **"Learn"**: type a fact about yourself, it stays only in your browser
- 🔊 talks in Lithuanian and English, LT/EN switch always at the top

### How to open it on a phone
1. Open the link (it must be **https://**).
2. Tap **📷 Turn on the camera** and allow the camera.
3. Wait 5–15 s while the models download the first time (about 35 MB).
4. Wave, show your fingers, tap 🎲 or 🎨.

Works on: iPhone (Safari), Android (Chrome), Mac and Windows (Chrome, Edge, Safari).

### What runs where
| What | Computed | Downloaded from |
|---|---|---|
| Camera, skeletons, gestures, objects | 📱 on your device | MediaPipe models: storage.googleapis.com, cdn.jsdelivr.net |
| Age guess | 📱 on your device | face-api: cdn.jsdelivr.net |
| Paintings | 📱 on your device | Magenta model: storage.googleapis.com · paintings: upload.wikimedia.org |
| Voice clips | 📱 on your device | this site (`audio/`) |
| "Learn" facts | 📱 this browser only (localStorage) | nowhere |

### Privacy
- **Video and photos are never sent anywhere.** The page's Content-Security-Policy only lets it talk to the 3 hosts the models come from.
- **Anonymous counts only:** how often the page opens and which buttons are tapped (Umami, no cookies). **No** session recordings, no cookies, no Clarity: people of any age may stand in front of the camera. Camera images never reach the counts.
- Age is shown only as a playful range. **It never guesses sex or ethnicity**: the model's extra output is dropped in code at once and never shown.
- ⚠️ **🎤 voice commands** (only where the browser has them): Chrome may send the **audio** (not the video) to a Google server for speech recognition. The first 🎤 tap says so; only the second tap starts listening.
- Fonts (Inter, JetBrains Mono) load from Google Fonts.

---

## Credits

**Paintings** (Wikimedia Commons, public domain, loaded at runtime, not stored in this repo):
- Michelangelo, *The Creation of Adam* (c. 1512): https://commons.wikimedia.org/wiki/File:Michelangelo_-_Creation_of_Adam_(cropped).jpg
- Claude Monet, *Impression, Sunrise* (1872): https://commons.wikimedia.org/wiki/File:Claude_Monet,_Impression,_soleil_levant.jpg
- Vincent van Gogh, *The Starry Night* (1889): https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg
- M. K. Čiurlionis, *Sonata of the Sea. Finale* (1908): https://commons.wikimedia.org/wiki/File:Juros_sonata.Finale.jpg
- Gustav Klimt, *The Kiss* (1907–1908): https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg

**Libraries** (pinned versions):
- `@mediapipe/tasks-vision@0.10.35` (Apache-2.0): PoseLandmarker lite, GestureRecognizer, ObjectDetector EfficientDet-Lite0
- `@vladmandic/face-api@1.7.15` (MIT, bundles TensorFlow.js 4.22.0): TinyFaceDetector + age network
- `@magenta/image@0.2.1` (Apache-2.0, bundles its own TensorFlow.js): ArbitraryStyleTransferNetwork
- Inter and JetBrains Mono (SIL OFL) via Google Fonts

⚗️ AI · eksperimentinis · gali klysti · nemokamas · grįžtamasis ryšys laukiamas · AI · experimental · can be wrong · free · feedback welcome → [krisvas.lt](https://krisvas.lt)

Sukūrė / Made by **Kristijonas Vasiliauskas** · 2026-11-30
