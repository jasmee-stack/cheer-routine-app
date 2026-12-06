import { describe, expect, test } from "vitest";
import {
  estAutorise,
  filtrerSkills,
  validerBibliotheque,
  validerDivisions,
  type Bibliotheque,
  type Divisions,
  type Skill,
} from "./bibliotheque";
import bibliothequeReelle from "../../donnees/bibliotheque-skills.json";
import divisionsReelles from "../../donnees/divisions-international.json";

// Données fictives : aucune valeur officielle.
const skill = (code: string, niveau_min: number, extra: Partial<Skill> = {}): Skill => ({
  code,
  type: "stunt",
  nom: code,
  description: "",
  niveau_min,
  roles_requis: {},
  prerequis: [],
  variantes: [],
  statut: "a_verifier",
  confiance: "faible",
  source: "TEST_SRC",
  ...extra,
});

const TEST_BIBLIO: Bibliotheque = {
  referentiel: "TEST_REF",
  version: "TEST_V1",
  date_effet: "2000-01-01",
  sources: [
    { id: "TEST_SRC", organisme: "Test", titre: "Test", url: "https://exemple.test", version_document: "1", lu_le: "2000-01-01" },
  ],
  skills: [
    skill("TEST_B", 2, { nom: "Élan", type: "saut" }),
    skill("TEST_A", 1, { nom: "Bascule", prerequis: [] }),
    skill("TEST_C", 3, { nom: "Vrille", prerequis: ["TEST_A"] }),
  ],
};

describe("estAutorise", () => {
  test("autorise un skill dont le niveau minimal est inférieur ou égal", () => {
    expect(estAutorise(skill("TEST_X", 2), 2)).toBe(true);
    expect(estAutorise(skill("TEST_X", 2), 3)).toBe(true);
    expect(estAutorise(skill("TEST_X", 2), 1)).toBe(false);
  });
});

describe("filtrerSkills", () => {
  test("garde seulement les skills du niveau, triés par niveau", () => {
    const codes = filtrerSkills(TEST_BIBLIO.skills, { niveau: 2 }).map((s) => s.code);
    expect(codes).toEqual(["TEST_A", "TEST_B"]);
  });

  test("filtre par type", () => {
    const codes = filtrerSkills(TEST_BIBLIO.skills, { niveau: 3, type: "saut" }).map((s) => s.code);
    expect(codes).toEqual(["TEST_B"]);
  });

  test("recherche sans tenir compte des accents ni des majuscules", () => {
    const codes = filtrerSkills(TEST_BIBLIO.skills, { niveau: 3, recherche: " ELAN " }).map((s) => s.code);
    expect(codes).toEqual(["TEST_B"]);
  });
});

describe("validerBibliotheque", () => {
  test("accepte une bibliothèque cohérente", () => {
    expect(validerBibliotheque(TEST_BIBLIO)).toEqual([]);
  });

  test("signale doublons, sources et liens inconnus", () => {
    const erreurs = validerBibliotheque({
      ...TEST_BIBLIO,
      skills: [
        skill("TEST_A", 1),
        skill("TEST_A", 1, { source: "TEST_INCONNUE", variantes: ["TEST_ABSENT"] }),
      ],
    });
    expect(erreurs).toEqual([
      "TEST_A : code en double",
      "TEST_A : source inconnue TEST_INCONNUE",
      "TEST_A : skill lié inconnu TEST_ABSENT",
    ]);
  });
});

describe("validerDivisions", () => {
  test("signale un effectif ou des années incohérents", () => {
    const data: Divisions = {
      referentiel: "TEST_REF",
      version: "TEST_V1",
      date_effet: "2000-01-01",
      sources: TEST_BIBLIO.sources,
      divisions: [
        {
          code: "TEST_DIV",
          libelle: "Test",
          niveaux: [1],
          effectif: { min: 9, max: 3 },
          duree_max_s: 60,
          annees_naissance: { de: 2005, a: 2001 },
          statut: "a_verifier",
          confiance: "faible",
          source: "TEST_SRC",
        },
      ],
    };
    expect(validerDivisions(data)).toEqual([
      "TEST_DIV : effectif min > max",
      "TEST_DIV : années inversées",
    ]);
  });
});

// Contrôle de structure des vrais fichiers (aucune valeur testée).
test("les fichiers du dossier donnees/ sont cohérents", () => {
  expect(validerBibliotheque(bibliothequeReelle as Bibliotheque)).toEqual([]);
  expect(validerDivisions(divisionsReelles as Divisions)).toEqual([]);
});
