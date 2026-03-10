# API Design Document
## Internal Task Management System

**Base URL:** `/api`  
**Auth:** Bearer JWT token (via NextAuth)  
**Format:** JSON

---

## Authentication

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/auth/login` | Login, returns JWT | Public |
| POST | `/api/auth/logout` | Invalidate session | All |
| GET | `/api/auth/me` | Get current user profile | All |

---

## User Management

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/users` | List all users | Super Admin |
| POST | `/api/users` | Create Admin or Employee | Super Admin / Admin |
| GET | `/api/users/:id` | Get user by ID | Super Admin / Admin |
| PATCH | `/api/users/:id` | Update user details | Super Admin |
| DELETE | `/api/users/:id` | Deactivate user | Super Admin |

---

## Task Management

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/tasks` | List tasks (filtered by role) | All |
| POST | `/api/tasks` | Create and assign task | Super Admin / Admin |
| GET | `/api/tasks/:id` | Get task details + comments | All (if involved) |
| PATCH | `/api/tasks/:id` | Update task (status, priority) | Role-dependent |
| POST | `/api/tasks/:id/submit` | Employee submits task | Employee |
| PATCH | `/api/tasks/:id/review` | Approve or Reject | Super Admin / Admin |
| DELETE | `/api/tasks/:id` | Delete task | Super Admin |

### Query Parameters for GET /api/tasks

```
?status=PENDING
?assignedTo=userId
?priority=HIGH
?isLate=true
?page=1&limit=20
```

---

## Comment System

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/tasks/:id/comments` | Get all comments on task | All (if involved) |
| POST | `/api/tasks/:id/comments` | Add comment | All (if involved) |

### Comment Payload

```json
{
  "content": "Please update the progress on this task."
}
```

---

## Dashboard

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/api/dashboard/super-admin` | Aggregated stats for Super Admin | Super Admin |
| GET | `/api/dashboard/admin` | Admin-specific stats | Admin |
| GET | `/api/dashboard/employee` | Employee task summary | Employee |

---

## File Upload

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/api/upload` | Get S3 presigned URL | Employee |

---

## Response Format

### Success
```json
{
  "success": true,
  "data": { ... },
  "message": "Task created successfully"
}
```

### Error
```json
{
  "success": false,
  "error": "Unauthorized",
  "statusCode": 401
}
```
