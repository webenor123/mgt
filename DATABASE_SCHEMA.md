# Database Schema
## Internal Task Management System

---

## Entity Relationship Overview

```
User (1) ──< Task (assigned_to)
User (1) ──< Task (assigned_by)
Task (1) ──< Comment
User (1) ──< Comment
User (1) ──< User (created_by SuperAdmin → Admin)
```

---

## Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  SUPER_ADMIN
  ADMIN
  EMPLOYEE
}

enum TaskStatus {
  PENDING
  IN_PROGRESS
  SUBMITTED
  APPROVED
  REJECTED
}

enum Priority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

model User {
  id            String    @id @default(uuid())
  name          String
  email         String    @unique
  password      String
  role          Role      @default(EMPLOYEE)
  createdBy     String?   // SuperAdmin's ID who created this Admin
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  assignedTasks   Task[]    @relation("AssignedTo")
  createdTasks    Task[]    @relation("AssignedBy")
  comments        Comment[]
}

model Task {
  id               String     @id @default(uuid())
  title            String
  description      String
  priority         Priority   @default(MEDIUM)
  status           TaskStatus @default(PENDING)

  assignedToId     String
  assignedById     String

  assignDate       DateTime   @default(now())
  dueDate          DateTime
  submittedDate    DateTime?
  isLate           Boolean    @default(false)

  completionNotes  String?
  fileUrl          String?

  createdAt        DateTime   @default(now())
  updatedAt        DateTime   @updatedAt

  assignedTo       User       @relation("AssignedTo", fields: [assignedToId], references: [id])
  assignedBy       User       @relation("AssignedBy", fields: [assignedById], references: [id])
  comments         Comment[]
}

model Comment {
  id        String   @id @default(uuid())
  content   String
  taskId    String
  authorId  String
  createdAt DateTime @default(now())

  task      Task     @relation(fields: [taskId], references: [id])
  author    User     @relation(fields: [authorId], references: [id])
}
```

---

## Key Index Recommendations

```sql
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
CREATE INDEX idx_comments_task_id ON comments(task_id);
```

---

## Late Submission Logic (DB Level)

When a task is submitted, run:

```sql
UPDATE tasks
SET submitted_date = NOW(),
    status = 'SUBMITTED',
    is_late = (NOW() > due_date)
WHERE id = $1;
```
