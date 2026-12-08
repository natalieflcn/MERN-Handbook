import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { renderRoutes, STUDENT } from "../../../test/renderWithProviders";
import StudentRoutes from "../../../router/StudentRoutes";

// Uses the real mock content and seeded history, through the real route.
const render = () => renderRoutes(StudentRoutes, { route: "/dashboard", user: STUDENT });

describe("dashboard page", () => {
  it("renders for a student, with numbers from the seeded history", async () => {
    await render();
    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    // Variables & Scope's latest seeded attempt is ~80%: tested, not "untested".
    expect(screen.getAllByText(/Variables & Scope \d+/).length).toBeGreaterThan(0);
    expect(screen.getByText("Tests taken").nextElementSibling).toHaveTextContent(/^\d+$/);
  });
});
