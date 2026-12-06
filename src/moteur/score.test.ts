import { describe, expect, test } from "vitest";
import { estimerScore, validerBareme, type Bareme, type Categorie } from "./score";
import baremeReel from "../../donnees/score-united-international.json";

// Barème fictif : aucune valeur officielle.
const regle = { statut: "a_verifier", confiance: "moyenne", source: "TEST_SRC" } as const;

const TEST_BAREME: Bareme = {
  referentiel: "TEST_REF",
  version: "TEST_V1",
  date_effet: "2000-01-01",
  sources: [
    { id: "TEST_SRC", organisme: "Test", titre: "Test", url: "https://exemple.test", version_document: "1", lu_le: "2000-01-01" },
  ],
  paliers_difficulte: {
    ...regle,
    paliers: [
      { code: "aucun", libelle: "Aucun", part: 0 },
      { code: "majorite", libelle: "Majorité", part: 0.5 },
      { code: "max", libelle: "Max", part: 1 },
    ],
  },
  quantites: [
    {
      ...regle,
      effectif: { min: 5, max: 9 },
      building: { majorite: 1, la_plupart: 2, max: 3 },
      tumbling: { majorite: 4, la_plupart: 5, max: 6 },
    },
  ],
  scenarios: [],
  retraits_execution: {
    ...regle,
    par_quantite: {
      building: { prudent: 3, realiste: 2, optimiste: 1 },
      tumbling: { prudent: 1, realiste: 0.5, optimiste: 0 },
    },
  },
  categories: [
    { ...regle, code: "TEST_BUILD", nom: "B", juge: "J", niveaux: [1, 2], mode: "calcule", quantite: "building", difficulte_max: 10, execution_max: 10 },
    { ...regle, code: "TEST_TUMB", nom: "T", juge: "J", niveaux: [2], mode: "calcule", quantite: "tumbling", difficulte_max: 2, execution_max: 2 },
    { ...regle, code: "TEST_JUG", nom: "Jug", juge: "J", niveaux: [1, 2], mode: "jugement", min: 2, max: 4 },
  ],
};

const avec = (categories: Categorie[]): Bareme => ({ ...TEST_BAREME, categories });

describe("estimerScore", () => {
  test("calcule difficulté, exécution par scénario et total", () => {
    const r = estimerScore(TEST_BAREME, { niveau: 2, effectif: 6, paliers: { TEST_BUILD: "majorite", TEST_TUMB: "max" } });
    const build = r.categories.find((c) => c.code === "TEST_BUILD")!;
    expect(build.difficulte).toEqual({ points: 5, max: 10 });
    expect(build.score).toEqual({ prudent: 12, realiste: 13, optimiste: 14 });
    expect(r.categories.find((c) => c.code === "TEST_JUG")!.score).toEqual({ prudent: 2, realiste: 3, optimiste: 4 });
    // 12+3+2 / 13+3.5+3 / 14+4+4
    expect(r.total).toEqual({ prudent: 17, realiste: 19.5, optimiste: 22 });
    expect(r.plafond).toBe(28);
    expect(r.quantite?.building.majorite).toBe(1);
    expect(r.alertes).toEqual([]);
  });

  test("ne garde que les catégories du niveau", () => {
    const r = estimerScore(TEST_BAREME, { niveau: 1, effectif: 6, paliers: {} });
    expect(r.categories.map((c) => c.code)).toEqual(["TEST_BUILD", "TEST_JUG"]);
    expect(r.plafond).toBe(24);
  });

  test("une catégorie sans skill ne rapporte rien", () => {
    const r = estimerScore(TEST_BAREME, { niveau: 1, effectif: 6, paliers: {} });
    expect(r.categories[0].score).toEqual({ prudent: 0, realiste: 0, optimiste: 0 });
  });

  test("propriété : un palier plus haut ne baisse jamais le score", () => {
    const score = (p: "aucun" | "majorite" | "max") =>
      estimerScore(TEST_BAREME, { niveau: 1, effectif: 6, paliers: { TEST_BUILD: p } }).total!.realiste;
    expect(score("aucun")).toBeLessThanOrEqual(score("majorite"));
    expect(score("majorite")).toBeLessThanOrEqual(score("max"));
  });

  test("règle contradictoire : catégorie et total non déterminables", () => {
    const [b, , j] = TEST_BAREME.categories;
    const r = estimerScore(avec([{ ...b, statut: "incoherente" }, j]), { niveau: 1, effectif: 6, paliers: {} });
    expect(r.categories[0].non_determinable).toBeDefined();
    expect(r.total).toBeUndefined();
    expect(r.alertes).toHaveLength(1);
  });

  test("effectif sans tableau de quantités : alerte et confiance faible", () => {
    const r = estimerScore(TEST_BAREME, { niveau: 1, effectif: 40, paliers: {} });
    expect(r.quantite).toBeUndefined();
    expect(r.alertes).toEqual(["Aucun tableau de quantités pour 40 athlètes."]);
    expect(r.confiance).toBe("faible");
  });

  test("une règle à vérifier ne donne jamais une confiance élevée", () => {
    const [b] = TEST_BAREME.categories;
    const r = estimerScore(avec([{ ...b, confiance: "elevee" }]), { niveau: 1, effectif: 6, paliers: {} });
    expect(r.categories[0].confiance).toBe("moyenne");
  });
});

describe("validerBareme", () => {
  test("accepte un barème cohérent", () => {
    expect(validerBareme(TEST_BAREME)).toEqual([]);
  });

  test("signale source inconnue, doublon et bornes inversées", () => {
    const j = TEST_BAREME.categories[2] as Extract<Categorie, { mode: "jugement" }>;
    expect(validerBareme(avec([j, { ...j, source: "TEST_INCONNUE", min: 5, max: 1 }]))).toEqual([
      "TEST_JUG : source inconnue TEST_INCONNUE",
      "TEST_JUG : code en double",
      "TEST_JUG : bornes invalides",
    ]);
  });
});

// Contrôle de structure du vrai fichier (aucune valeur testée).
test("le barème du dossier donnees/ est cohérent", () => {
  expect(validerBareme(baremeReel as Bareme)).toEqual([]);
});
