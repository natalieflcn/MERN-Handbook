// Tells TypeScript what our middleware adds to `req` (middleware/auth.ts).
declare global {
  namespace Express {
    interface Request {
      // The logged-in user's id and role. Undefined for guests.
      userId?: string;
      userRole?: "student" | "admin";
    }
  }
}

export {};
