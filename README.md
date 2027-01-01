# غريبين — شات وألعاب بين اتنين

موقع ثابت (HTML/CSS/JS، من غير build) عربي RTL، موبايل أولًا.
واحد بيعمل غرفة، والتاني بيفتح الكود أو اللينك، وبعد كده بيتكلموا ويلعبوا جوه الغرفة.
مفيش حسابات، ومفيش تخزين على أي سيرفر: الرسايل والحركات بتمشي مباشرة بين الجهازين
عبر WebRTC DataChannel (PeerJS cloud).

## تشغيل

```bash
cd twostranger
python3 -m http.server 8000
# افتح http://localhost:8000
```

أو أي هوست ستاتيك (Netlify / Vercel / Cloudflare Pages / GitHub Pages).
**لازم HTTPS عند النشر** — WebRTC مش بيشتغل على HTTP إلا على localhost.
مفيش أي مفتاح أو إعداد مطلوب.

## البنية

```
index.html            الشاشات: الاستقبال + الغرفة
css/style.css         التصميم (مظلم، موبايل أولًا، RTL)
js/net.js             PeerJS: إنشاء غرفة، دخول بكود، إرسال/استقبال
js/chat.js            الرسايل، مؤشر الكتابة، رسايل النظام، التوست
js/engine.js          محرك الألعاب + عقد HD_GAMES + شريط الألعاب
js/main.js            ربط الشاشات والغرفة والنتيجة
games/manifest.json   قايمة ملفات الألعاب
games/*.js            الألعاب (كل لعبة ملف مستقل)
vendor/peerjs.min.js  PeerJS 1.5.4 محلي (مفيش اعتماد على CDN)
```

## عقد الألعاب (HD_GAMES)

أي ملف في `games/` بيسجّل لعبته كده، والهيكل بيحمّله لوحده:

```js
window.HD_GAMES = window.HD_GAMES || [];
window.HD_GAMES.push({
  id: 'sea',
  name: 'Sea battle',
  nameAr: 'معركة البحر',
  emoji: '🚢',
  kind: 'turn',              // 'turn' | 'score' | 'talk'
  mount(container, api) {
    // ارسم اللعبة جوه container
    const off = api.onMessage(p => { /* ... */ });
    return () => off();      // cleanup اختياري
  }
});
```

`api`:
- `isHost` / `role` (`'host'` أو `'guest'`)
- `send(obj)` — يبعت للطرف التاني
- `onMessage(fn)` — يستقبل، وبيرجّع دالة إلغاء
- `end(result)` — `{winner:'me'|'them'|'draw'}` لألعاب turn، أو `{me: رقم, higherIsBetter: bool}` لألعاب score
- `setStatus(text)` — سطر صغير تحت اسم اللعبة
- `toast(text)`

قواعد المزامنة:
- **turn**: الهوست هو المرجع. اللعبة بتبعت الحالة كاملة بـ `send`، والـ guest بيبعت حركته والهوست يرد بالحالة.
- **score**: كل واحد بيلعب على جهازه وبيرسل نتيجته، والهيكل بيقارن ويحسب نقطة الغرفة.
- **talk**: الطرفين بيبعتوا بـ `send`.

أي ملف لعبة فيه خطأ بيتحط في try/catch — الشريط بيخفيه والباقي بيكمل شغل.

لإضافة لعبة: حط الملف في `games/` وضيف اسمه في `games/manifest.json`.

## الألعاب الحالية

سوا (turn): إكس-أو · أربعة في صف · حجر ورقة مقص · نقط ومربعات
فردية (score، والنتيجة بتتقارن): نبض · صبّ · سرعة الرد · وقّف الساعة

## الحالة

شغال: الغرفة بالكود واللينك، الشات، مؤشر الكتابة، حالة الاتصال، نقط الغرفة،
الألعاب الثمانية، نتيجة كل لعبة وإعادة الجولة.

لسه: ألعاب الكلام (This or that / Would you rather / Two truths and a lie / 20 questions / Emoji story)،
Find the pairs، Number hunt، Sea battle، وباقي ألعاب الدويل (Don't spill، Stop on time، Halves،
You cut they choose، Dodge line، Flash pattern، Bounce shot). مفيش إعادة اتصال تلقائي لو
الهوست قفل الصفحة.
