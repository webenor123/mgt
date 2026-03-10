# Tech Stack Document
## Internal Task Management System
---
## Frontend
| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| UI Components | shadcn/ui + Tailwind CSS |
| State Management | Zustand |
| Forms | React Hook Form + Zod |
| API Client | Axios / TanStack Query |
| Date Handling | date-fns |
---
## Backend
| Layer | Technology |
|---|---|
| Runtime | Node.js |
| Framework | Next.js API Routes (or Express.js) |
| Language | TypeScript |
| ORM | Prisma |
| Authentication | NextAuth.js (JWT strategy) |
| File Upload | AWS S3 via @aws-sdk/client-s3 |
| Validation | Zod |
---
## Database
| Aspect | Choice |
|---|---|
| Primary DB | PostgreSQL |
| Hosting | Supabase or Railway |
| Migrations | Prisma Migrate |
**Why PostgreSQL over MongoDB:**
- Task data is relational (users → tasks → comments)
- ACID compliance needed for status transitions
- Complex queries for dashboards (GROUP BY, JOINs)
---
## DevOps & Deployment
| Service | Tool |
|---|---|
| Hosting | Vercel (Frontend + API) |
| Database | Supabase / Railway |
| File Storage | AWS S3 |
| CI/CD | GitHub Actions |
| Env Management | Vercel Environment Variables |
---
## Notifications (Optional Enhancement)
- Email: Nodemailer / Resend
- In-app: Server-Sent Events or Polling
---
## Folder Structure (Next.js App Router)
```
/app
 /api
   /auth/[...nextauth]
   /tasks
   /users
   /comments
 /(auth)
   /login
 /(dashboard)
   /super-admin
   /admin
   /employee
/components
/lib
 /db.ts (Prisma client)
 /auth.ts (NextAuth config)
 /s3.ts (AWS S3 helpers)
/prisma
 /schema.prisma
/types
/utils
```