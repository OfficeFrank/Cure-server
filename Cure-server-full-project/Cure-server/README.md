# Cure server Discord Bot

بوت مجتمع Discord مبني باستخدام Node.js و discord.js v14. يتضمن لوحة Embed، قائمة منسدلة، زر فتح تذكرة، زر استلام رتبة، ورابط حسابات اختياري.

## تشغيل محلي
1. ثبّت Node.js 20 أو أحدث.
2. انسخ `.env.example` إلى ملف باسم `.env`.
3. أدخل القيم المطلوبة في `.env`.
4. نفّذ `npm install`.
5. نفّذ `npm start`.
6. استخدم `/panel` داخل السيرفر.

## إعداد Discord Developer Portal
1. أنشئ تطبيقاً من https://discord.com/developers/applications.
2. من صفحة Bot أنشئ البوت وانسخ التوكن.
3. من General Information انسخ Application ID.
4. ادعُ البوت إلى سيرفرك باستخدام OAuth2 URL Generator مع النطاقين `bot` و`applications.commands`.
5. امنحه صلاحيات View Channels وSend Messages وEmbed Links وRead Message History وManage Channels وManage Roles.
6. فعّل Developer Mode في Discord لنسخ Server ID.
7. إذا استخدمت زر الرتبة، اجعل رتبة البوت أعلى من الرتبة التي سيمنحها.

## متغيرات البيئة
- `DISCORD_TOKEN` و`CLIENT_ID` و`GUILD_ID` مطلوبة.
- `BANNER_URL` رابط مباشر اختياري لصورة البانر.
- `ACCOUNTS_URL` رابط اختياري يظهر كزر.
- `MEMBER_ROLE_ID` معرّف رتبة زر استلام الرتبة.
- `TICKET_CATEGORY_ID` معرّف تصنيف قنوات التذاكر (اختياري).
- `STAFF_ROLE_ID` معرّف رتبة فريق الدعم (اختياري).
- `TICKET_PREFIX` بادئة أسماء التذاكر.

## النشر على استضافة مرتبطة بـ GitHub
ارفع محتويات هذا المجلد إلى مستودع GitHub. في منصة الاستضافة اختر إنشاء خدمة/Worker من GitHub Repository، ثم:
- Runtime: Node.js
- Build command: `npm install`
- Start command: `npm start`
- أضف متغيرات البيئة من `.env.example` في صفحة Environment Variables.
- لا ترفع ملف `.env` إلى GitHub.
- فعّل Auto Deploy إن كانت المنصة توفره.

هذا البوت يحتاج عملية Node.js مستمرة؛ اختر خدمة Worker/Background Process وليس استضافة مواقع Static. الخطط المجانية وسياسات النوم/الإيقاف تختلف بين المنصات وقد تتغير.

## أوامر البوت
- `/panel` إرسال لوحة Cure server (يتطلب Manage Server).
- `/setup` عرض حالة المتغيرات الاختيارية.
- `/close` إغلاق التذكرة الحالية.

## ملاحظات
- غيّر نصوص الأقسام والقوانين من كائن `content` في `src/index.js`.
- لا تشارك Bot Token. إذا انكشف، أعد ضبطه من Discord Developer Portal فوراً.
- تأكد أن البوت لديه صلاحية Manage Roles وأن رتبته أعلى من رتبة العضو التي يمنحها.
