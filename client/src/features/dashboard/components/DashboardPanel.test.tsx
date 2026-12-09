import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import DashboardPanel, { Columns } from "./DashboardPanel";

function setup(labels: string[]) {
  render(
    <DashboardPanel
      title="Panel"
      info="About this panel."
      count="1 row"
      empty="Nothing here."
      isEmpty={false}
      columns={<Columns labels={labels} />}
    >
      <tr>
        {labels.map((label, i) => (
          <td key={i}>{label}</td>
        ))}
      </tr>
    </DashboardPanel>,
  );
}

describe("Columns", () => {
  it("makes a column header per label, in capitals", () => {
    setup(["Set", "Study Sessions", "Last Active"]);
    const headers = screen.getAllByRole("columnheader");
    expect(headers.map((h) => h.textContent)).toEqual([
      "SET",
      "STUDY SESSIONS",
      "LAST ACTIVE",
    ]);
    for (const h of headers) expect(h).toHaveAttribute("scope", "col");
  });

  it("names a column with an empty label Actions for screen readers only", () => {
    setup(["Set", ""]);
    const actions = screen.getByRole("columnheader", { name: "Actions" });
    expect(screen.getByText("Actions")).toHaveClass("sr-only");
    expect(actions).toHaveAttribute("scope", "col");
  });
});
