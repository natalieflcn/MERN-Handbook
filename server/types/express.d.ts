// Tells TypeScript what our middleware adds to `req` (protect and
// identifyUser in authController.ts).
declare global {
  namespace Express {
    interface Request {
      // The logged-in user. Undefined for guests.
      user?: { id: string; role: "student" | "admin" };
    }
  }
}

export {};
