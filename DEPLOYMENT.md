# راهنمای استقرار و اتصال به PostgreSQL (DEPLOYMENT.md)

این پروژه به گونه‌ای طراحی شده است که در محیط پیش‌نمایش و دمو بدون نیاز به `DATABASE_URL` به صورت خودکار روی مخزن درون‌حافظه‌ای با داده‌های نمونه فارسی اجرا می‌شود. برای انتقال به محیط تولید با دیتابیس واقعی PostgreSQL مراحل زیر را اجرا کنید:

## ۱. ایجاد فایل تنظیمات محیطی

```bash
cp env.example .env
```

سپس فایل `.env` را ویرایش کرده و مقادیر واقعی زیر را قرار دهید:
- `DATABASE_URL` و `DIRECT_URL` (آدرس اتصال PostgreSQL)
- `AUTH_SESSION_SECRET` (یک رشته تصادفی حداقل ۳۲ کاراکتری)
- `NEXT_PUBLIC_APP_URL` (دامنه اصلی سایت، مثلاً `https://keshtnab.ir`)
- `SMS_PROVIDER`، `SMS_API_KEY` و `SMS_TEMPLATE_ID` (در صورت اتصال به پنل پیامک واقعی)

## ۲. نصب وابستگی‌ها و دریافت خودکار فونت فارسی محلی

```bash
npm install
```

اسکریپت `postinstall` به صورت خودکار فایل‌های فونت شبنم (`Shabnam-Regular.woff2`, `Shabnam-Medium.woff2`, `Shabnam-Bold.woff2`) را در مسیر `public/fonts/` ذخیره می‌کند.

## ۳. اجرای مایگریشن دیتابیس و ثبت داده‌های اولیه

```bash
npx prisma migrate deploy
npx prisma db seed
```

*(در محیط توسعه محلی می‌توانید به جای `migrate deploy` از `npx prisma db push` استفاده کنید.)*

## ۴. ساخت و اجرای نسخه تولید (Production)

```bash
npm run build
npm start
```

> دستور `npm run build` ابتدا `prisma generate` را اجرا کرده و سپس خروجی Next.js را بدون وابستگی به اتصال زنده دیتابیس در زمان Build آماده می‌کند (سازگار با Vercel، Docker و سرور اختصاصی).

## ۵. آدرس فید اختصاصی ترب (Torob)
پس از استقرار، لینک زیر را در پنل فروشندگان ترب ثبت کنید:

```text
https://your-domain.ir/api/feeds/torob
```
