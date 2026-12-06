# My Phizyo — Web / PWA

نسخة ويب تقدّمية مستوحاة من تطبيق Android المرفق، مع نقل وظائف إدارة العمل الأساسية إلى المتصفح.

## التشغيل
- ارفع محتويات هذا المجلد إلى استضافة HTTPS (مثل GitHub Pages أو Netlify أو أي استضافة ثابتة).
- افتح الرابط من Chrome / Edge / Safari، ثم اختر **Add to Home Screen / Install app**.
- يعمل التطبيق دون اتصال بعد أول تحميل ناجح؛ ملفات دليل الاستخدام مشمولة في ذاكرة التخزين المؤقت.

## الوظائف المنقولة
- لوحة رئيسية وإجراءات سريعة وإحصاءات مالية.
- ملفات المرضى: بيانات، تشخيص، موعد، جدول أسبوعي، جلسات، درجات ألم، رسوم وملاحظات.
- الحسابات: الرسوم والمدفوعات والرصيد.
- بروتوكولات وحالات مخصصة مع الحقول السريرية، الجرعات، الأهداف، الاحتياطات وخطط الجلسات.
- برامج علاج متكاملة مع المراحل والتمارين والنتائج والمتابعة.
- ربط برامج العلاج بملفات المرضى.
- المواعيد والجدول الأسبوعي.
- المفضلة.
- الملفات المحلية: رفع، فتح، تنزيل، إعادة تسمية وحذف (تخزين ملفات المتصفح عبر IndexedDB).
- دليل الاستخدام العربي والإنجليزي والفارسي والتركي المنقول من أصول Android.
- إعدادات المظهر والعملة، نسخ احتياطي JSON (عادي أو مشفر بكلمة مرور) واستعادة البيانات مع تحقق من الملف قبل الاستبدال وإمكانية التراجع.
- قفل التطبيق برقم PIN، تذكيرات الجلسات، أخطاء وحالات فارغة مفهومة لكل قائمة.
- دعم PWA والتخزين المؤقت للعمل دون اتصال.

## التخزين والخصوصية
- بيانات المرضى والعيادة تحفظ محلياً في المتصفح على الجهاز الحالي.
- الملفات المرفوعة تحفظ في IndexedDB.
- لا توجد قاعدة بيانات سحابية أو تسجيل دخول أو مزامنة بين الأجهزة في هذه النسخة.
- احتفظ بنسخ احتياطية خارج الجهاز. نسخة JSON لا تضم محتويات الملفات الثنائية المرفوعة.

## اختلافات لا يمكن نقلها حرفياً إلى PWA دون خدمات إضافية
بعض وظائف Android تعتمد على صلاحيات النظام أو مكتبات native أو خدمات خارجية، لذلك تحتاج تنفيذاً مستقلاً قبل اعتبارها مكافئة:
- محرك OCR المدمج وإدارة تنزيل نماذجه.
- ترجمة نصوص PDF وخدمات المساعد Semo AI (تتطلب مزود خدمة ومفتاح API وخادماً وسيطاً آمناً).
- تذكيرات موثوقة في الخلفية عند إغلاق المتصفح؛ التذكيرات تعمل أثناء فتح التطبيق فقط (راجع ملف CHANGELOG)، ولضمان التنبيه استخدم تصدير ‎.ics.
- قفل التطبيق (PIN) والنسخ الاحتياطي المشفر متوفران في الإعدادات، لكن القفل حاجز واجهة وليس تشفيراً للبيانات المخزنة في المتصفح؛ النسخة المشفرة (PBKDF2 + AES-GCM) هي الحماية الفعلية للملفات المصدّرة.
- قارئ PDF المتقدم وأدوات تحديد النص والتعليقات والترجمة؛ ملفات PDF تفتح حالياً في قارئ المتصفح.
- استيراد/تصدير مجلدات Android الأصلية مباشرة؛ يمكن استيراد نسخة JSON متوافقة بعد تجهيزها.

هذه النسخة تنقل الوظائف الأساسية القابلة للتنفيذ محلياً إلى الويب، ولا تدّعي تكافؤاً كاملاً مع ميزات Android التي تحتاج خدمات أو صلاحيات خاصة.

## Storage model
IndexedDB `myphizyo`, store `kv`. Keys: `v3:meta` (revision, counts), `v3:idx` (order), `v3:p:<id>` / `v3:c:<id>` / `v3:g:<id>` (one record each), `v3:set`, `v3:misc`, `snap:<ts>` + `snapm:<ts>` (snapshots), `errlog`. Engine: `js/store.js`; app wiring: `js/persist.js`; UI: `js/storage-ui.js`. Backups keep the same JSON format as before. localStorage is a fallback only (whole blob, same revision check).

## Multi-tab behavior
Every write re-reads `v3:meta` inside its transaction and is refused when another tab saved first. Idle tabs reload automatically; a tab with a modal open shows a banner; a tab with unsaved edits is blocked and offers Reload or Download my copy.

## Snapshots and Safe Mode
Settings > Data > Restore from snapshot lists snapshots (date, patients, size). Restoring takes a safety snapshot first. If startup fails twice in a row, Safe Mode (`js/safe-mode.js`) offers snapshot restore, data export, raw export and a diagnostic report.

## Test scripts
`npm test` (check + contrast + node tests). `scripts/check.mjs` also fails the build on: i18n placeholders that differ between languages, keys used in code but missing from ar.json, scripts under `js/` that index.html never loads, and a `PAGES.x` defined twice. Optional with Playwright: `node scripts/browser-smoke.mjs`, `npm run test:endurance` (ENDURANCE_MIN, ENDURANCE_PATIENTS), `node scripts/visual.mjs capture <dir>` then `diff <a> <b>`.

## CSS layers, tokens and motion
- Layer order: tokens, base, components (design, report, features, redesign, enhance, app), pages, overrides.
- Tokens live in css/tokens.css: `--sp-*`, `--fs-*`, `--r-*`, `--z-*`, `--dur-*`, `--ease-*`, `--tap`.
- `node scripts/contrast.mjs` checks WCAG AA for every palette in both themes; `npm test` runs it.
- Reduced motion: `data-motion=reduce`, or OS reduce unless `data-motion=full`. Infinite animations pause on `html.is-paused`.
- Test hook for list error states: `phizyoTest.failList(name, on)`.


## Update codes
`update.json` at the repo root controls how a new build reaches people already using the app:

- `"level": "optional"` (default): the update bar can be postponed.
- `"level": "required"`: the bar has no "Later" button and the update applies as soon as the person stops typing.
- `"minVersion": "1.3.0"`: any running version below it is treated as required.

`node build.mjs` copies both fields into `dist/version.json`. Set `required` only for builds that fix a data or crash problem, and set it back to `optional` for the next release.
