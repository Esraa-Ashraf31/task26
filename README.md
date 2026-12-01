# Flashcards App

Express 5 + TypeScript + Drizzle (PostgreSQL) + Zod + Multer — نفس ستايل مشروع الـ e-commerce.
كل اللي في `routes.md` متنفذ **ما عدا** Socket.IO و Test Cases.

## التشغيل

```bash
npm install
cp .env.example .env        # عدّل DATABASE_URL و JWT_SECRET
npm run db:push             # أو: npm run db:generate && npm run db:migrate
npm run seed                # student@example.com / password123
npm run dev                 # بيعمل build للـ client وبعدين يشغل السيرفر
```

افتح `http://localhost:3000`.

## الملفات المهمة

| الملف | بيعمل إيه |
|---|---|
| `src/app.ts` | `createApp()` — middleware, static, routes, error handler |
| `src/index.ts` | `app.listen` |
| `src/lib/errors.ts` | `ApplicationError` + `AuthError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409, `ValidationError` 422 (+ `UploadError` 400) |
| `src/middleware/validate.ts` | `validateBody(schema)` و `validateParams(schema)` → 422 مع `details: z.treeifyError(...)` |
| `src/middleware/checkAuth.ts` | يقرا `flashcards_token` → `req.user` أو 401 `Authentication required` |
| `src/middleware/errorHandler.ts` | كل الأخطاء بترجع `{ error, details? }` |
| `src/lib/ownership.ts` | `requireOwnedCollection` / `requireOwnedFlashcard` → 404 |
| `src/lib/upload.ts` | Multer (JPEG/PNG/WebP/GIF, 5MB) + مسح الصور |

ملحوظة: الصفحات فيها `<script src="/socket.io/socket.io.js">` — بما إن مفيش Socket.IO server الملف ده هيرجع 404، والـ client متعامل مع ده عادي (عداد الـ online والـ toast مش هيظهروا بس).
