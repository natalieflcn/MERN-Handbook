import type { StudentSummary, StudentTest } from "../../../auth/mockUsersApi";
import type { StudentStats } from "../../../auth/mockStudentActivity";
import type { Page } from "../../../content/types";
import { formatLastActive } from "../lastActive";
import ProfileStats from "./ProfileStats";
import StudentTestHistory from "./StudentTestHistory";
import StudentProfileSection from "./StudentProfileSection";
import StudentPasswordSection from "./StudentPasswordSection";
import DeleteStudentSection from "./DeleteStudentSection";

interface StudentProfileProps {
  student: StudentSummary;
  stats: StudentStats;
  // Page 1 of their tests, from the loader.
  tests: Page<StudentTest>;
}

// The body of a student's profile (UserProfilePage gives the header): what
// they've done first, then managing the account.
function StudentProfile({ student, stats, tests }: StudentProfileProps) {
  return (
    <>
      <ProfileStats
        variant="flat"
        stats={[
          { label: "Last Active", value: formatLastActive(stats.lastActiveAt) },
          { label: "Tests Taken", value: stats.testsTaken },
          { label: "Questions Answered", value: stats.questionsAnswered },
          { label: "Questions Mastered", value: stats.questionsMastered },
        ]}
      />

      <StudentTestHistory studentId={student.id} initial={tests} />

      <div className="flex flex-col gap-8">
        {/* Side by side on large screens; stacked below that, where two
            columns would squeeze the fields. */}
        <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
          <StudentProfileSection student={student} />
          <StudentPasswordSection student={student} />
        </div>
        <DeleteStudentSection student={student} />
      </div>
    </>
  );
}

export default StudentProfile;
