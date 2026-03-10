# Project Roadmap

## Internal Task Management System

---

## Phase 1 — Foundation 

- [ ] Project setup: Next.js + TypeScript + Tailwind 

- [ ] PostgreSQL setup with Prisma schema

- [ ] NextAuth.js authentication (login/logout)

- [ ] Role-based middleware and route protection

- [ ] User management API (CRUD)

- [ ] Basic Super Admin: create Admin accounts

---

## Phase 2 — Core Task Features 

- [ ] Task creation and assignment API

- [ ] Task list and detail pages (per role)

- [ ] Status workflow: Pending → In Progress → Submitted → Approved/Rejected

- [ ] Assign date, due date, submitted date tracking

- [ ] `is_late` auto-flag on submission

- [ ] Priority levels (Low / Medium / High / Urgent)

- [ ] Employee task submission with notes + optional file

---

## Phase 3 — Comments & Dashboards 

- [ ] Comment system on task detail pages

- [ ] Super Admin dashboard with stats

- [ ] Admin dashboard with team overview

- [ ] Employee dashboard (My Tasks, Due Today, Overdue)

- [ ] Overdue task highlighting

---

## Phase 4 — Polish & Enhancements 

- [ ] AWS S3 file upload integration

- [ ] Late submission report (exportable)

- [ ] Email notifications (on assignment, deadline reminder, approval)

- [ ] Mobile responsiveness audit

- [ ] Performance optimization (TanStack Query caching, DB indexes)

- [ ] Testing (unit + integration)

---

## Phase 5 — Deployment 

- [ ] Deploy to Vercel

- [ ] PostgreSQL on Supabase/Railway

- [ ] Set up GitHub Actions CI/CD pipeline

- [ ] Environment variable audit

- [ ] Final QA and stakeholder demo
 