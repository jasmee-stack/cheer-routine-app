// Estimation du score d'une routine : fonctions pures. Aucun barème ici :
// plafonds, paliers et retraits viennent des fichiers du dossier donnees/.

import type { Confiance, Source, Statut } from "./bibliotheque";

export type Scenario = "prudent" | "realiste" | "optimiste";
export type TypeQuantite = "building" | "tumbling";
export type Palier = "aucun" | "moins_majorite" | "majorite" | "la_plupart" | "max";

type Regle = { statut: Statut; confiance: Confiance; source: string; note?: string };

export type Categorie = Regle & {
  code: string;
  nom: string;
  juge: string;
  niveaux: number[];
} & (
    | { mode: "calcule"; quantite: TypeQuantite; difficulte_max: number; execution_max: number }
    | { mode: "jugement"; min: number; max: number }
  );

export type Quantite = Regle & {
  effectif: { min: number; max: number };
} & Record<TypeQuantite, Record<"majorite" | "la_plupart" | "max", number>>;

export type Bareme = {
  referentiel: string;
  version: string;
  date_effet: string;
  sources: Source[];
  paliers_difficulte: Regle & { paliers: { code: Palier; libelle: string; part: number }[] };
  quantites: Quantite[];
  scenarios: { code: Scenario; libelle: string }[];
  retraits_execution: Regle & { par_quantite: Record<TypeQuantite, Record<Scenario, number>> };
  categories: Categorie[];
};

export type Fourchette = Record<Scenario, number>;

export type ResultatCategorie = {
  code: string;
  nom: string;
  plafond: number;
  /** Absent si la catégorie est non déterminable. */
  score?: Fourchette;
  /** Pour les catégories calculées : difficulté obtenue et maximum. */
  difficulte?: { points: number; max: number };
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

export type Entree = {
  niveau: number;
  effectif: number;
  /** Palier de difficulté choisi par catégorie calculée ; « aucun » si absent. */
  paliers: Partial<Record<string, Palier>>;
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

export function estimerScore(bareme: Bareme, entree: Entree): Resultat {
  const alertes: string[] = [];
  const quantite = bareme.quantites.find(
    (q) => entree.effectif >= q.effectif.min && entree.effectif <= q.effectif.max,
  );
  if (!quantite) alertes.push(`Aucun tableau de quantités pour ${entree.effectif} athlètes.`);

  const { paliers_difficulte: paliers, retraits_execution: retraits } = bareme;
  const categories = bareme.categories
    .filter((c) => c.niveaux.includes(entree.niveau))
    .map((c): ResultatCategorie => {
      const plafond = c.mode === "calcule" ? c.difficulte_max + c.execution_max : c.max;
      const regles: Regle[] = c.mode === "calcule" ? [c, paliers, retraits] : [c];
      const base = { code: c.code, nom: c.nom, plafond, notes: regles.flatMap((r) => r.note ?? []) };
      const confiance = confianceMin(...regles.map(confianceDe));
      if (!regles.every(utilisable))
        return { ...base, confiance: "faible", non_determinable: "Règle non validée ou contradictoire." };

      if (c.mode === "jugement")
        return { ...base, confiance, score: fourchette((s) => (s === "prudent" ? c.min : s === "optimiste" ? c.max : (c.min + c.max) / 2)) };

      const choix = entree.paliers[c.code] ?? "aucun";
      const part = paliers.paliers.find((p) => p.code === choix)?.part;
      if (part === undefined)
        return { ...base, confiance: "faible", non_determinable: `Palier inconnu : ${choix}.` };
      const difficulte = arrondi(c.difficulte_max * part);
      // Sans skill présenté, pas d'exécution à noter.
      const execution = (s: Scenario) => (part === 0 ? 0 : Math.max(0, c.execution_max - retraits.par_quantite[c.quantite][s]));
      return { ...base, confiance, difficulte: { points: difficulte, max: c.difficulte_max }, score: fourchette((s) => difficulte + execution(s)) };
    });

  const calculees = categories.filter((c) => c.score);
  const nonDeterminables = categories.filter((c) => c.non_determinable);
  nonDeterminables.forEach((c) => alertes.push(`${c.nom} : non déterminable. ${c.non_determinable}`));

  return {
    categories,
    total: nonDeterminables.length ? undefined : fourchette((s) => calculees.reduce((t, c) => t + c.score![s], 0)),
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
    ["paliers_difficulte", b.paliers_difficulte],
    ["retraits_execution", b.retraits_execution],
    ...b.quantites.map((q): [string, Regle] => [`quantites ${q.effectif.min}-${q.effectif.max}`, q]),
    ...b.categories.map((c): [string, Regle] => [c.code, c]),
  ];
  const codes = b.categories.map((c) => c.code);
  return [
    ...regles.filter(([, r]) => !sources.has(r.source)).map(([nom, r]) => `${nom} : source inconnue ${r.source}`),
    ...codes.filter((c, i) => codes.indexOf(c) !== i).map((c) => `${c} : code en double`),
    ...b.paliers_difficulte.paliers.filter((p) => p.part < 0 || p.part > 1).map((p) => `palier ${p.code} : part hors de 0 à 1`),
    ...b.categories
      .filter((c) => (c.mode === "jugement" ? c.min > c.max : c.difficulte_max < 0 || c.execution_max < 0))
      .map((c) => `${c.code} : bornes invalides`),
  ];
}
