# Product Requirements Document (PRD)
## Internal Task Management System

**Version:** 1.1  
**Date:** March 2026  
**Author:** Internal Team  

---

## 1. Overview

An internal web application to assign, track, and manage tasks across three user roles: **Super Admin**, **Admin**, and **Employee**. The system enforces accountability through status workflows, deadline tracking, late submission flags, and task-level comments.

There is **no public self-registration**. Every user account is created by someone above them in the role hierarchy. Super Admins create Admins; Admins (and Super Admins) create Employees.

---

## 2. Goals

- Eliminate informal follow-ups via a structured task pipeline
- Provide role-based visibility into task progress
- Automatically flag overdue or late-submitted tasks
- Enable contextual communication through task comments
- Maintain clear accountability with a full audit trail

---

## 3. User Roles & Permissions

| Feature | Super Admin | Admin | Employee |
|---|---|---|---|
| Create Admin accounts | ✅ | ❌ | ❌ |
| Create Employee accounts | ✅ | ✅ | ❌ |
| Assign tasks to Employees | ✅ | ✅ | ❌ |
| View all tasks (system-wide) | ✅ | ❌ | ❌ |
| View tasks assigned by them | ✅ | ✅ | ❌ |
| View own assigned tasks | ✅ | ✅ | ✅ |
| Update task status | ✅ | ✅ | ✅ |
| Submit task completion | ❌ | ❌ | ✅ |
| Approve / Reject submissions | ✅ | ✅ | ❌ |
| Comment on tasks | ✅ | ✅ | ✅ |
| View dashboards | ✅ | ✅ | ✅ |
| Manage users (deactivate) | ✅ | ✅ (Employees only) | ❌ |
| View late submission reports | ✅ | ✅ | ❌ |

---

## 4. User Creation Flow

### Hierarchy
```
Super Admin
  └── Creates → Admin
  └── Creates → Employee

Admin
  └── Creates → Employee (within their team only)

Employee
  └── Cannot create any user
```

### Creation Process
1. Admin or Super Admin fills a **Create User** form (name, email, role)
2. System **auto-generates a temporary password**
3. System sends a **welcome email** with login credentials (Nodemailer / Resend)
4. `mustChangePassword` flag is set to `true` in the database
5. On first login, Employee is **redirected to a mandatory password change screen** before accessing the dashboard
6. After password reset, `mustChangePassword` is set to `false`

### Rules
- No public registration page — all accounts are invite-only
- Admin can only create Employees, not other Admins
- Super Admin can create both Admins and Employees
- Each user's `createdBy` field stores the ID of who created them (audit trail)

---

## 5. Task Lifecycle

```
Pending → In Progress → Submitted → Approved / Rejected
```

| Status | Description |
|---|---|
| Pending | Task assigned, Employee has not started yet |
| In Progress | Employee acknowledged and started working |
| Submitted | Employee submitted with notes and optional file |
| Approved | Admin / Super Admin verified and approved |
| Rejected | Sent back with reason; Employee must resubmit |

---

## 6. Task Fields

| Field | Type | Description |
|---|---|---|
| `task_id` | UUID | Unique identifier |
| `title` | String | Short task title |
| `description` | Text | Detailed task description |
| `assigned_to` | FK (User) | Employee the task is assigned to |
| `assigned_by` | FK (User) | Admin / Super Admin who assigned it |
| `priority` | Enum | Low, Medium, High, Urgent |
| `status` | Enum | Pending, In Progress, Submitted, Approved, Rejected |
| `assign_date` | DateTime | When task was created and assigned |
| `due_date` | DateTime | Deadline for task completion |
| `submitted_date` | DateTime | When Employee submitted the task |
| `is_late` | Boolean | Auto-set `true` if submitted_date > due_date |
| `completion_notes` | Text | Employee's notes on submission |
| `file_attachment` | URL | Optional file upload (stored on AWS S3) |
| `created_at` | DateTime | Record creation timestamp |
| `updated_at` | DateTime | Last update timestamp |

---

## 7. Late Submission & Overdue Logic

Two distinct states are tracked separately:

| State | Condition | Where Shown |
|---|---|---|
| **Overdue** | Past `due_date` and task NOT yet submitted | Live on dashboards (dynamic) |
| **Late Submitted** | `submitted_date > due_date` at time of submission | Stored permanently as `is_late = true` |

- `is_late` is set **at submission time** — no cron job required
- Overdue tasks are calculated **on the fly** using `due_date < NOW() AND status NOT IN (SUBMITTED, APPROVED, REJECTED)`
- Both states are color-coded red/orange in the UI
- Admins and Super Admins can export a **Late Submission Report**

---

## 8. Comment System

- Any user involved in a task (assigner or assignee) can comment
- Comments are a **flat list** ordered by timestamp (oldest first)
- Each comment stores: `author`, `content`, `createdAt`
- Comments are **immutable** after posting — no edit or delete (preserves audit trail)
- **No hard limit** on number of comments per task
- API supports **pagination** (`?page=1&limit=20`) for tasks with many comments

---

## 9. Priority Levels

| Priority | Use Case |
|---|---|
| Low | Non-urgent background tasks |
| Medium | Default priority for standard work |
| High | Important tasks needing quick attention |
| Urgent | Critical tasks requiring immediate action |

Priority is set at task creation and can be updated by Admin / Super Admin at any time.

---

## 10. Dashboard Requirements

### Super Admin Dashboard
- Stats cards: Total Tasks, Pending, In Progress, Submitted, Approved, Overdue, Late Submissions
- Admin list with their active task load
- System-wide recent activity feed
- Quick actions: Create Admin, Create Employee, Assign Task

### Admin Dashboard
- Tasks assigned by them (filterable by status, priority, employee, due date)
- Employee-wise task status table
- Overdue and late task counts
- Quick action: Assign Task, Create Employee

### Employee Dashboard
- My Tasks grouped by status (Pending, In Progress, Submitted, Approved)
- Due Today section (highlighted)
- Overdue tasks (red highlight)
- Completed / Approved tasks archive

---

## 11. Notifications (Phase 4)

| Trigger | Recipient | Channel |
|---|---|---|
| Task assigned | Employee | Email |
| Task deadline approaching (24h) | Employee | Email |
| Task submitted | Assigning Admin | Email |
| Task approved / rejected | Employee | Email |
| New account created | New user | Email (with temp credentials) |

---

## 12. Non-Functional Requirements

- Mobile-responsive UI (works on phones and tablets)
- JWT-based authentication via HTTP-only cookies
- Role-based route protection on all pages and API routes
- All timestamps stored and compared in **UTC**
- File uploads via AWS S3 (max 10MB, allowed types: PDF, PNG, JPEG, DOCX)
- API response time < 500ms for standard queries
- Passwords hashed with bcrypt (salt rounds: 12)
- `mustChangePassword` enforced on first login for all new accounts
