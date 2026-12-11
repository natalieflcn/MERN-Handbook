import { Link } from "react-router";
import { scoreTone } from "../../../../components/ui/scoreTone";
import DashboardPanel, {
  Columns,
  WhenCell,
} from "../../../dashboard/components/DashboardPanel";
import {
  cell,
  rowButtonSecondary,
  textLink,
} from "../../../dashboard/components/tableStyles";
import { plural } from "../../../dashboard/plural";
import { paths } from "../../content/paths";
import { joinedFormat } from "../../users/joinedFormat";
import { usersPaths } from "../../users/paths";
import {
  MIN_STUDENTS_FOR_STRUGGLING,
  TOP_ROWS,
  type AdminCards,
  type CardMisses,
  type ScoredSet,
  type SetActivity,
  type StudentActivity,
} from "../types";

// The admin dashboard's tables, in the student dashboard's fixed-height
// scrolling panels (DashboardPanel). People link to their Users profile;
// sets and subjects to their admin content pages.

// The first cell of a row, which names it.
const rowHead = `${cell} text-left font-semibold`;
const number = `${cell} font-mono`;

// A student's or admin's name, as the row's heading, linking to their
// profile.
function PersonHead({ id, name }: { id: string; name: string }) {
  return (
    <th scope="row" className={rowHead}>
      <Link to={usersPaths.user(id)} className={textLink}>
        {name}
      </Link>
    </th>
  );
}

// "View Profile" at the row's end, read as "View Profile of Maya Chen".
// Looks like the Users page's (users/components/userCells.tsx), which
// takes a whole account rather than a dashboard row.
function ViewProfileCell({ id, name }: { id: string; name: string }) {
  return (
    <td className={`${cell} text-right`}>
      <Link to={usersPaths.user(id)} className={rowButtonSecondary}>
        View profile <span className="sr-only">of {name}</span>
      </Link>
    </td>
  );
}

// What SetCells needs to link a set and its subject.
interface SetRef {
  setName: string;
  setSlug: string;
  subjectName: string;
  subjectSlug: string;
}

// A set (the row's heading) and its subject, each linking to its admin
// page.
function SetCells({ set }: { set: SetRef }) {
  return (
    <>
      <th scope="row" className={rowHead}>
        <Link to={paths.set(set.subjectSlug, set.setSlug)} className={textLink}>
          {set.setName}
        </Link>
      </th>
      <td className={cell}>
        <Link to={paths.subject(set.subjectSlug)} className={textLink}>
          {set.subjectName}
        </Link>
      </td>
    </>
  );
}

const setRef = (s: SetActivity): SetRef => ({ ...s, setName: s.name });

// A percentage in its score band's color, or "—" when there isn't one.
// 19px bold counts as large text, so even the darkest red is readable
// (see scoreTone).
function ScoreCell({ score }: { score: number | null }) {
  if (score === null) {
    return (
      <td className={`${cell} text-muted-200`}>
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not tested yet</span>
      </td>
    );
  }
  return (
    <td
      className={`${cell} font-display text-[19px] font-bold tabular-nums ${scoreTone(score).text}`}
    >
      {score}%
    </td>
  );
}

function JoinedCell({ ms }: { ms: number }) {
  return (
    <td className={`${cell} whitespace-nowrap`}>{joinedFormat.format(ms)}</td>
  );
}

export function NewestStudents({ students }: { students: StudentActivity[] }) {
  return (
    <DashboardPanel
      title="Newest Students"
      info={`The last ${TOP_ROWS} students who recently joined.`}
      count={plural(students.length, "student")}
      empty="Students who sign up will be listed here."
      isEmpty={students.length === 0}
      columns={<Columns labels={["Student", "Email", "Joined", ""]} />}
    >
      {students.map((s) => (
        <tr key={s.id}>
          <PersonHead id={s.id} name={s.name} />
          <td className={cell}>{s.email}</td>
          <JoinedCell ms={s.joinedAt} />
          <ViewProfileCell id={s.id} name={s.name} />
        </tr>
      ))}
    </DashboardPanel>
  );
}

export function MostActiveStudents({
  students,
}: {
  students: StudentActivity[];
}) {
  return (
    <DashboardPanel
      title="Most Active Students"
      info={`The ${TOP_ROWS} students with the most study session and test taking activity.`}
      count={plural(students.length, "student")}
      empty="Students who take tests or study will be listed here."
      isEmpty={students.length === 0}
      columns={
        <Columns
          labels={[
            "Student",
            "Tests",
            "Study Sessions",
            "Joined",
            "Last Active",
            "",
          ]}
        />
      }
    >
      {students.map((s) => (
        <tr key={s.id}>
          <PersonHead id={s.id} name={s.name} />
          <td className={number}>{s.testsTaken}</td>
          <td className={number}>{s.studySessions}</td>
          <JoinedCell ms={s.joinedAt} />
          <WhenCell ms={s.lastActiveAt} />
          <ViewProfileCell id={s.id} name={s.name} />
        </tr>
      ))}
    </DashboardPanel>
  );
}

export function PopularSets({ sets }: { sets: SetActivity[] }) {
  return (
    <DashboardPanel
      title="Popular Sets"
      info={`The ${TOP_ROWS} sets practiced most, counting tests and completed study sessions together. Average Score is the mean of each student's latest score on the set.`}
      count={plural(sets.length, "set")}
      empty="Sets students test or study will be listed here."
      isEmpty={sets.length === 0}
      columns={
        <Columns
          labels={[
            "Set",
            "Subject",
            "Tests",
            "Study Sessions",
            "Average Score",
          ]}
        />
      }
    >
      {sets.map((s) => (
        <tr key={s.setId}>
          <SetCells set={setRef(s)} />
          <td className={number}>{s.testsTaken}</td>
          <td className={number}>{s.studySessions}</td>
          <ScoreCell score={s.averageScore} />
        </tr>
      ))}
    </DashboardPanel>
  );
}

export function StrugglingSets({ sets }: { sets: ScoredSet[] }) {
  return (
    <DashboardPanel
      title="Struggling Sets"
      info={`The ${TOP_ROWS} sets with the lowest average score (the mean of each student's latest score on the set). Only sets at least ${MIN_STUDENTS_FOR_STRUGGLING} students have tested count.`}
      count={plural(sets.length, "set")}
      empty={`Sets tested by at least ${MIN_STUDENTS_FOR_STRUGGLING} students will be ranked here.`}
      isEmpty={sets.length === 0}
      columns={
        <Columns
          labels={[
            "Set",
            "Subject",
            "Average Score",
            "Students Tested",
            "Tests",
          ]}
        />
      }
    >
      {sets.map((s) => (
        <tr key={s.setId}>
          <SetCells set={setRef(s)} />
          <ScoreCell score={s.averageScore} />
          <td className={number}>{s.studentsTested}</td>
          <td className={number}>{s.testsTaken}</td>
        </tr>
      ))}
    </DashboardPanel>
  );
}

// The share of a card's test answers that were misses, a whole percent.
function missRate(card: CardMisses): number {
  return Math.round((card.misses / card.answers) * 100);
}

export function MostMissedQuestions({ cards }: { cards: CardMisses[] }) {
  return (
    <DashboardPanel
      title="Most Missed Questions"
      info={`The ${TOP_ROWS} cards most often missed in tests (graded 1 or expired).`}
      count={plural(cards.length, "question")}
      empty="Cards answered in tests will be ranked here."
      isEmpty={cards.length === 0}
      columns={
        <Columns
          labels={["Question", "Set", "Subject", "Answers", "Miss Rate"]}
        />
      }
    >
      {cards.map((c) => (
        <tr key={c.cardId}>
          <th scope="row" className={`${rowHead} max-w-[320px]`}>
            {c.question}
          </th>
          <td className={cell}>
            <Link to={paths.set(c.subjectSlug, c.setSlug)} className={textLink}>
              {c.setName}
            </Link>
          </td>
          <td className={cell}>
            <Link to={paths.subject(c.subjectSlug)} className={textLink}>
              {c.subjectName}
            </Link>
          </td>
          <td className={number}>{c.answers}</td>
          <td className={`${cell} whitespace-nowrap`}>
            <span className="font-mono text-light-0">{missRate(c)}%</span>
            <span className="block text-[13px] text-muted-200">
              {c.misses} of {c.answers}
            </span>
          </td>
        </tr>
      ))}
    </DashboardPanel>
  );
}

export function CardsByAdmin({ admins }: { admins: AdminCards[] }) {
  return (
    <DashboardPanel
      title="Cards Created by Admins"
      info="How many cards each admin has created."
      count={plural(admins.length, "admin")}
      empty="No admins yet."
      isEmpty={admins.length === 0}
      columns={
        <Columns labels={["Admin", "Email", "Cards Created", "Joined"]} />
      }
    >
      {admins.map((a) => (
        <tr key={a.id}>
          <PersonHead id={a.id} name={a.name} />
          <td className={cell}>{a.email}</td>
          <td className={number}>{a.cardsCreated}</td>
          <JoinedCell ms={a.joinedAt} />
        </tr>
      ))}
    </DashboardPanel>
  );
}
