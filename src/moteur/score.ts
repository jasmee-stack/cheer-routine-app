// Estimation du score d'une routine : fonctions pures. Aucun barème ici :
// paliers, seuils et bonus viennent des fichiers du dossier donnees/.

import { estAutorise, type Confiance, type Skill, type Source, type Statut, type TypeSkill } from "./bibliotheque";

export type TypeQuantite = "building" | "tumbling";
/** « un » : au moins un groupe ou un athlète ; sinon, seuil lu dans le tableau des quantités. */
export type NiveauQuantite = "un" | "majorite" | "la_plupart" | "max";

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
        /** Skills qui comptent comme « avancés », par niveau (clé : niveau). */
        avances?: Regle & { par_niveau: Partial<Record<string, string[]>> };
      }
    | { mode: "jugement"; min: number; max: number }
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
  categories: Categorie[];
};

/** Un élément de la routine : un skill, réalisé par un nombre de groupes (building) ou d'athlètes (tumbling). */
export type Element = { skill: string; nombre: number };

/** Codes des skills avancés d'une catégorie au niveau donné (liste vide si inconnue). */
export const skillsAvances = (c: Categorie, niveau: number): string[] =>
  (c.mode === "calcule" && c.avances?.par_niveau[String(niveau)]) || [];

export type Entree = {
  niveau: number;
  effectif: number;
  elements: Partial<Record<string, Element[]>>;
};

export type ResultatCategorie = {
  code: string;
  nom: string;
  plafond: number;
  /** Catégories calculées : difficulté obtenue d'après les skills saisis. */
  difficulte?: { points: number; max: number; palier?: string; bonus: number };
  /** Score de la catégorie si l'exécution (ou la note des juges) est parfaite. Absent si non déterminable. */
  parfait?: number;
  /** Ce qu'il faut ajouter pour atteindre la difficulté maximale. */
  conseils: string[];
  confiance: Confiance;
  non_determinable?: string;
  notes: string[];
};

export type Resultat = {
  categories: ResultatCategorie[];
  /** Somme des difficultés calculées, sur leur maximum. */
  difficulte: { points: number; max: number };
  /** Score global avec une exécution parfaite. Absent si une catégorie est non déterminable. */
  parfait?: number;
  plafond: number;
  confiance: Confiance;
  quantite?: Quantite;
  alertes: string[];
};

const arrondi = (n: number) => Math.round(n * 100) / 100;
const nombre = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const ORDRE: Confiance[] = ["faible", "moyenne", "elevee"];
const confianceMin = (...c: Confiance[]) => ORDRE[Math.min(...c.map((x) => ORDRE.indexOf(x)))];
const UNITE: Record<TypeQuantite, string> = { building: "groupes", tumbling: "athlètes" };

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

  const categories = bareme.categories
    .filter((c) => c.niveaux.includes(entree.niveau))
    .map((c): ResultatCategorie => {
      const plafond = c.mode === "calcule" ? c.difficulte_max + c.execution_max : c.max;
      const base = { code: c.code, nom: c.nom, plafond, conseils: [], notes: c.note ? [c.note] : [] };
      const confiance = confianceDe(c);
      if (!utilisable(c))
        return { ...base, confiance: "faible", non_determinable: "Règle non validée ou contradictoire." };
      if (c.mode === "jugement") return { ...base, confiance, parfait: c.max };
      if (!quantite) return { ...base, confiance: "faible", non_determinable: "Effectif hors des tableaux de quantités." };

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

      const seuilDe = (n: NiveauQuantite) => seuil(quantite, c.quantite, n);
      const atteint = (n: NiveauQuantite, liste = elements) =>
        new Set(liste.filter((e) => e.nombre >= seuilDe(n)).map((e) => e.skill)).size;
      const palier = c.paliers
        .filter((p) => atteint(p.exige.quantite) >= p.exige.skills)
        .reduce<Palier | undefined>((m, p) => (!m || p.points > m.points ? p : m), undefined);
      const b = c.bonus;
      const listeAvances = skillsAvances(c, entree.niveau);
      const avances = atteint("la_plupart", elements.filter((e) => listeAvances.includes(e.skill)));
      const participation = b && (avances > 0 || atteint("max") > 0) ? b.participation : 0;
      const bonus = participation + (b ? Math.min(avances, b.max_skills) * b.par_skill_avance : 0);
      const difficulte = arrondi(Math.min(c.difficulte_max, (palier?.points ?? 0) + bonus));

      // Conseils : palier le plus haut, puis bonus, puis ce que l'app ne sait pas encore saisir.
      const conseils: string[] = [];
      const meilleur = c.paliers.reduce((m, p) => (p.points > m.points ? p : m));
      if (palier !== meilleur) {
        const manque = meilleur.exige.skills - atteint(meilleur.exige.quantite);
        conseils.push(
          `Vise « ${meilleur.libelle} » (${nombre(meilleur.points)} pts) : il faut ${meilleur.exige.skills} skill(s) différent(s) réalisé(s) chacun par au moins ${seuilDe(meilleur.exige.quantite)} ${UNITE[c.quantite]}. Il t'en manque ${manque}.`,
        );
      }
      if (b && avances < b.max_skills && listeAvances.length) {
        const presents = new Set(elements.map((e) => e.skill));
        const idees = listeAvances
          .filter((code) => !presents.has(code))
          .map((code) => skills.find((s) => s.code === code)?.nom ?? code);
        conseils.push(
          `Bonus : chaque skill avancé réalisé par au moins ${seuilDe("la_plupart")} ${UNITE[c.quantite]} rapporte ${nombre(b.par_skill_avance)} pt (jusqu'à ${b.max_skills})${participation ? "" : `, plus ${nombre(b.participation)} pt de participation`}. Tu en as ${avances}.` +
            (idees.length ? ` Skills avancés au niveau ${entree.niveau} : ${idees.join(", ")}.` : ""),
        );
      }
      if (conseils.length === 0 && difficulte < c.difficulte_max)
        conseils.push("Les points restants demandent des éléments que l'app ne sait pas encore saisir (skills élite, structures…).");
      if (difficulte >= c.difficulte_max) conseils.push("Difficulté maximale atteinte.");

      return {
        ...base,
        conseils,
        confiance: confianceMin(confiance, confianceDe(quantite)),
        difficulte: { points: difficulte, max: c.difficulte_max, palier: palier?.libelle, bonus: arrondi(bonus) },
        // Sans skill présenté, pas d'exécution à noter.
        parfait: elements.length ? arrondi(difficulte + c.execution_max) : 0,
      };
    });

  const nonDeterminables = categories.filter((c) => c.non_determinable);
  nonDeterminables.forEach((c) => alertes.push(`${c.nom} : non déterminable. ${c.non_determinable}`));
  const somme = (f: (c: ResultatCategorie) => number) => arrondi(categories.reduce((t, c) => t + f(c), 0));

  return {
    categories,
    difficulte: { points: somme((c) => c.difficulte?.points ?? 0), max: somme((c) => c.difficulte?.max ?? 0) },
    parfait: nonDeterminables.length ? undefined : somme((c) => c.parfait!),
    plafond: somme((c) => c.plafond),
    confiance: confianceMin(...categories.map((c) => c.confiance), quantite ? confianceDe(quantite) : "faible"),
    quantite,
    alertes,
  };
}

/** Contrôle de cohérence du barème : renvoie la liste des erreurs (vide si tout va bien). */
export function validerBareme(b: Bareme): string[] {
  const sources = new Set(b.sources.map((s) => s.id));
  const regles: [string, Regle][] = [
    ...b.quantites.map((q): [string, Regle] => [`quantites ${q.effectif.min}-${q.effectif.max}`, q]),
    ...b.categories.map((c): [string, Regle] => [c.code, c]),
    ...b.categories.flatMap((c): [string, Regle][] => (c.mode === "calcule" && c.avances ? [[`${c.code} avancés`, c.avances]] : [])),
  ];
  const codes = b.categories.map((c) => c.code);
  const bornesInvalides = (c: Categorie) =>
    c.mode === "jugement"
      ? c.min > c.max
      : c.difficulte_max < 0 || c.execution_max < 0 || c.paliers.some((p) => p.points > c.difficulte_max);
  return [
    ...regles.filter(([, r]) => !sources.has(r.source)).map(([nom, r]) => `${nom} : source inconnue ${r.source}`),
    ...codes.filter((c, i) => codes.indexOf(c) !== i).map((c) => `${c} : code en double`),
    ...b.categories.filter(bornesInvalides).map((c) => `${c.code} : bornes invalides`),
  ];
}
