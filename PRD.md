# Product Requirements Document (PRD)
## Internal Task Management System

**Version:** 1.0  
**Date:** March 2026  
**Author:** Internal Team  

---

## 1. Overview

An internal web application to assign, track, and manage tasks across three user roles: **Super Admin**, **Admin**, and **Employee**. The system enforces accountability through status workflows, deadline tracking, late submission flags, and task-level comments.

---

## 2. Goals

- Eliminate informal follow-ups via a structured task pipeline
- Provide role-based visibility into task progress
- Automatically flag overdue or late-submitted tasks
- Enable contextual communication through task comments

---

## 3. User Roles & Permissions

| Feature | Super Admin | Admin | Employee |
|---|---|---|---|
| Create/manage Admins | ✅ | ❌ | ❌ |
| Assign tasks to Employees | ✅ | ✅ | ❌ |
| View all tasks | ✅ | ✅ (own team) | ❌ |
| View own tasks | ✅ | ✅ | ✅ |
| Update task status | ✅ | ✅ | ✅ |
| Submit task completion | ❌ | ❌ | ✅ |
| Approve/Reject submissions | ✅ | ✅ | ❌ |
| Comment on tasks | ✅ | ✅ | ✅ |
| View dashboards | ✅ | ✅ | ✅ |
| Manage users (Employees) | ✅ | ✅ | ❌ |

---

## 4. Task Lifecycle

```
Pending → In Progress → Submitted → Approved / Rejected
```

- **Pending:** Task assigned, not yet started
- **In Progress:** Employee has acknowledged and started
- **Submitted:** Employee has submitted with notes/files
- **Approved:** Admin/Super Admin verified completion
- **Rejected:** Sent back with reason; Employee must resubmit

---

## 5. Task Fields

| Field | Type | Description |
|---|---|---|
| `task_id` | UUID | Unique identifier |
| `title` | String | Short task title |
| `description` | Text | Detailed task description |
| `assigned_to` | FK (User) | Employee assigned |
| `assigned_by` | FK (User) | Admin/Super Admin who assigned |
| `priority` | Enum | Low, Medium, High, Urgent |
| `status` | Enum | Pending, In Progress, Submitted, Approved, Rejected |
| `assign_date` | DateTime | When task was created/assigned |
| `due_date` | DateTime | Deadline |
| `submitted_date` | DateTime | When Employee submitted |
| `is_late` | Boolean | Auto-set if submitted_date > due_date |
| `completion_notes` | Text | Employee's submission notes |
| `file_attachment` | URL | Optional file (S3) |
| `created_at` | DateTime | Record creation time |
| `updated_at` | DateTime | Last update time |

---

## 6. Comment System

- Any role can comment on a task they are part of
- Comments are threaded (flat list, ordered by timestamp)
- Each comment stores: `author`, `content`, `timestamp`
- Comments are **not editable** after posting (audit trail)

---

## 7. Late Submission Logic

- System compares `submitted_date` vs `due_date` at submission time
- If `submitted_date > due_date`, flag `is_late = true`
- Overdue tasks (not yet submitted past due_date) shown separately in dashboards
- Late/overdue tasks highlighted in red on dashboards

---

## 8. Dashboard Requirements

### Super Admin
- Total tasks, Pending, In Progress, Submitted, Approved, Overdue
- All admins and their task loads
- Late submission report

### Admin
- Tasks assigned by them
- Employee-wise task status
- Overdue and late task counts

### Employee
- My Tasks (by status)
- Due Today
- Overdue tasks
- Completed tasks

---

## 9. Priority Levels

`Low` | `Medium` | `High` | `Urgent`

Priority is set at task creation and can be updated by Admin/Super Admin.

---

## 10. Non-Functional Requirements

- Mobile-responsive UI
- JWT-based authentication
- Role-based route protection
- All timestamps stored in UTC
- File uploads via AWS S3
- API response time < 500ms for standard queries
