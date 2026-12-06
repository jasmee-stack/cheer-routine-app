import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Accueil from "@/app/page";

test("la page d'accueil affiche la mention non officielle", () => {
  render(<Accueil />);
  const mention = screen.getByRole("note");
  expect(mention.textContent).toMatch(/non officiel/);
  expect(mention.textContent).toMatch(/sans affiliation avec Varsity/);
});
