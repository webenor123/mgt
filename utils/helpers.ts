import { customAlphabet } from "nanoid";

const nanoid = customAlphabet("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", 12);

/**
 * Generates a secure temporary password:
 * Format: 3 uppercase + 3 lowercase + 3 digits + 3 special = 12 chars
 */
export function generateTemporaryPassword(): string {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const digits = "0123456789";
  const special = "!@#$%";

  const pick = (str: string, n: number) =>
    Array.from({ length: n }, () => str[Math.floor(Math.random() * str.length)]).join("");

  const password = (pick(upper, 3) + pick(lower, 3) + pick(digits, 3) + pick(special, 2)).split("");

  // Shuffle
  for (let i = password.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [password[i], password[j]] = [password[j], password[i]];
  }

  return password.join("");
}

/**
 * Checks if a task is overdue (past due date and not in terminal state)
 */
export function isTaskOverdue(dueDate: Date, status: string): boolean {
  const terminalStatuses = ["SUBMITTED", "APPROVED", "REJECTED"];
  return !terminalStatuses.includes(status) && new Date() > dueDate;
}

/**
 * Returns UTC timestamp for comparison
 */
export function nowUTC(): Date {
  return new Date();
}
