import type { Page } from "../../../content/types";
import { formatLastActive } from "../lastActive";
import type { StudentProfileData, StudentTest } from "../types";
import ProfileStats from "./ProfileStats";
import StudentTestHistory from "./StudentTestHistory";
import StudentProfileSection from "./StudentProfileSection";
import StudentPasswordSection from "./StudentPasswordSection";
import DeleteStudentSection from "./DeleteStudentSection";

interface StudentProfileProps {
  student: StudentProfileData;
  // Page 1 of their tests, from the loader.
  tests: Page<StudentTest>;
}

// The body of a student's profile (UserProfilePage gives the header): what
// they've done first, then managing the account.
function StudentProfile({ student, tests }: StudentProfileProps) {
  return (
    <>
      <ProfileStats
        variant="flat"
        stats={[
          {
            label: "Last Active",
            value: formatLastActive(student.lastActiveAt),
          },
          { label: "Tests Taken", value: student.testsTaken },
          { label: "Questions Answered", value: student.questionsAnswered },
          { label: "Questions Mastered", value: student.questionsMastered },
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
