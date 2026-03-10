# Security Document

## Internal Task Management System

---

## Authentication

- **JWT-based** via NextAuth.js

- Tokens stored in **HTTP-only cookies** (not localStorage)

- Token expiry: 8 hours (access), 7 days (refresh optional)

- Passwords hashed with **bcrypt** (salt rounds: 12)

---

## Authorization (RBAC)

Every API route validates:

1. Token validity

2. User role vs required role for endpoint

3. Resource ownership (e.g., employee can only access their own tasks)

Middleware example:

```typescript

export function requireRole(...roles: Role[]) {

  return (req, res, next) => {

    if (!roles.includes(req.user.role)) {

      return res.status(403).json({ error: "Forbidden" });

    }

    next();

  };

}

```

---

## Data Validation

- All inputs validated with **Zod** on both client and server

- SQL injection prevented by **Prisma ORM** (parameterized queries)

- File uploads validated: type (PDF, PNG, JPEG, DOCX), max size 10MB

---

## File Storage

- Files stored in **AWS S3** private bucket

- Access via **presigned URLs** (15-minute expiry)

- Never expose raw S3 URLs publicly

---

## Other Best Practices

- HTTPS enforced in production

- CORS restricted to internal domain

- Rate limiting on auth endpoints (max 5 attempts/minute)

- Audit log: all task status changes stored with actor + timestamp

- No sensitive data (passwords, tokens) logged
 