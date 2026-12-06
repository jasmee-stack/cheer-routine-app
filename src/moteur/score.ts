// Estimation du score d'une routine : fonctions pures. Aucun barème ici :
// paliers, seuils, bonus et retraits viennent des fichiers du dossier donnees/.

import { estAutorise, type Confiance, type Skill, type Source, type Statut, type TypeSkill } from "./bibliotheque";

export type Scenario = "prudent" | "realiste" | "optimiste";
export type TypeQuantite = "building" | "tumbling";
/** « un » : au moins un groupe ou un athlète ; sinon, seuil lu dans le tableau des quantités. */
export type NiveauQuantite = "un" | "majorite" | "la_plupart" | "max";
export type Fourchette = Record<Scenario, number>;

type Regle = { statut: Statut; confiance: Confiance; source: string; note?: string };

export type Palier = {
  code: string;
  libelle: string;
  points: number;
  /** Nombre de skills différents réalisés chacun par au moins la quantité indiquée. */
  exige: { skills: number; quantite: NiveauQuantite };
};

export type Categorie = Regle & {
  code: string;
  nom: string;
  juge: string;
  niveaux: number[];
} & (
    | {
        mode: "calcule";
        types_skill: TypeSkill[];
        quantite: TypeQuantite;
        difficulte_max: number;
        execution_max: number;
        paliers: Palier[];
        bonus?: { participation: number; par_skill_avance: number; max_skills: number };
      }
    | { mode: "jugement"; min: number; max: number; scenarios: Fourchette }
  );

export type Quantite = Regle & {
  effectif: { min: number; max: number };
} & Record<TypeQuantite, Record<Exclude<NiveauQuantite, "un">, number>>;

export type Bareme = {
  referentiel: string;
  version: string;
  date_effet: string;
  sources: Source[];
  quantites: Quantite[];
  scenarios: { code: Scenario; libelle: string }[];
  retraits_execution: Regle & { par_quantite: Record<TypeQuantite, Fourchette> };
  categories: Categorie[];
};

/** Un élément de la routine : un skill, réalisé par un nombre de groupes (building) ou d'athlètes (tumbling). */
export type Element = { skill: string; nombre: number; avance: boolean };

export type Entree = {
  niveau: number;
  effectif: number;
  elements: Partial<Record<string, Element[]>>;
};

export type ResultatCategorie = {
  code: string;
  nom: string;
  plafond: number;
  /** Absent si la catégorie est non déterminable. */
  score?: Fourchette;
  difficulte?: { points: number; max: number; palier?: string; bonus: number };
  confiance: Confiance;
  non_determinable?: string;
  notes: string[];
};

export type Resultat = {
  categories: ResultatCategorie[];
  total?: Fourchette;
  plafond: number;
  confiance: Confiance;
  quantite?: Quantite;
  alertes: string[];
};

const arrondi = (n: number) => Math.round(n * 100) / 100;
const ORDRE: Confiance[] = ["faible", "moyenne", "elevee"];
const confianceMin = (...c: Confiance[]) => ORDRE[Math.min(...c.map((x) => ORDRE.indexOf(x)))];
const SCENARIOS: Scenario[] = ["prudent", "realiste", "optimiste"];
const fourchette = (f: (s: Scenario) => number) =>
  Object.fromEntries(SCENARIOS.map((s) => [s, arrondi(f(s))])) as Fourchette;

/** RM-04 : une règle brouillon ou incohérente n'est pas utilisée. */
const utilisable = (r: Regle) => r.statut === "verifiee" || r.statut === "a_verifier";
/** RM-04 : seule une règle vérifiée donne une confiance élevée. */
const confianceDe = (r: Regle) => (r.statut === "verifiee" ? r.confiance : confianceMin(r.confiance, "moyenne"));

/** Seuil (groupes ou athlètes) pour une quantité, selon le tableau de l'effectif. */
export const seuil = (q: Quantite, type: TypeQuantite, n: NiveauQuantite) => (n === "un" ? 1 : q[type][n]);

export function estimerScore(bareme: Bareme, skills: Skill[], entree: Entree): Resultat {
  const alertes: string[] = [];
  const quantite = bareme.quantites.find(
    (q) => entree.effectif >= q.effectif.min && entree.effectif <= q.effectif.max,
  );
  if (!quantite) alertes.push(`Aucun tableau de quantités pour ${entree.effectif} athlètes.`);
  const retraits = bareme.retraits_execution;

  const categories = bareme.categories
    .filter((c) => c.niveaux.includes(entree.niveau))
    .map((c): ResultatCategorie => {
      const plafond = c.mode === "calcule" ? c.difficulte_max + c.execution_max : c.max;
      const regles: Regle[] = c.mode === "calcule" ? [c, retraits] : [c];
      const base = { code: c.code, nom: c.nom, plafond, notes: regles.flatMap((r) => r.note ?? []) };
      const confiance = confianceMin(...regles.map(confianceDe));
      if (!regles.every(utilisable))
        return { ...base, confiance: "faible", non_determinable: "Règle non validée ou contradictoire." };
      if (c.mode === "jugement") return { ...base, confiance, score: c.scenarios };

      // Seuls comptent les skills connus, du bon type et autorisés au niveau (RM-07).
      const elements = (entree.elements[c.code] ?? []).filter((e) => {
        const skill = skills.find((s) => s.code === e.skill);
        if (!skill || !c.types_skill.includes(skill.type)) {
          alertes.push(`${c.nom} : skill inconnu ${e.skill}, ignoré.`);
          return false;
        }
        if (!estAutorise(skill, entree.niveau)) {
          alertes.push(`${c.nom} : ${skill.nom} n'est pas autorisé au niveau ${entree.niveau}, il ne compte pas.`);
          return false;
        }
        return e.nombre > 0;
      });
      if (elements.length === 0)
        return { ...base, confiance, difficulte: { points: 0, max: c.difficulte_max, bonus: 0 }, score: fourchette(() => 0) };
      if (!quantite) return { ...base, confiance: "faible", non_determinable: "Effectif hors des tableaux de quantités." };

      const atteint = (n: NiveauQuantite, liste = elements) =>
        new Set(liste.filter((e) => e.nombre >= seuil(quantite, c.quantite, n)).map((e) => e.skill)).size;
      const palier = c.paliers
        .filter((p) => atteint(p.exige.quantite) >= p.exige.skills)
        .reduce<Palier | undefined>((m, p) => (!m || p.points > m.points ? p : m), undefined);
      const b = c.bonus;
      const avances = atteint("la_plupart", elements.filter((e) => e.avance));
      const bonus = !b
        ? 0
        : (avances > 0 || atteint("max") > 0 ? b.participation : 0) + Math.min(avances, b.max_skills) * b.par_skill_avance;
      const difficulte = arrondi(Math.min(c.difficulte_max, (palier?.points ?? 0) + bonus));
      const execution = (s: Scenario) => Math.max(0, c.execution_max - retraits.par_quantite[c.quantite][s]);
      return {
        ...base,
        confiance: confianceMin(confiance, confianceDe(quantite)),
        difficulte: { points: difficulte, max: c.difficulte_max, palier: palier?.libelle, bonus: arrondi(bonus) },
        score: fourchette((s) => difficulte + execution(s)),
      };
    });

  const nonDeterminables = categories.filter((c) => c.non_determinable);
  nonDeterminables.forEach((c) => alertes.push(`${c.nom} : non déterminable. ${c.non_determinable}`));

  return {
    categories,
    total: nonDeterminables.length ? undefined : fourchette((s) => categories.reduce((t, c) => t + c.score![s], 0)),
    plafond: arrondi(categories.reduce((t, c) => t + c.plafond, 0)),
    confiance: confianceMin(...categories.map((c) => c.confiance), quantite ? confianceDe(quantite) : "faible"),
    quantite,
    alertes,
  };
}

/** Contrôle de cohérence du barème : renvoie la liste des erreurs (vide si tout va bien). */
export function validerBareme(b: Bareme): string[] {
  const sources = new Set(b.sources.map((s) => s.id));
  const regles: [string, Regle][] = [
    ["retraits_execution", b.retraits_execution],
    ...b.quantites.map((q): [string, Regle] => [`quantites ${q.effectif.min}-${q.effectif.max}`, q]),
    ...b.categories.map((c): [string, Regle] => [c.code, c]),
  ];
  const codes = b.categories.map((c) => c.code);
  const bornesInvalides = (c: Categorie) =>
    c.mode === "jugement"
      ? !(c.min <= c.scenarios.prudent && c.scenarios.prudent <= c.scenarios.realiste &&
          c.scenarios.realiste <= c.scenarios.optimiste && c.scenarios.optimiste <= c.max)
      : c.difficulte_max < 0 || c.execution_max < 0 || c.paliers.some((p) => p.points > c.difficulte_max);
  return [
    ...regles.filter(([, r]) => !sources.has(r.source)).map(([nom, r]) => `${nom} : source inconnue ${r.source}`),
    ...codes.filter((c, i) => codes.indexOf(c) !== i).map((c) => `${c} : code en double`),
    ...b.categories.filter(bornesInvalides).map((c) => `${c.code} : bornes invalides`),
  ];
}
