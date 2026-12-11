import { Link } from "react-router";
import ScoreDonut from "../../../components/ui/ScoreDonut";
import {
  NEEDS_REVIEW_BELOW,
  type SetRef,
  type SubjectScore,
  type TestedSet,
} from "../types";
import { plural } from "../plural";
import DashboardPanel, { Columns, WhenCell } from "./DashboardPanel";
import {
  cell,
  rowButtonPrimary,
  rowButtonSecondary,
  textLink,
} from "./tableStyles";

// A subject's name, linking to its sets in Study.
function SubjectLink({ slug, name }: { slug: string; name: string }) {
  return (
    <Link to={`/study/${slug}`} className={textLink}>
      {name}
    </Link>
  );
}

// A set's name, linking to its overview page in Study.
function SetLink({ set }: { set: SetRef }) {
  return (
    <Link to={`/study/${set.subjectSlug}/${set.setSlug}`} className={textLink}>
      {set.name}
    </Link>
  );
}

// Every tested subject: its average, best and worst set, and when it was
// last studied and tested.
export function SubjectOverview({ subjects }: { subjects: SubjectScore[] }) {
  return (
    <DashboardPanel
      title="Subject Overview"
      info="Each subject's average across the sets you've tested, with its best and worst set. Sets you haven't tested don't count."
      count={plural(subjects.length, "subject")}
      empty="Take a test and its subject will show up here."
      isEmpty={subjects.length === 0}
      columns={
        <Columns
          labels={[
            "Subject",
            "Average",
            "Best Set",
            "Worst Set",
            "Last Studied",
            "Last Tested",
          ]}
        />
      }
    >
      {subjects.map((s) => (
        <tr key={s.subjectId}>
          <th scope="row" className={`${cell} text-left font-semibold`}>
            <SubjectLink slug={s.subjectSlug} name={s.name} />
          </th>
          <td className={cell}>
            <ScoreDonut score={s.score} size="sm" />
          </td>
          <td className={cell}>
            <SetLink set={s.best} />
          </td>
          <td className={cell}>
            {s.weakest ? (
              <SetLink set={s.weakest} />
            ) : (
              <span className="text-muted-200">—</span>
            )}
          </td>
          <WhenCell ms={s.lastStudiedAt} />
          <WhenCell ms={s.lastTestedAt} />
        </tr>
      ))}
    </DashboardPanel>
  );
}

// Needs Review and Test History share their columns: a set, its latest
// score, when it was last studied and tested, and buttons to study or
// test it again.
function SetsWithActions({
  title,
  info,
  empty,
  sets,
}: {
  title: string;
  info: string;
  empty: string;
  sets: TestedSet[];
}) {
  return (
    <DashboardPanel
      title={title}
      info={info}
      count={plural(sets.length, "set")}
      empty={empty}
      isEmpty={sets.length === 0}
      columns={
        <Columns
          labels={[
            "Subject",
            "Set",
            "Recent Score",
            "Last Studied",
            "Last Tested",
            "",
          ]}
        />
      }
    >
      {sets.map((s) => {
        const path = `${s.subjectSlug}/${s.setSlug}`;
        return (
          <tr key={s.setId}>
            <td className={cell}>
              <SubjectLink slug={s.subjectSlug} name={s.subjectName} />
            </td>
            <th scope="row" className={`${cell} text-left font-semibold`}>
              <SetLink set={s} />
            </th>
            <td className={cell}>
              <ScoreDonut score={s.score} size="sm" />
            </td>
            <WhenCell ms={s.lastStudiedAt} />
            <WhenCell ms={s.lastTestedAt} />
            <td className={cell}>
              <div className="flex justify-end gap-2">
                {/* Every row has a Study and a Test link, so their names
                    include the set to tell them apart; sighted users read
                    it from the row. */}
                <Link
                  to={`/study/${path}`}
                  aria-label={`Study ${s.name}`}
                  className={rowButtonSecondary}
                >
                  Study
                </Link>
                <Link
                  to={`/test/${path}`}
                  aria-label={`Test ${s.name}`}
                  className={rowButtonPrimary}
                >
                  Test
                </Link>
              </div>
            </td>
          </tr>
        );
      })}
    </DashboardPanel>
  );
}

export function NeedsReview({ sets }: { sets: TestedSet[] }) {
  return (
    <SetsWithActions
      title="Needs Review"
      info={`Sets whose latest test scored below ${NEEDS_REVIEW_BELOW}%, lowest first. Study them, then test again to take them off this list.`}
      empty={`Nothing to review: every set you've tested scored ${NEEDS_REVIEW_BELOW}% or more on its latest test.`}
      sets={sets}
    />
  );
}

export function TestHistory({ sets }: { sets: TestedSet[] }) {
  return (
    <SetsWithActions
      title="Test History"
      info="Every set you've tested, most recently tested first, with the score from its latest test."
      empty="Sets you test will be listed here."
      sets={sets}
    />
  );
}

// Sets whose latest test was 100%, with how many times each was tested.
export function MasteredSets({ sets }: { sets: TestedSet[] }) {
  return (
    <DashboardPanel
      title="Mastered Sets"
      info="Sets where every card was mastered on your latest test: graded 4, with none expired."
      count={plural(sets.length, "set")}
      empty="Score 100% on a set's test and it will be listed here."
      isEmpty={sets.length === 0}
      columns={
        <Columns
          labels={[
            "Subject",
            "Set",
            "Total Attempts",
            "Last Studied",
            "Last Tested",
          ]}
        />
      }
    >
      {sets.map((s) => (
        <tr key={s.setId}>
          <td className={cell}>
            <SubjectLink slug={s.subjectSlug} name={s.subjectName} />
          </td>
          <th scope="row" className={`${cell} text-left font-semibold`}>
            <SetLink set={s} />
          </th>
          <td className={`${cell} font-mono`}>{s.attempts}</td>
          <WhenCell ms={s.lastStudiedAt} />
          <WhenCell ms={s.lastTestedAt} />
        </tr>
      ))}
    </DashboardPanel>
  );
}
