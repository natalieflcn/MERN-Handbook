// An error we expect and can explain to the user, such as a subject that
// doesn't exist. Throw one anywhere in a route and the error handler
// (controllers/errorController.ts) sends it as the response:
//
//   throw new AppError("This subject doesn't exist.", 404);
//
// `field` names the form field the message belongs to, such as "email".
export class AppError extends Error {
  readonly statusCode: number;
  // JSend: "fail" is the request's fault (4xx), "error" is the server's (5xx).
  readonly status: "fail" | "error";
  readonly field?: string;
  // Marks an error as expected. Bugs throw ordinary errors, which lack this.
  readonly isOperational = true;

  constructor(message: string, statusCode: number, field?: string) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.status = statusCode < 500 ? "fail" : "error";
    this.field = field;
  }
}
