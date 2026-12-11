import * as userModel from "../models/userModel.ts";
import { AppError } from "./AppError.ts";
import { isCorrectPassword } from "./password.ts";
import { validCurrentPassword } from "./validateAccount.ts";

// Throws a 400 unless `password` is this user's password. It isn't a 401,
// because the frontend takes a 401 to mean "logged out".
export async function confirmPassword(
  userId: string,
  password: unknown,
  field: string,
) {
  const given = validCurrentPassword(password, field);
  const hash = await userModel.getPassword(userId);
  if (!hash || !(await isCorrectPassword(given, hash))) {
    throw new AppError("That password is incorrect.", 400, field);
  }
}
