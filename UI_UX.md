# UI/UX Specification

## Internal Task Management System

---

## Design Principles

- Clean, minimal interface — no unnecessary UI clutter

- Mobile-first responsive design

- Color-coded task status and priority badges

- Consistent sidebar navigation per role

---

## Color System

| Status/Priority | Color |

|---|---|

| Pending | Gray |

| In Progress | Blue |

| Submitted | Yellow |

| Approved | Green |

| Rejected | Red |

| Overdue | Dark Red / Orange |

| Late Submitted | Orange badge |

| Urgent Priority | Red badge |

---

## Pages & Components

### 1. Login Page

- Email + Password form

- JWT stored in HTTP-only cookie

- Redirect based on role after login

### 2. Super Admin Dashboard

- Stats cards: Total Tasks, Pending, In Progress, Overdue, Late Submissions

- Admin list with their task load

- Recent activity feed

- Quick action: Create Admin, Assign Task

### 3. Admin Dashboard

- My assigned tasks overview

- Employee task status table

- Filter by: status, priority, due date, employee

- Quick action: Assign Task

### 4. Employee Dashboard

- My Tasks (Kanban or List view)

- Due Today section (highlighted)

- Overdue section (red highlight)

- Completed tasks archive

### 5. Task Detail Page

- Task info: title, description, priority badge, status badge

- Dates section: Assign Date | Due Date | Submitted Date

- Late badge (if applicable)

- Status action buttons (role-based)

  - Employee: "Mark In Progress", "Submit Task"

  - Admin/Super Admin: "Approve", "Reject"

- File attachment section

- Comment thread at bottom

  - Comment input box

  - Comment list (author avatar, name, timestamp, message)

### 6. Create/Assign Task Modal

- Fields: Title, Description, Assign To (dropdown), Priority, Due Date

- Submit button triggers POST /api/tasks

### 7. User Management (Super Admin)

- Table: Name, Email, Role, Status, Created Date

- Add Admin button

- Deactivate toggle

---

## Navigation Structure

### Super Admin Sidebar

- Dashboard

- All Tasks

- Manage Admins

- Manage Employees

- Reports

- Settings

### Admin Sidebar

- Dashboard

- My Assigned Tasks

- Manage Employees

- Reports

### Employee Sidebar

- Dashboard

- My Tasks

- Completed

---

## Task Card Component

```

┌─────────────────────────────────────┐

│ [HIGH] Fix login bug          [⋯]   │

│ Assigned by: Ravi Kumar             │

│ Due: 05 Mar 2026        [OVERDUE 🔴]│

│ Status: [IN PROGRESS]               │

└─────────────────────────────────────┘

```
 