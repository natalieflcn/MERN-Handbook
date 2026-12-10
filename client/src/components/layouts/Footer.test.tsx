import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderRoutes } from "../../test/renderWithProviders";
import Footer from "./Footer";

// The URLs are placeholders, so only the links' names and count are pinned.

describe("Footer", () => {
  it("has three icon links named Website, LinkedIn and GitHub", async () => {
    await renderRoutes([{ path: "*", element: <Footer /> }]);
    const footer = screen.getByRole("contentinfo");
    const links = within(footer).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("aria-label"))).toEqual([
      "Website",
      "LinkedIn",
      "GitHub",
    ]);
    for (const name of ["Website", "LinkedIn", "GitHub"]) {
      expect(within(footer).getByRole("link", { name })).toHaveAttribute(
        "href",
      );
    }
  });
});
