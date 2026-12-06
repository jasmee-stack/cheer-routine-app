// Bibliothèque de skills : types et fonctions pures. Aucune règle ici :
// les niveaux, rôles et sources viennent des fichiers du dossier donnees/.

export type TypeSkill =
  | "stunt"
  | "pyramide"
  | "toss"
  | "tumbling_debout"
  | "tumbling_couru"
  | "saut";

export type Statut = "brouillon" | "a_verifier" | "verifiee" | "incoherente";
export type Confiance = "faible" | "moyenne" | "elevee";

export type Source = {
  id: string;
  organisme: string;
  titre: string;
  url: string;
  version_document: string;
  lu_le: string;
};

export type Skill = {
  code: string;
  type: TypeSkill;
  nom: string;
  description: string;
  niveau_min: number;
  roles_requis: Partial<Record<string, number>>;
  prerequis: string[];
  variantes: string[];
  statut: Statut;
  confiance: Confiance;
  source: string;
  note?: string;
};

export type Bibliotheque = {
  referentiel: string;
  version: string;
  date_effet: string;
  sources: Source[];
  skills: Skill[];
};

export type Division = {
  code: string;
  libelle: string;
  niveaux: number[];
  effectif: { min: number; max: number };
  duree_max_s: number;
  annees_naissance: { de: number; a: number };
  statut: Statut;
  confiance: Confiance;
  source: string;
  note?: string;
};

export type Divisions = {
  referentiel: string;
  version: string;
  date_effet: string;
  sources: Source[];
  divisions: Division[];
};

export type Filtre = { niveau: number; type?: TypeSkill; recherche?: string };

/** RM-07 : un skill est utilisable si son niveau minimal ≤ niveau de l'équipe. */
export function estAutorise(skill: Skill, niveau: number): boolean {
  return skill.niveau_min <= niveau;
}

const sansAccents = (texte: string) =>
  texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Skills utilisables au niveau donné, filtrés par type et par texte, triés par niveau puis par nom. */
export function filtrerSkills(skills: Skill[], filtre: Filtre): Skill[] {
  const recherche = sansAccents(filtre.recherche?.trim() ?? "");
  return skills
    .filter((s) => estAutorise(s, filtre.niveau))
    .filter((s) => !filtre.type || s.type === filtre.type)
    .filter(
      (s) => !recherche || sansAccents(`${s.nom} ${s.description}`).includes(recherche),
    )
    .sort((a, b) => a.niveau_min - b.niveau_min || a.nom.localeCompare(b.nom, "fr"));
}

/** Contrôle de cohérence des fichiers de données : renvoie la liste des erreurs (vide si tout va bien). */
export function validerBibliotheque(biblio: Bibliotheque): string[] {
  const erreurs: string[] = [];
  const codes = new Set<string>();
  const sources = new Set(biblio.sources.map((s) => s.id));
  for (const s of biblio.skills) {
    if (codes.has(s.code)) erreurs.push(`${s.code} : code en double`);
    codes.add(s.code);
    if (!sources.has(s.source)) erreurs.push(`${s.code} : source inconnue ${s.source}`);
    if (!Number.isInteger(s.niveau_min) || s.niveau_min < 0)
      erreurs.push(`${s.code} : niveau_min invalide`);
  }
  for (const s of biblio.skills) {
    for (const lien of [...s.prerequis, ...s.variantes]) {
      if (!codes.has(lien)) erreurs.push(`${s.code} : skill lié inconnu ${lien}`);
    }
  }
  return erreurs;
}

export function validerDivisions(data: Divisions): string[] {
  const sources = new Set(data.sources.map((s) => s.id));
  return data.divisions.flatMap((d) => [
    ...(sources.has(d.source) ? [] : [`${d.code} : source inconnue ${d.source}`]),
    ...(d.effectif.min <= d.effectif.max ? [] : [`${d.code} : effectif min > max`]),
    ...(d.annees_naissance.de <= d.annees_naissance.a ? [] : [`${d.code} : années inversées`]),
  ]);
}
