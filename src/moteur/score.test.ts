import { describe, expect, test } from "vitest";
import type { Skill } from "./bibliotheque";
import { estimerScore, validerBareme, type Bareme, type Categorie, type Element } from "./score";
import baremeReel from "../../donnees/score-united-international.json";

// Barème et skills fictifs : aucune valeur officielle.
const regle = { statut: "a_verifier", confiance: "moyenne", source: "TEST_SRC" } as const;

const skill = (code: string, type: Skill["type"], niveau_min = 1): Skill => ({
  code, type, nom: code, description: "", niveau_min, roles_requis: {}, prerequis: [], variantes: [],
  statut: "a_verifier", confiance: "faible", source: "TEST_SRC",
});
const SKILLS = [
  skill("TEST_S1", "stunt"), skill("TEST_S2", "stunt"), skill("TEST_S3", "stunt"),
  skill("TEST_S_N3", "stunt", 3), skill("TEST_T1", "tumbling_debout"),
];

const BUILD: Categorie = {
  ...regle, code: "TEST_BUILD", nom: "B", juge: "J", niveaux: [1, 2], mode: "calcule",
  types_skill: ["stunt"], quantite: "building", difficulte_max: 10, execution_max: 10,
  paliers: [
    { code: "p1", libelle: "1 skill par la majorité", points: 4, exige: { skills: 1, quantite: "majorite" } },
    { code: "p2", libelle: "2 skills par la plupart", points: 6, exige: { skills: 2, quantite: "la_plupart" } },
  ],
  bonus: { participation: 1, par_skill_avance: 0.5, max_skills: 2 },
};
const TUMB: Categorie = {
  ...regle, code: "TEST_TUMB", nom: "T", juge: "J", niveaux: [2], mode: "calcule",
  types_skill: ["tumbling_debout"], quantite: "tumbling", difficulte_max: 2, execution_max: 2,
  paliers: [{ code: "t1", libelle: "Au moins un", points: 0.5, exige: { skills: 1, quantite: "un" } }],
};
const JUG: Categorie = {
  ...regle, code: "TEST_JUG", nom: "Jug", juge: "J", niveaux: [1, 2], mode: "jugement",
  min: 1, max: 5, scenarios: { prudent: 2, realiste: 3, optimiste: 4 },
};

const TEST_BAREME: Bareme = {
  referentiel: "TEST_REF",
  version: "TEST_V1",
  date_effet: "2000-01-01",
  sources: [
    { id: "TEST_SRC", organisme: "Test", titre: "Test", url: "https://exemple.test", version_document: "1", lu_le: "2000-01-01" },
  ],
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
  categories: [BUILD, TUMB, JUG],
};

const el = (skill: string, nombre: number, avance = false): Element => ({ skill, nombre, avance });
const estimer = (niveau: number, elements: Record<string, Element[]>, effectif = 6, bareme = TEST_BAREME) =>
  estimerScore(bareme, SKILLS, { niveau, effectif, elements });
const cat = (r: ReturnType<typeof estimer>, code: string) => r.categories.find((c) => c.code === code)!;

describe("estimerScore", () => {
  test("reconnaît le palier le plus haut atteint par les éléments", () => {
    // 2 skills différents par 2 groupes = « la plupart » dans le tableau fictif.
    const r = estimer(1, { TEST_BUILD: [el("TEST_S1", 2), el("TEST_S2", 2)] });
    expect(cat(r, "TEST_BUILD").difficulte).toMatchObject({ points: 6, palier: "2 skills par la plupart", bonus: 0 });
    expect(cat(r, "TEST_BUILD").score).toEqual({ prudent: 13, realiste: 14, optimiste: 15 });
  });

  test("un même skill répété ne compte qu'une fois", () => {
    const r = estimer(1, { TEST_BUILD: [el("TEST_S1", 2), el("TEST_S1", 2)] });
    expect(cat(r, "TEST_BUILD").difficulte?.points).toBe(4);
  });

  test("bonus : participation et skills avancés, plafonnés", () => {
    const r = estimer(1, { TEST_BUILD: [el("TEST_S1", 2, true), el("TEST_S2", 2, true), el("TEST_S3", 2, true)] });
    // palier 6 + participation 1 + 2 skills avancés × 0,5 (max 2)
    expect(cat(r, "TEST_BUILD").difficulte).toMatchObject({ points: 8, bonus: 2 });
  });

  test("le total additionne les catégories du niveau, plafond compris", () => {
    const r = estimer(2, { TEST_BUILD: [el("TEST_S1", 1)], TEST_TUMB: [el("TEST_T1", 1)] });
    // B : 4 + exécution (7/8/9) ; T : 0,5 + (1/1,5/2) ; Jug : 2/3/4
    expect(r.total).toEqual({ prudent: 14.5, realiste: 17, optimiste: 19.5 });
    expect(r.plafond).toBe(29);
    expect(r.alertes).toEqual([]);
  });

  test("sans élément, une catégorie ne rapporte rien", () => {
    const r = estimer(1, {});
    expect(r.categories.map((c) => c.code)).toEqual(["TEST_BUILD", "TEST_JUG"]);
    expect(cat(r, "TEST_BUILD").score).toEqual({ prudent: 0, realiste: 0, optimiste: 0 });
  });

  test("un skill au-dessus du niveau ne compte pas et déclenche une alerte", () => {
    const r = estimer(1, { TEST_BUILD: [el("TEST_S_N3", 3)] });
    expect(cat(r, "TEST_BUILD").difficulte?.points).toBe(0);
    expect(r.alertes).toEqual(["B : TEST_S_N3 n'est pas autorisé au niveau 1, il ne compte pas."]);
  });

  test("propriété : ajouter un élément ne baisse jamais le score", () => {
    const avant = estimer(1, { TEST_BUILD: [el("TEST_S1", 1)] }).total!.realiste;
    const apres = estimer(1, { TEST_BUILD: [el("TEST_S1", 1), el("TEST_S2", 2, true)] }).total!.realiste;
    expect(apres).toBeGreaterThanOrEqual(avant);
  });

  test("règle contradictoire : catégorie et total non déterminables", () => {
    const r = estimer(1, {}, 6, { ...TEST_BAREME, categories: [{ ...BUILD, statut: "incoherente" }, JUG] });
    expect(cat(r, "TEST_BUILD").non_determinable).toBeDefined();
    expect(r.total).toBeUndefined();
  });

  test("effectif sans tableau de quantités : alerte et confiance faible", () => {
    const r = estimer(1, { TEST_BUILD: [el("TEST_S1", 1)] }, 40);
    expect(cat(r, "TEST_BUILD").non_determinable).toBeDefined();
    expect(r.alertes[0]).toBe("Aucun tableau de quantités pour 40 athlètes.");
    expect(r.confiance).toBe("faible");
  });

  test("une règle à vérifier ne donne jamais une confiance élevée", () => {
    const r = estimer(1, {}, 6, { ...TEST_BAREME, categories: [{ ...JUG, confiance: "elevee" }] });
    expect(r.categories[0].confiance).toBe("moyenne");
  });
});

describe("validerBareme", () => {
  test("accepte un barème cohérent", () => {
    expect(validerBareme(TEST_BAREME)).toEqual([]);
  });

  test("signale source inconnue, doublon et bornes invalides", () => {
    const erreurs = validerBareme({
      ...TEST_BAREME,
      categories: [JUG, { ...JUG, source: "TEST_INCONNUE", scenarios: { prudent: 4, realiste: 3, optimiste: 2 } }],
    });
    expect(erreurs).toEqual([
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
