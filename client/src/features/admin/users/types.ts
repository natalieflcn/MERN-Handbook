import type { ListOptions } from "../../content/types";

// Accounts as the admin Users pages show them. Times are in ms since the
// epoch.

interface UserBase {
  id: string;
  name: string;
  email: string;
  joinedAt: number;
}

export interface StudentSummary extends UserBase {
  role: "student";
  // The average of their latest score on each set they've tested, a whole
  // percent. Null before their first test.
  averageScore: number | null;
}

export interface AdminSummary extends UserBase {
  role: "admin";
  // What they've added that still exists.
  subjectsCreated: number;
  setsCreated: number;
  cardsCreated: number;
}

export type UserSummary = StudentSummary | AdminSummary;

// The figures across the top of a student's profile.
export interface StudentStats {
  // When their last test or study session ended. Null if they've done
  // neither.
  lastActiveAt: number | null;
  testsTaken: number;
  questionsAnswered: number;
  questionsMastered: number;
}

export type StudentProfileData = StudentSummary & StudentStats;

// One finished test in a student's history.
export interface StudentTest {
  id: string;
  subjectName: string;
  setName: string;
  endedAt: number;
  score: number;
}

export type StudentSort = "joined" | "name" | "score";
export type AdminSort = "joined" | "name" | "cards";
export type StudentListOptions = ListOptions<StudentSort>;
export type AdminListOptions = ListOptions<AdminSort>;
